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
  Pressable,
  Keyboard,
  StatusBar,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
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
import { useAiChat, ChatMessage, ListingSnippet } from '@/features/guest/ai/hooks/useAiChat';

// ── Suggestion chips ───────────────────────────────────────────────────────────

const SUGGESTIONS = [
  { emoji: '🏠', text: 'Find a villa in Cape Town' },
  { emoji: '💰', text: 'Listings under $100/night' },
  { emoji: '📋', text: 'How do bookings work?' },
  { emoji: '⚖️', text: 'How do I file a dispute?' },
  { emoji: '🔍', text: 'Show apartments for 2 guests' },
  { emoji: '🌊', text: 'Beachfront properties' },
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

        if (line.trim().startsWith('###')) {
          return (
            <Text key={i} style={[styles.msgText, isUser ? styles.msgTextUser : null, { fontFamily: FontFamily.bold, marginTop: 6 }]}>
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
        return (
          <View key={i} style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {parts}
          </View>
        );
      })}
    </View>
  );
}

// ── Listing cards carousel ─────────────────────────────────────────────────────

function ListingCards({ listings }: { listings: ListingSnippet[] }) {
  const router = useRouter();
  if (!listings.length) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.listingsScroll}
      contentContainerStyle={styles.listingsContent}
    >
      {listings.map((l) => (
        <Pressable
          key={l.id}
          style={styles.listingCard}
          onPress={() => router.push(`/listing/${l.id}`)}
        >
          <View style={styles.listingImageWrap}>
            {l.photo ? (
              <Image source={{ uri: l.photo }} style={styles.listingImage} contentFit="cover" />
            ) : (
              <View style={[styles.listingImage, styles.listingImageFallback]}>
                <Text style={{ fontSize: 28 }}>🏠</Text>
              </View>
            )}
            {l.rating != null && (
              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={10} color="#F59E0B" />
                <Text style={styles.ratingText}>{l.rating.toFixed(1)}</Text>
              </View>
            )}
          </View>
          <View style={styles.listingInfo}>
            <Text style={styles.listingTitle} numberOfLines={1}>{l.title}</Text>
            <View style={styles.listingLocationRow}>
              <Ionicons name="location-outline" size={11} color={Colors.textMuted} />
              <Text style={styles.listingLocation} numberOfLines={1}>{l.location}</Text>
            </View>
            <Text style={styles.listingPrice}>
              <Text style={styles.listingPriceNum}>${l.pricePerNight}</Text>
              <Text style={styles.listingPriceUnit}>/night</Text>
            </Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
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
        <Text style={styles.botAvatarIcon}>✦</Text>
      </View>
      <View style={styles.typingBubble}>
        <TypingDot delay={0} />
        <TypingDot delay={150} />
        <TypingDot delay={300} />
      </View>
    </Animated.View>
  );
}

// ── Message bubble ─────────────────────────────────────────────────────────────

function MessageBubble({ msg, userInitial }: { msg: ChatMessage; userInitial: string }) {
  const isUser = msg.role === 'user';
  const time = msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <Animated.View entering={FadeInDown.duration(280).springify()} style={[styles.msgRow, isUser && styles.msgRowUser]}>
      {/* Avatar */}
      {!isUser && (
        <View style={styles.botAvatar}>
          <Text style={styles.botAvatarIcon}>✦</Text>
        </View>
      )}

      <View style={[styles.msgGroup, isUser && styles.msgGroupUser]}>
        {/* Bubble */}
        <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleBot]}>
          <MessageText text={msg.content} isUser={isUser} />
          <Text style={[styles.timestamp, isUser ? styles.timestampUser : styles.timestampBot]}>
            {time}
          </Text>
        </View>

        {/* Listing cards */}
        {!isUser && msg.listings && msg.listings.length > 0 && (
          <ListingCards listings={msg.listings} />
        )}
      </View>

      {/* User avatar */}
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
        <Text style={styles.suggestionsLabel}>QUICK QUESTIONS</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.suggestionsContent}
        keyboardShouldPersistTaps="handled"
      >
        {SUGGESTIONS.map((s) => (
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

// ── Main Screen ────────────────────────────────────────────────────────────────

export default function AiAssistantScreen() {
  const { user } = useAuthStore();
  const { messages, isLoading, sendMessage, initGreeting, clearMessages } = useAiChat(user?.name);
  const [input, setInput] = useState('');
  const listRef = useRef<FlatList>(null);

  const userInitial = user?.name?.slice(0, 1).toUpperCase() ?? 'U';
  const showSuggestions = messages.length <= 1 && !isLoading;

  // Init greeting on mount
  useEffect(() => {
    initGreeting();
  }, []);

  // Scroll to bottom when messages change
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

  const handleSuggestion = useCallback((text: string) => {
    sendMessage(text);
    Keyboard.dismiss();
  }, [sendMessage]);

  const renderItem = useCallback(
    ({ item }: { item: ChatMessage }) => (
      <MessageBubble msg={item} userInitial={userInitial} />
    ),
    [userInitial]
  );

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />
      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerAvatar}>
            <Ionicons name="sparkles" size={18} color="#fff" />
          </View>
          <View>
            <Text style={styles.headerTitle}>StayBot</Text>
            <View style={styles.onlineRow}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>AI Help Desk · Always here</Text>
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
              placeholder="Ask me anything…"
              placeholderTextColor={Colors.textMuted}
              onSubmitEditing={handleSend}
              returnKeyType="send"
              editable={!isLoading}
              multiline
              maxLength={500}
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
        <Text style={styles.poweredBy}>Powered by StayHub AI</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ── Empty / welcome state ──────────────────────────────────────────────────────

function EmptyState() {
  return (
    <View style={styles.emptyState}>
      <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.emptyIconWrap}>
        <View style={styles.emptyGlow} />
        <Ionicons name="sparkles" size={40} color="#fff" />
      </Animated.View>
      <Animated.Text entering={FadeInDown.delay(200)} style={styles.emptyTitle}>
        How can I help you?
      </Animated.Text>
      <Animated.Text entering={FadeInDown.delay(280)} style={styles.emptySub}>
        I'm StayBot, your AI travel assistant. Ask me anything about listings, bookings, or the platform.
      </Animated.Text>
    </View>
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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
    ...Shadow.sm,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.md,
  },
  headerTitle: {
    fontSize: 16,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  onlineRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.success,
  },
  onlineText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: FontFamily.sans,
  },
  headerAction: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Messages list
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    gap: 12,
    flexGrow: 1,
  },

  // Message row
  msgRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  msgRowUser: { flexDirection: 'row-reverse' },
  msgGroup: { flex: 1, gap: 6 },
  msgGroupUser: { alignItems: 'flex-end' },

  // Avatars
  botAvatar: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FFD6DC',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  botAvatarIcon: { fontSize: 14, color: Colors.primary },
  userAvatar: {
    width: 30,
    height: 30,
    borderRadius: 10,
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
    lineHeight: 20,
    color: Colors.textPrimary,
    fontFamily: FontFamily.sans,
  },
  msgTextUser: { color: '#fff' },
  bulletRow: { flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
  bullet: { color: Colors.primary, fontSize: 14, lineHeight: 20, flexShrink: 0 },
  timestamp: { fontSize: 10, marginTop: 2 },
  timestampBot: { color: Colors.textMuted },
  timestampUser: { color: 'rgba(255,255,255,0.6)', textAlign: 'right' },

  // Listing cards
  listingsScroll: { marginTop: 6 },
  listingsContent: { gap: 8, paddingRight: 4 },
  listingCard: {
    width: 148,
    borderRadius: 14,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadow.sm,
  },
  listingImageWrap: { height: 90, position: 'relative' },
  listingImage: { width: '100%', height: '100%' },
  listingImageFallback: {
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ratingText: { fontSize: 10, color: '#fff', fontFamily: FontFamily.bold },
  listingInfo: { padding: 8, gap: 3 },
  listingTitle: { fontSize: 12, fontFamily: FontFamily.bold, color: Colors.textPrimary },
  listingLocationRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  listingLocation: { fontSize: 11, color: Colors.textMuted, flex: 1 },
  listingPrice: { marginTop: 2 },
  listingPriceNum: { fontSize: 13, fontFamily: FontFamily.bold, color: Colors.primary },
  listingPriceUnit: { fontSize: 10, color: Colors.textMuted, fontFamily: FontFamily.sans },

  // Typing indicator
  typingWrap: { flexDirection: 'row', gap: 8, alignItems: 'flex-end', paddingHorizontal: 16, marginTop: 4 },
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
  typingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },

  // Suggestions
  suggestionsHeader: {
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
    gap: 5,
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
    paddingHorizontal: 36,
    paddingVertical: 40,
  },
  emptyIconWrap: {
    width: 84,
    height: 84,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    ...Shadow.lg,
  },
  emptyGlow: {
    position: 'absolute',
    width: 84,
    height: 84,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    opacity: 0.25,
    transform: [{ scale: 1.3 }],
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
  },
});
