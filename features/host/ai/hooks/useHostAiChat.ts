import { useState, useCallback, useRef } from 'react';
import api from '@/lib/api';

// ── Types ──────────────────────────────────────────────────────────────────────

export interface HostChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

// ── Helper: extract string from LangChain AIMessage or plain string ────────────
function extractReplyContent(reply: unknown): string {
  if (typeof reply === 'string') return reply;
  if (reply && typeof reply === 'object') {
    const r = reply as Record<string, unknown>;
    if (r.kwargs && typeof (r.kwargs as Record<string, unknown>).content === 'string') {
      return (r.kwargs as Record<string, unknown>).content as string;
    }
    if (typeof r.content === 'string') return r.content;
    if (typeof r.text === 'string') return r.text;
  }
  return 'Sorry, I could not process that response.';
}

// ── Host greeting based on time of day ────────────────────────────────────────
function buildHostGreeting(name?: string): string {
  const hour = new Date().getHours();
  const time = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  const firstName = name?.split(' ')[0];
  const salutation = firstName ? `Good ${time}, ${firstName}! 👋` : `Good ${time}! 👋`;

  return `${salutation} I'm **HostBot**, your AI hosting assistant.

I can help you with:
- 📊 **Analytics** — "Why did bookings drop this week?", "How are my listings performing?"
- 🏠 **Create a Listing** — Just describe your property and I'll generate a full proposal
- 💰 **Smart Pricing** — "What should I charge for my Kigali apartment?"
- ⚖️ **Dispute Guidance** — Help understanding and handling guest disputes
- 🎯 **Hosting Tips** — Best practices to boost your ratings and revenue

What would you like to work on today?`;
}

// ── Hook ───────────────────────────────────────────────────────────────────────

export function useHostAiChat(userName?: string) {
  const [messages, setMessages] = useState<HostChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasGreeted, setHasGreeted] = useState(false);

  // Stable session ID for this hook instance
  const sessionId = useRef(
    `host-session-${Date.now()}-${Math.random().toString(36).slice(2)}`
  ).current;

  /** Show greeting once when the screen mounts */
  const initGreeting = useCallback(() => {
    if (hasGreeted) return;
    setHasGreeted(true);

    setMessages([
      {
        id: 'greeting',
        role: 'assistant',
        content: buildHostGreeting(userName),
        timestamp: new Date(),
      },
    ]);
  }, [hasGreeted, userName]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      const userMsg: HostChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      try {
        const res = await api.post('/ai/host-chat', {
          message: trimmed,
          sessionId,
        });

        const data = res.data;
        const replyContent = extractReplyContent(data.reply);

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: replyContent,
            timestamp: new Date(),
          },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: "I'm having trouble connecting right now. Please try again in a moment. 🔌",
            timestamp: new Date(),
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading, sessionId]
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
    setHasGreeted(false);
  }, []);

  return {
    messages,
    isLoading,
    sendMessage,
    initGreeting,
    clearMessages,
    sessionId,
  };
}
