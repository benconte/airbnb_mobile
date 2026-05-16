import React, { useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Colors, FontFamily, Shadow, Radius } from '@/constants/theme';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useHostAnalytics } from '@/features/host/hooks/useHostData';
import type { BookingStatus, MonthlyDataPoint, RecentBooking } from '@/features/host/types/host';

const { width: SCREEN_W } = Dimensions.get('window');

// ── Helpers ──────────────────────────────────────────────────────────────────

function fmtCurrency(n: number) {
  if (n >= 1000) return `$${(n / 1000).toFixed(1)}k`;
  return `$${n.toFixed(0)}`;
}

function fmtCurrencyFull(n: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}

function statusConfig(status: BookingStatus) {
  const map = {
    CONFIRMED: { label: 'Confirmed', color: Colors.success, bg: '#ECFDF5' },
    PENDING: { label: 'Pending', color: Colors.warning, bg: '#FFFBEB' },
    CANCELLED: { label: 'Cancelled', color: Colors.error, bg: '#FEF2F2' },
  };
  return map[status];
}

// ── Mini sparkline (SVG via paths on RN Svg — we replicate with a View bar chart) ─

function MiniBarChart({ data, color }: { data: number[]; color: string }) {
  if (!data || data.length < 2) return null;
  const max = Math.max(...data, 1);
  return (
    <View style={styles.miniChart}>
      {data.slice(-6).map((v, i) => (
        <View
          key={i}
          style={[
            styles.miniBar,
            {
              height: Math.max(4, (v / max) * 32),
              backgroundColor: color,
              opacity: i === data.slice(-6).length - 1 ? 1 : 0.4 + i * 0.1,
            },
          ]}
        />
      ))}
    </View>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  iconBg: string;
  sparkData?: number[];
  sparkColor?: string;
  delay?: number;
}

function StatCard({ title, value, icon, iconBg, sparkData, sparkColor, delay = 0 }: StatCardProps) {
  return (
    <Animated.View entering={FadeInUp.delay(delay).springify()} style={styles.statCard}>
      <View style={styles.statCardTop}>
        <View style={[styles.statIconWrap, { backgroundColor: iconBg }]}>{icon}</View>
        {sparkData && sparkData.length > 1 && sparkColor && (
          <MiniBarChart data={sparkData} color={sparkColor} />
        )}
      </View>
      <Text style={styles.statLabel}>{title}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </Animated.View>
  );
}

// ── Booking status row ────────────────────────────────────────────────────────

function BookingStatusRow({
  confirmed,
  pending,
  cancelled,
}: {
  confirmed: number;
  pending: number;
  cancelled: number;
}) {
  const items = [
    { label: 'Confirmed', count: confirmed, color: Colors.success, bg: '#ECFDF5', icon: 'checkmark-circle-outline' as const },
    { label: 'Pending', count: pending, color: Colors.warning, bg: '#FFFBEB', icon: 'time-outline' as const },
    { label: 'Cancelled', count: cancelled, color: Colors.error, bg: '#FEF2F2', icon: 'close-circle-outline' as const },
  ];

  return (
    <View style={styles.statusRow}>
      {items.map((item, i) => (
        <Animated.View
          key={item.label}
          entering={FadeInDown.delay(200 + i * 80).springify()}
          style={[styles.statusCard, { backgroundColor: item.bg }]}
        >
          <View style={[styles.statusIconWrap, { backgroundColor: item.color + '20' }]}>
            <Ionicons name={item.icon} size={22} color={item.color} />
          </View>
          <Text style={[styles.statusCount, { color: item.color }]}>{item.count}</Text>
          <Text style={styles.statusLabel}>{item.label}</Text>
        </Animated.View>
      ))}
    </View>
  );
}

// ── Earnings area chart (pure RN View bars) ───────────────────────────────────

function EarningsChart({ data }: { data: MonthlyDataPoint[] }) {
  if (!data || data.length === 0) return null;
  const max = Math.max(...data.map((d) => d.earnings), 1);
  const barW = (SCREEN_W - 64) / data.length - 4;

  return (
    <View>
      <View style={styles.chartArea}>
        {data.map((d, i) => {
          const h = Math.max(4, (d.earnings / max) * 100);
          const isLast = i === data.length - 1;
          return (
            <View key={i} style={styles.chartBarCol}>
              <View
                style={[
                  styles.chartBar,
                  {
                    height: h,
                    width: barW,
                    backgroundColor: isLast ? Colors.primary : Colors.primary + '50',
                    borderRadius: 4,
                  },
                ]}
              />
              <Text style={styles.chartLabel}>{d.month.slice(0, 3)}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ── Recent booking item ───────────────────────────────────────────────────────

function BookingItem({ booking }: { booking: RecentBooking }) {
  const cfg = statusConfig(booking.status);
  const initial = booking.guest.name.charAt(0).toUpperCase();

  return (
    <View style={styles.bookingItem}>
      <View style={styles.bookingAvatar}>
        {booking.guest.avatar ? (
          <Image source={{ uri: booking.guest.avatar }} style={styles.bookingAvatarImg} contentFit="cover" />
        ) : (
          <Text style={styles.bookingAvatarText}>{initial}</Text>
        )}
      </View>
      <View style={styles.bookingInfo}>
        <Text style={styles.bookingGuestName} numberOfLines={1}>{booking.guest.name}</Text>
        <Text style={styles.bookingListingTitle} numberOfLines={1}>{booking.listing.title}</Text>
      </View>
      <View style={styles.bookingRight}>
        <Text style={styles.bookingPrice}>{fmtCurrencyFull(booking.totalPrice)}</Text>
        <View style={[styles.bookingBadge, { backgroundColor: cfg.bg }]}>
          <Text style={[styles.bookingBadgeText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
      </View>
    </View>
  );
}

// ── Quick actions ─────────────────────────────────────────────────────────────

function QuickActions() {
  const router = useRouter();
  const ACTIONS = [
    { label: 'Add Listing', icon: 'add-circle-outline', color: Colors.primary, bg: '#FFF1F2', route: '/(host)/add-listing' },
    { label: 'Analytics', icon: 'bar-chart-outline', color: '#6366f1', bg: '#EEF2FF', route: '/(host)/analytics' },
    { label: 'Bookings', icon: 'calendar-outline', color: Colors.success, bg: '#ECFDF5', route: '/(host)/bookings' },
    { label: 'My Listings', icon: 'home-outline', color: Colors.warning, bg: '#FFFBEB', route: '/(host)/listings' },
  ] as const;

  return (
    <View style={styles.quickActions}>
      {ACTIONS.map((a, i) => (
        <Animated.View key={a.label} entering={FadeInDown.delay(400 + i * 60).springify()}>
          <TouchableOpacity
            style={[styles.quickAction, { backgroundColor: a.bg }]}
            onPress={() => router.push(a.route as never)}
            activeOpacity={0.75}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: a.color + '20' }]}>
              <Ionicons name={a.icon as any} size={22} color={a.color} />
            </View>
            <Text style={[styles.quickActionLabel, { color: a.color }]}>{a.label}</Text>
          </TouchableOpacity>
        </Animated.View>
      ))}
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function HostDashboardScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { data: analytics, isLoading, refetch, isRefetching } = useHostAnalytics();

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.name?.split(' ')[0] ?? 'Host';

  const statCards = [
    {
      title: 'Total Listings',
      value: String(analytics?.totalListings ?? 0),
      icon: <Ionicons name="home-outline" size={20} color="#6366f1" />,
      iconBg: '#EEF2FF',
      delay: 0,
    },
    {
      title: 'Total Bookings',
      value: String(analytics?.totalBookings ?? 0),
      icon: <Ionicons name="calendar-outline" size={20} color={Colors.primary} />,
      iconBg: '#FFF1F2',
      sparkData: analytics?.monthlyData.map((d) => d.bookings),
      sparkColor: Colors.primary,
      delay: 80,
    },
    {
      title: 'Monthly Earnings',
      value: fmtCurrency(analytics?.monthlyEarnings ?? 0),
      icon: <Ionicons name="cash-outline" size={20} color={Colors.success} />,
      iconBg: '#ECFDF5',
      sparkData: analytics?.monthlyData.map((d) => d.earnings),
      sparkColor: Colors.success,
      delay: 160,
    },
    {
      title: 'All-Time Revenue',
      value: fmtCurrency(analytics?.allTimeEarnings ?? 0),
      icon: <Ionicons name="trending-up-outline" size={20} color={Colors.warning} />,
      iconBg: '#FFFBEB',
      delay: 240,
    },
  ];

  const onRefresh = useCallback(() => refetch(), [refetch]);

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* ── Welcome Banner ── */}
        <Animated.View entering={FadeInDown.duration(400).springify()} style={styles.welcomeBanner}>
          <View style={styles.welcomeBlob1} />
          <View style={styles.welcomeBlob2} />
          <View style={styles.welcomeContent}>
            <Text style={styles.welcomeDate}>
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long', month: 'long', day: 'numeric',
              })}
            </Text>
            <Text style={styles.welcomeTitle}>
              {greeting}, {firstName}! 👋
            </Text>
            <Text style={styles.welcomeSub}>
              Here's what's happening with your listings today.
            </Text>
            <View style={styles.welcomeActions}>
              <TouchableOpacity
                style={styles.welcomeCTA}
                onPress={() => router.push('/(host)/add-listing' as never)}
                activeOpacity={0.85}
              >
                <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
                <Text style={styles.welcomeCTAText}>Add Listing</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.welcomeSecondary}
                onPress={() => router.push('/(host)/bookings' as never)}
                activeOpacity={0.85}
              >
                <Text style={styles.welcomeSecondaryText}>View Bookings</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>

        {/* ── Stat cards ── */}
        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <>
            <View style={styles.statsGrid}>
              {statCards.map((s) => (
                <StatCard
                  key={s.title}
                  title={s.title}
                  value={s.value}
                  icon={s.icon}
                  iconBg={s.iconBg}
                  sparkData={s.sparkData}
                  sparkColor={s.sparkColor}
                  delay={s.delay}
                />
              ))}
            </View>

            {/* ── Booking status overview ── */}
            <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.section}>
              <Text style={styles.sectionTitle}>Booking Overview</Text>
              <BookingStatusRow
                confirmed={analytics?.confirmedBookings ?? 0}
                pending={analytics?.pendingBookings ?? 0}
                cancelled={analytics?.cancelledBookings ?? 0}
              />
            </Animated.View>

            {/* ── Earnings chart ── */}
            <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <View style={styles.cardAccent} />
                  <Text style={styles.cardTitle}>Earnings This Year</Text>
                </View>
                <TouchableOpacity onPress={() => router.push('/(host)/analytics' as never)}>
                  <Text style={styles.viewAll}>Full Analytics →</Text>
                </TouchableOpacity>
              </View>
              {analytics?.monthlyData && analytics.monthlyData.length > 0 ? (
                <EarningsChart data={analytics.monthlyData} />
              ) : (
                <View style={styles.emptyChart}>
                  <Text style={styles.emptyText}>No earnings data yet</Text>
                </View>
              )}
            </Animated.View>

            {/* ── Recent bookings ── */}
            <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <View style={styles.cardAccent} />
                  <Text style={styles.cardTitle}>Recent Bookings</Text>
                </View>
                <TouchableOpacity onPress={() => router.push('/(host)/bookings' as never)}>
                  <Text style={styles.viewAll}>View All →</Text>
                </TouchableOpacity>
              </View>

              {!analytics?.recentBookings || analytics.recentBookings.length === 0 ? (
                <View style={styles.emptyBookings}>
                  <Ionicons name="clipboard-outline" size={36} color={Colors.textMuted} />
                  <Text style={styles.emptyText}>No bookings yet</Text>
                  <Text style={styles.emptySubText}>Bookings from guests will appear here</Text>
                </View>
              ) : (
                <View style={styles.bookingsList}>
                  {analytics.recentBookings.slice(0, 5).map((b) => (
                    <BookingItem key={b.id} booking={b} />
                  ))}
                </View>
              )}
            </Animated.View>

            {/* ── Quick actions ── */}
            <Animated.View entering={FadeInDown.delay(400).springify()} style={styles.section}>
              <Text style={styles.sectionTitle}>Quick Actions</Text>
              <QuickActions />
            </Animated.View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.surface },
  scroll: { paddingBottom: 32 },

  loadingWrap: {
    paddingVertical: 60,
    alignItems: 'center',
  },

  // Welcome banner
  welcomeBanner: {
    margin: 16,
    borderRadius: Radius['2xl'],
    backgroundColor: Colors.primary,
    overflow: 'hidden',
    ...Shadow.lg,
  },
  welcomeBlob1: {
    position: 'absolute',
    top: -40,
    right: -20,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  welcomeBlob2: {
    position: 'absolute',
    bottom: -30,
    right: 60,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,200,0,0.15)',
  },
  welcomeContent: { padding: 20, paddingBottom: 22 },
  welcomeDate: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 4,
  },
  welcomeTitle: {
    fontSize: 22,
    fontFamily: FontFamily.bold,
    color: '#fff',
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  welcomeSub: {
    fontSize: 13,
    fontFamily: FontFamily.sans,
    color: 'rgba(255,255,255,0.75)',
    marginBottom: 16,
  },
  welcomeActions: { flexDirection: 'row', gap: 10 },
  welcomeCTA: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radius.full,
    ...Shadow.sm,
  },
  welcomeCTAText: {
    fontSize: 13,
    fontFamily: FontFamily.bold,
    color: Colors.primary,
  },
  welcomeSecondary: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  welcomeSecondaryText: {
    fontSize: 13,
    fontFamily: FontFamily.medium,
    color: '#fff',
  },

  // Stats grid (2 cols)
  statsGrid: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 8,
  },
  statCard: {
    backgroundColor: Colors.background,
    borderRadius: Radius.lg,
    padding: 16,
    flex: 1,
    minWidth: '45%',
    ...Shadow.sm,
  },
  statCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  statIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 24,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },

  // Mini bar chart
  miniChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 32,
  },
  miniBar: {
    width: 6,
    borderRadius: 3,
  },

  // Booking status
  section: { paddingHorizontal: 16, marginBottom: 12 },
  sectionTitle: {
    fontSize: 16,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    marginBottom: 12,
  },
  statusRow: { flexDirection: 'row', gap: 10 },
  statusCard: {
    flex: 1,
    borderRadius: Radius.lg,
    padding: 14,
    alignItems: 'center',
    gap: 6,
  },
  statusIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCount: {
    fontSize: 22,
    fontFamily: FontFamily.bold,
    letterSpacing: -0.4,
  },
  statusLabel: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },

  // Card (chart + bookings)
  card: {
    backgroundColor: Colors.background,
    borderRadius: Radius.lg,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    ...Shadow.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cardHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardAccent: {
    width: 4,
    height: 22,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
  },
  viewAll: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: Colors.primary,
  },

  // Earnings chart
  chartArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 120,
    gap: 4,
    paddingBottom: 20,
  },
  chartBarCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  chartBar: {},
  chartLabel: {
    position: 'absolute',
    bottom: 0,
    fontSize: 9,
    fontFamily: FontFamily.medium,
    color: Colors.textMuted,
  },

  emptyChart: {
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBookings: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 6,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: FontFamily.medium,
    color: Colors.textSecondary,
  },
  emptySubText: {
    fontSize: 12,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
  },

  // Booking list
  bookingsList: { gap: 1 },
  bookingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  bookingAvatar: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: Colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  bookingAvatarImg: { width: 40, height: 40 },
  bookingAvatarText: {
    fontSize: 15,
    fontFamily: FontFamily.bold,
    color: Colors.primary,
  },
  bookingInfo: { flex: 1, gap: 2 },
  bookingGuestName: {
    fontSize: 14,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
  },
  bookingListingTitle: {
    fontSize: 12,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
  },
  bookingRight: { alignItems: 'flex-end', gap: 4 },
  bookingPrice: {
    fontSize: 13,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
  },
  bookingBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  bookingBadgeText: {
    fontSize: 10,
    fontFamily: FontFamily.bold,
  },

  // Quick actions
  quickActions: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  quickAction: {
    width: (SCREEN_W - 32 - 10) / 2 - 5,
    borderRadius: Radius.lg,
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  quickActionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionLabel: {
    fontSize: 13,
    fontFamily: FontFamily.bold,
  },
});
