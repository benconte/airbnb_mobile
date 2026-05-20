import React, { useEffect, useRef, useCallback } from 'react';
import {
  Animated,
  TouchableOpacity,
  Text,
  View,
  StyleSheet,
  PanResponder,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { handleNotificationTap } from '../utils/handleNotificationTap';
import { InAppBannerState, NotificationChannel } from '../types';

// ─── Channel icon map ─────────────────────────────────────────────────────────

const CHANNEL_ICON: Record<NotificationChannel, keyof typeof Ionicons.glyphMap> = {
  bookings: 'calendar-outline',
  messages: 'chatbubble-outline',
  reminders: 'alarm-outline',
  promotions: 'pricetag-outline',
};

const CHANNEL_COLOR: Record<NotificationChannel, string> = {
  bookings: '#ff385c',
  messages: '#3B82F6',
  reminders: '#F59E0B',
  promotions: '#10B981',
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props extends InAppBannerState {
  onDismiss: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function InAppBanner({
  visible,
  title,
  body,
  data,
  channelId,
  onDismiss,
}: Props) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-200)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    if (dismissTimer.current) {
      clearTimeout(dismissTimer.current);
      dismissTimer.current = null;
    }
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -200,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start(onDismiss);
  }, [translateY, opacity, onDismiss]);

  // Swipe up to dismiss
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) =>
        gestureState.dy < -5,
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy < -20) dismiss();
      },
    })
  ).current;

  useEffect(() => {
    if (!visible) return;

    // Slide in + fade in
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 18,
        stiffness: 200,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();

    // Auto-dismiss after 4 seconds
    dismissTimer.current = setTimeout(dismiss, 4000);

    return () => {
      if (dismissTimer.current) clearTimeout(dismissTimer.current);
    };
  }, [visible, dismiss, translateY, opacity]);

  if (!visible) return null;

  const icon = CHANNEL_ICON[channelId] ?? 'notifications-outline';
  const accentColor = CHANNEL_COLOR[channelId] ?? '#ff385c';

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY }],
          opacity,
          paddingTop: insets.top + (Platform.OS === 'android' ? 12 : 8),
        },
      ]}
      {...panResponder.panHandlers}
    >
      <TouchableOpacity
        style={styles.content}
        activeOpacity={0.85}
        onPress={() => {
          dismiss();
          handleNotificationTap(data);
        }}
      >
        {/* Icon */}
        <View style={[styles.iconWrap, { backgroundColor: accentColor + '20' }]}>
          <Ionicons name={icon} size={22} color={accentColor} />
        </View>

        {/* Text */}
        <View style={styles.textWrap}>
          <Text style={styles.titleText} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.bodyText} numberOfLines={2}>
            {body}
          </Text>
        </View>

        {/* Close */}
        <TouchableOpacity onPress={dismiss} hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}>
          <Ionicons name="close" size={18} color="#9CA3AF" />
        </TouchableOpacity>
      </TouchableOpacity>

      {/* Action buttons for booking channel */}
      {channelId === 'bookings' && data.bookingId && (
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => {
              dismiss();
              handleNotificationTap(data);
            }}
          >
            <Text style={styles.actionBtnText}>View Booking</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.dismissBtn} onPress={dismiss}>
            <Text style={styles.dismissBtnText}>Dismiss</Text>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#1C1C1E',
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingBottom: 14,
    zIndex: 9999,
    // Shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 12,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 14,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  titleText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  bodyText: {
    color: '#9CA3AF',
    fontSize: 13,
    lineHeight: 18,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    paddingLeft: 54, // align with text
  },
  actionBtn: {
    flex: 1,
    backgroundColor: '#ff385c',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  actionBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  dismissBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#2C2C2E',
  },
  dismissBtnText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontWeight: '600',
  },
});
