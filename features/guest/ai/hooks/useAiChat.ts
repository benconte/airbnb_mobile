import { useState, useCallback, useRef } from 'react';
import api from '@/lib/api';

// ── Types ──────────────────────────────────────────────────────────────────────

export interface ListingSnippet {
  id: string;
  title: string;
  location: string;
  pricePerNight: number;
  type: string;
  guests: number;
  rating: number | null;
  photo: string | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  listings?: ListingSnippet[];
}

// ── Extract content from LangChain AIMessage or plain string ──────────────────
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

export function useAiChat(userName?: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasGreeted, setHasGreeted] = useState(false);

  // Stable session id for the lifetime of this hook instance
  const sessionId = useRef(
    `mobile-session-${Date.now()}-${Math.random().toString(36).slice(2)}`
  ).current;

  /** Call once when the chat screen mounts to show the greeting. */
  const initGreeting = useCallback(() => {
    if (hasGreeted) return;
    setHasGreeted(true);

    const firstName = userName?.split(' ')[0];
    const greeting = firstName
      ? `Hi ${firstName}! 👋 I'm **StayBot**, your personal travel assistant.\n\nI can help you with:\n- 🏠 Finding the perfect listing\n- 📋 Understanding how bookings work\n- ⚖️ Filing or checking on disputes\n- 🗺️ Navigating the platform\n\nWhat are you looking for today?`
      : `Hi there! 👋 I'm **StayBot**, your AI travel companion.\n\nI can help you:\n- 🏠 Find listings that match your needs\n- 📋 Understand our booking system\n- ⚖️ Handle disputes\n- 🗺️ Navigate the platform\n\nWhat can I help you with today?`;

    setMessages([
      {
        id: 'greeting',
        role: 'assistant',
        content: greeting,
        timestamp: new Date(),
      },
    ]);
  }, [hasGreeted, userName]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      try {
        const res = await api.post('/ai/chat', {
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
            listings: (data.listings as ListingSnippet[] | undefined) ?? [],
          },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: "I'm having trouble connecting right now. Please try again in a moment.",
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
