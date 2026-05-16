import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
  Keyboard,
  StatusBar,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withRepeat,
  withSequence,
  withDelay,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Colors, Shadow, Radius, FontFamily } from '@/constants/theme';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useHostAiChat, HostChatMessage } from '@/features/host/ai/hooks/useHostAiChat';

// ── Host suggestion chips ──────────────────────────────────────────────────────

const HOST_SUGGESTIONS = [
  { emoji: '📊', text: 'How are my listings performing?' },
  { emoji: '📉', text: 'Why did bookings drop this week?' },
  { emoji: '💰', text: 'What price should I set for my apartment?' },
  { emoji: '🏠', text: 'I have a 2-bedroom in Kigali near the convention center' },
  { emoji: '📸', text: 'What photos should I take for my listing?' },
  { emoji: '⭐', text: 'How can I improve my ratings?' },
  { emoji: '⚖️', text: 'A guest filed a dispute, what should I do?' },
  { emoji: '🎯', text: 'Tips to get more bookings this month' },
];

// ── Markdown-ish text renderer ─────────────────────────────────────────────────

function MessageText({ text, isUser }: { text: string; isUser: boolean }) {
  const lines = text.split('\n');
  return (
    <View style={{ gap: 2 }}>
      {lines.map((line, i) => {
        if (!line.trim()) return <View key={i} style={{ height: 4 }} />;

        const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <Text key={j} style={[styles.msgText, isUser ? styles.msgTextUser : null, { fontFamily: FontFamily.bold }]}>
              {part.slice(2, -2)}
            </Text>
          ) : (
            <Text key={j} style={[styles.msgText, isUser ? styles.msgTextUser : null]}>
              {part}
            </Text>
          )
        );

        if (line.trim().startsWith('###') || line.trim().startsWith('##')) {
          return (
            <Text key={i} style={[styles.msgText, isUser ? styles.msgTextUser : null, styles.msgHeading]}>
              {line.replace(/^#+\s*/, '')}
            </Text>
          );
        }
        if (/^(\s*[-•])\s/.test(line)) {
          return (
            <View key={i} style={styles.bulletRow}>
              <Text style={[styles.bullet, isUser && { color: 'rgba(255,255,255,0.7)' }]}>•</Text>
              <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap' }}>{parts}</View>
            </View>
          );
        }
        if (/^\d+\.\s/.test(line)) {
          const num = line.match(/^(\d+)\./)?.[1];
          const rest = line.replace(/^\d+\.\s/, '');
          const restParts = rest.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
            part.startsWith('**') && part.endsWith('**') ? (
              <Text key={j} style={[styles.msgText, isUser ? styles.msgTextUser : null, { fontFamily: FontFamily.bold }]}>
                {part.slice(2, -2)}
              </Text>
            ) : (
              <Text key={j} style={[styles.msgText, isUser ? styles.msgTextUser : null]}>{part}</Text>
            )
          );
          return (
            <View key={i} style={styles.bulletRow}>
              <Text style={[styles.bullet, isUser && { color: 'rgba(255,255,255,0.7)' }]}>{num}.</Text>
              <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap' }}>{restParts}</View>
            </View>
          );
        }
        return (
          <View key={i} style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {parts}
          </View>
        );
      })}
    </View>
  );
}

// ── Typing indicator ───────────────────────────────────────────────────────────

function TypingDot({ delay }: { delay: number }) {
  const translateY = useSharedValue(0);
  useEffect(() => {
    translateY.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withSpring(-6, { damping: 4, stiffness: 200 }),
          withSpring(0, { damping: 4, stiffness: 200 })
        ),
        -1,
        false
      )
    );
  }, []);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));
  return <Animated.View style={[styles.typingDot, style]} />;
}

function TypingIndicator() {
  return (
    <Animated.View entering={FadeInDown.duration(200)} style={styles.typingWrap}>
      <View style={styles.botAvatar}>
        <MaterialIcons name="psychology" size={16} color={Colors.primary} />
      </View>
      <View style={styles.typingBubble}>
        <TypingDot delay={0} />
        <TypingDot delay={150} />
        <TypingDot delay={300} />
      </View>
      <Text style={styles.typingLabel}>HostBot is thinking…</Text>
    </Animated.View>
  );
}

// ── Message bubble ─────────────────────────────────────────────────────────────

function MessageBubble({ msg, userInitial }: { msg: HostChatMessage; userInitial: string }) {
  const isUser = msg.role === 'user';
  const time = msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <Animated.View entering={FadeInDown.duration(280).springify()} style={[styles.msgRow, isUser && styles.msgRowUser]}>
      {!isUser && (
        <View style={styles.botAvatar}>
          <MaterialIcons name="psychology" size={16} color={Colors.primary} />
        </View>
      )}

      <View style={[styles.msgGroup, isUser && styles.msgGroupUser]}>
        <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleBot]}>
          <MessageText text={msg.content} isUser={isUser} />
          <Text style={[styles.timestamp, isUser ? styles.timestampUser : styles.timestampBot]}>
            {time}
          </Text>
        </View>
      </View>

      {isUser && (
        <View style={styles.userAvatar}>
          <Text style={styles.userAvatarText}>{userInitial}</Text>
        </View>
      )}
    </Animated.View>
  );
}

// ── Suggestions bar ────────────────────────────────────────────────────────────

function SuggestionsBar({ onSelect }: { onSelect: (text: string) => void }) {
  return (
    <Animated.View entering={FadeInUp.duration(300)}>
      <View style={styles.suggestionsHeader}>
        <MaterialIcons name="lightbulb-outline" size={13} color={Colors.warning} />
        <Text style={styles.suggestionsLabel}>QUICK ACTIONS</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.suggestionsContent}
        keyboardShouldPersistTaps="handled"
      >
        {HOST_SUGGESTIONS.map((s) => (
          <TouchableOpacity
            key={s.text}
            style={styles.suggestionChip}
            onPress={() => onSelect(s.text)}
            activeOpacity={0.7}
          >
            <Text style={styles.suggestionEmoji}>{s.emoji}</Text>
            <Text style={styles.suggestionText}>{s.text}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </Animated.View>
  );
}

// ── Feature pills (shown in empty state) ──────────────────────────────────────

const FEATURE_PILLS = [
  { icon: 'bar-chart', label: 'Analytics', color: '#6366f1', bg: '#EEF2FF' },
  { icon: 'add-home', label: 'List Property', color: Colors.primary, bg: '#FFF1F2' },
  { icon: 'attach-money', label: 'Smart Pricing', color: Colors.success, bg: '#ECFDF5' },
  { icon: 'gavel', label: 'Disputes', color: Colors.warning, bg: '#FFFBEB' },
] as const;

function EmptyState() {
  return (
    <View style={styles.emptyState}>
      <Animated.View entering={FadeInDown.delay(80).springify()} style={styles.emptyIconWrap}>
        <View style={styles.emptyGlow} />
        <MaterialIcons name="psychology" size={44} color="#fff" />
      </Animated.View>

      <Animated.Text entering={FadeInDown.delay(160)} style={styles.emptyTitle}>
        Your AI Hosting Assistant
      </Animated.Text>
      <Animated.Text entering={FadeInDown.delay(220)} style={styles.emptySub}>
        Ask about your performance, get a listing proposal, or optimize your pricing — all powered by your real data.
      </Animated.Text>

      <Animated.View entering={FadeInDown.delay(300)} style={styles.featurePills}>
        {FEATURE_PILLS.map((f) => (
          <View key={f.label} style={[styles.featurePill, { backgroundColor: f.bg }]}>
            <MaterialIcons name={f.icon as any} size={16} color={f.color} />
            <Text style={[styles.featurePillText, { color: f.color }]}>{f.label}</Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

// ── Main Screen ────────────────────────────────────────────────────────────────

export default function HostAiAssistantScreen() {
  const { user } = useAuthStore();
  const { messages, isLoading, sendMessage, initGreeting, clearMessages } = useHostAiChat(user?.name);
  const [input, setInput] = useState('');
  const listRef = useRef<FlatList>(null);
  const router = useRouter();

  const userInitial = user?.name?.slice(0, 1).toUpperCase() ?? 'H';
  const showSuggestions = messages.length <= 1 && !isLoading;

  useEffect(() => {
    initGreeting();
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages, isLoading]);

  const handleSend = useCallback(() => {
    if (!input.trim() || isLoading) return;
    sendMessage(input.trim());
    setInput('');
    Keyboard.dismiss();
  }, [input, isLoading, sendMessage]);

  const handleSuggestion = useCallback(
    (text: string) => {
      sendMessage(text);
      Keyboard.dismiss();
    },
    [sendMessage]
  );

  const renderItem = useCallback(
    ({ item }: { item: HostChatMessage }) => (
      <MessageBubble msg={item} userInitial={userInitial} />
    ),
    [userInitial]
  );

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar translucent backgroundColor="transparent" barStyle="dark-content" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <View style={styles.headerAvatar}>
            <MaterialIcons name="psychology" size={20} color="#fff" />
          </View>
          <View>
            <Text style={styles.headerTitle}>HostBot</Text>
            <View style={styles.onlineRow}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>Host Intelligence · Always on</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.headerAction}
          onPress={clearMessages}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="refresh-outline" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* ── Insight banner (shows when there are messages) ── */}
      {messages.length > 1 && (
        <View style={styles.insightBanner}>
          <MaterialIcons name="info-outline" size={13} color={Colors.info} />
          <Text style={styles.insightText}>
            HostBot has access to your real listings and analytics
          </Text>
        </View>
      )}

      {/* ── Messages ── */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<EmptyState />}
          ListFooterComponent={isLoading ? <TypingIndicator /> : null}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        />

        {/* ── Suggestions ── */}
        {showSuggestions && <SuggestionsBar onSelect={handleSuggestion} />}

        {/* ── Input bar ── */}
        <View style={styles.inputBar}>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder="Ask about your listings, analytics, pricing…"
              placeholderTextColor={Colors.textMuted}
              onSubmitEditing={handleSend}
              returnKeyType="send"
              editable={!isLoading}
              multiline
              maxLength={600}
            />
          </View>
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || isLoading) && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!input.trim() || isLoading}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="paper-plane" size={18} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
        <Text style={styles.poweredBy}>Powered by StayHub AI · Grounded in your real data</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
    gap: 8,
    ...Shadow.sm,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headerCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.md,
    flexShrink: 0,
  },
  headerTitle: {
    fontSize: 16,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  onlineRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.success },
  onlineText: { fontSize: 11, color: Colors.textSecondary, fontFamily: FontFamily.sans },
  headerAction: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  // Insight banner
  insightBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#EFF6FF',
    borderBottomWidth: 1,
    borderBottomColor: '#DBEAFE',
  },
  insightText: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Colors.info,
    flex: 1,
  },

  // Messages list
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    gap: 12,
    flexGrow: 1,
  },

  // Message rows
  msgRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  msgRowUser: { flexDirection: 'row-reverse' },
  msgGroup: { flex: 1, gap: 6 },
  msgGroupUser: { alignItems: 'flex-end' },

  // Avatars
  botAvatar: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FFD6DC',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  userAvatarText: { fontSize: 13, fontFamily: FontFamily.bold, color: '#fff' },

  // Bubbles
  bubble: {
    maxWidth: '88%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
  },
  bubbleBot: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderBottomLeftRadius: 4,
    alignSelf: 'flex-start',
  },
  bubbleUser: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
    alignSelf: 'flex-end',
    ...Shadow.sm,
  },
  msgText: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.textPrimary,
    fontFamily: FontFamily.sans,
  },
  msgHeading: {
    fontFamily: FontFamily.bold,
    fontSize: 14,
    marginTop: 6,
    color: Colors.textPrimary,
  },
  msgTextUser: { color: '#fff' },
  bulletRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', paddingLeft: 4 },
  bullet: { color: Colors.primary, fontSize: 14, lineHeight: 21, flexShrink: 0 },
  timestamp: { fontSize: 10, marginTop: 2 },
  timestampBot: { color: Colors.textMuted },
  timestampUser: { color: 'rgba(255,255,255,0.6)', textAlign: 'right' },

  // Typing
  typingWrap: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 4,
  },
  typingBubble: {
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  typingDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.primary },
  typingLabel: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },

  // Suggestions
  suggestionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  suggestionsLabel: {
    fontSize: 10,
    fontFamily: FontFamily.bold,
    color: Colors.textMuted,
    letterSpacing: 0.8,
  },
  suggestionsContent: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#FFD6DC',
    backgroundColor: '#FFF5F6',
  },
  suggestionEmoji: { fontSize: 14 },
  suggestionText: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: Colors.primary,
    flexShrink: 1,
  },

  // Input bar
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  inputWrap: {
    flex: 1,
    minHeight: 44,
    maxHeight: 110,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  input: {
    fontSize: 15,
    color: Colors.textPrimary,
    fontFamily: FontFamily.sans,
    lineHeight: 20,
    padding: 0,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.md,
  },
  sendBtnDisabled: { opacity: 0.4 },
  poweredBy: {
    textAlign: 'center',
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: FontFamily.sans,
    paddingBottom: 20,
    backgroundColor: Colors.background,
  },

  // Empty state
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 40,
  },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    ...Shadow.lg,
  },
  emptyGlow: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    opacity: 0.2,
    transform: [{ scale: 1.35 }],
  },
  emptyTitle: {
    fontSize: 22,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.4,
  },
  emptySub: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    fontFamily: FontFamily.sans,
    marginBottom: 24,
  },
  featurePills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  featurePillText: {
    fontSize: 12,
    fontFamily: FontFamily.bold,
  },
});
