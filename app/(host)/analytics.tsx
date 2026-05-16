import React, { useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { Colors, FontFamily, Shadow, Radius } from '@/constants/theme';
import { useHostAnalytics } from '@/features/host/hooks/useHostData';
import type { MonthlyDataPoint } from '@/features/host/types/host';

const { width: SCREEN_W } = Dimensions.get('window');

// ── Helpers ──────────────────────────────────────────────────────────────────

function fmtCurrency(n: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}

// ── KPI Card ─────────────────────────────────────────────────────────────────

interface KpiCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  delay?: number;
}

function KpiCard({ title, value, icon, iconBg, iconColor, delay = 0 }: KpiCardProps) {
  return (
    <Animated.View entering={FadeInUp.delay(delay).springify()} style={styles.kpiCard}>
      <View style={[styles.kpiIcon, { backgroundColor: iconBg }]}>{icon}</View>
      <Text style={styles.kpiLabel}>{title}</Text>
      <Text style={[styles.kpiValue, { color: iconColor }]}>{value}</Text>
    </Animated.View>
  );
}

// ── Horizontal bar chart ──────────────────────────────────────────────────────

function HBarChart({ data, valueKey, color }: {
  data: MonthlyDataPoint[];
  valueKey: 'earnings' | 'bookings';
  color: string;
}) {
  if (!data || data.length === 0) return null;
  const values = data.map((d) => d[valueKey]);
  const max = Math.max(...values, 1);
  const CHART_H = 160;
  const barW = (SCREEN_W - 64 - (data.length - 1) * 4) / data.length;

  return (
    <View style={{ gap: 8 }}>
      <View style={[styles.barChartArea, { height: CHART_H }]}>
        {data.map((d, i) => {
          const val = d[valueKey];
          const h = Math.max(4, (val / max) * (CHART_H - 20));
          const isCurrentMonth = i === new Date().getMonth();
          return (
            <View key={i} style={[styles.barCol, { width: barW }]}>
              <View
                style={[
                  styles.bar,
                  {
                    height: h,
                    width: barW,
                    backgroundColor: isCurrentMonth ? color : color + '55',
                    borderRadius: 4,
                  },
                ]}
              />
            </View>
          );
        })}
      </View>
      <View style={styles.barLabels}>
        {data.map((d, i) => (
          <Text key={i} style={[styles.barLabel, { width: barW }]}>
            {d.month.slice(0, 3)}
          </Text>
        ))}
      </View>
    </View>
  );
}

// ── Donut chart (pure RN Views as segments) ───────────────────────────────────

function DonutChart({
  confirmed,
  pending,
  cancelled,
}: {
  confirmed: number;
  pending: number;
  cancelled: number;
}) {
  const total = confirmed + pending + cancelled || 1;
  const segments = [
    { label: 'Confirmed', value: confirmed, color: Colors.success },
    { label: 'Pending', value: pending, color: Colors.warning },
    { label: 'Cancelled', value: cancelled, color: Colors.error },
  ];

  return (
    <View style={styles.donutWrap}>
      {/* Visual: stacked percentage bars */}
      <View style={styles.donutBars}>
        {segments.map((seg, i) => {
          const pct = Math.round((seg.value / total) * 100);
          return (
            <View key={i} style={styles.donutSegRow}>
              <View style={[styles.donutDot, { backgroundColor: seg.color }]} />
              <Text style={styles.donutSegLabel}>{seg.label}</Text>
              <View style={styles.donutBarTrack}>
                <View
                  style={[
                    styles.donutBarFill,
                    { width: `${pct}%`, backgroundColor: seg.color },
                  ]}
                />
              </View>
              <Text style={styles.donutCount}>{seg.value}</Text>
              <Text style={styles.donutPct}>({pct}%)</Text>
            </View>
          );
        })}
      </View>

      {/* Center total */}
      <View style={styles.donutTotal}>
        <Text style={styles.donutTotalNum}>{total}</Text>
        <Text style={styles.donutTotalLabel}>Total</Text>
      </View>
    </View>
  );
}

// ── Monthly breakdown table ───────────────────────────────────────────────────

function MonthlyTable({ data }: { data: MonthlyDataPoint[] }) {
  const currentMonth = new Date().getMonth();

  return (
    <View>
      {/* Header */}
      <View style={styles.tableHeader}>
        <Text style={[styles.tableCell, { flex: 2 }]}>Month</Text>
        <Text style={[styles.tableCell, styles.tableCellRight]}>Bookings</Text>
        <Text style={[styles.tableCell, styles.tableCellRight]}>Earnings</Text>
        <Text style={[styles.tableCell, styles.tableCellRight]}>Avg</Text>
      </View>

      {/* Rows */}
      {data.map((row, i) => {
        const avg = row.bookings > 0 ? row.earnings / row.bookings : 0;
        const isCurrent = i === currentMonth;
        return (
          <View
            key={i}
            style={[styles.tableRow, isCurrent && styles.tableRowHighlight]}
          >
            <View style={[{ flex: 2, flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
              <Text style={styles.tableRowText}>{row.month}</Text>
              {isCurrent && (
                <View style={styles.nowBadge}>
                  <Text style={styles.nowBadgeText}>Now</Text>
                </View>
              )}
            </View>
            <Text style={[styles.tableRowText, styles.tableCellRight]}>{row.bookings}</Text>
            <Text style={[styles.tableRowText, styles.tableCellRight, { color: Colors.success }]}>
              {fmtCurrency(row.earnings)}
            </Text>
            <Text style={[styles.tableRowText, styles.tableCellRight, { color: Colors.textSecondary }]}>
              {fmtCurrency(avg)}
            </Text>
          </View>
        );
      })}

      {/* Totals */}
      <View style={[styles.tableRow, styles.tableRowTotal]}>
        <Text style={[styles.tableCell, { flex: 2, color: Colors.textPrimary }]}>Total (YTD)</Text>
        <Text style={[styles.tableCell, styles.tableCellRight, { color: Colors.textPrimary }]}>
          {data.reduce((s, r) => s + r.bookings, 0)}
        </Text>
        <Text style={[styles.tableCell, styles.tableCellRight, { color: Colors.primary }]}>
          {fmtCurrency(data.reduce((s, r) => s + r.earnings, 0))}
        </Text>
        <Text style={[styles.tableCell, styles.tableCellRight, { color: Colors.textSecondary }]}>
          —
        </Text>
      </View>
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function HostAnalyticsScreen() {
  const { data: analytics, isLoading, refetch, isRefetching } = useHostAnalytics();

  const totalBookings = analytics?.totalBookings ?? 0;
  const confirmedRate =
    totalBookings > 0
      ? Math.round(((analytics?.confirmedBookings ?? 0) / totalBookings) * 100)
      : 0;

  const kpis = [
    {
      title: 'All-Time Revenue',
      value: fmtCurrency(analytics?.allTimeEarnings ?? 0),
      icon: <Ionicons name="cash-outline" size={20} color={Colors.primary} />,
      iconBg: '#FFF1F2',
      iconColor: Colors.primary,
    },
    {
      title: 'This Month',
      value: fmtCurrency(analytics?.monthlyEarnings ?? 0),
      icon: <Ionicons name="trending-up-outline" size={20} color={Colors.success} />,
      iconBg: '#ECFDF5',
      iconColor: Colors.success,
    },
    {
      title: 'Total Bookings',
      value: String(analytics?.totalBookings ?? 0),
      icon: <Ionicons name="calendar-outline" size={20} color="#6366f1" />,
      iconBg: '#EEF2FF',
      iconColor: '#6366f1',
    },
    {
      title: 'Active Listings',
      value: String(analytics?.totalListings ?? 0),
      icon: <Ionicons name="home-outline" size={20} color={Colors.warning} />,
      iconBg: '#FFFBEB',
      iconColor: Colors.warning,
    },
    {
      title: 'Confirm Rate',
      value: `${confirmedRate}%`,
      icon: <Ionicons name="checkmark-circle-outline" size={20} color="#8b5cf6" />,
      iconBg: '#F5F3FF',
      iconColor: '#8b5cf6',
    },
  ];

  const onRefresh = useCallback(() => refetch(), [refetch]);

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        {/* ── Page header ── */}
        <Animated.View entering={FadeInDown.duration(300)} style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Analytics</Text>
          <Text style={styles.pageSub}>Track your earnings & booking performance</Text>
        </Animated.View>

        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <>
            {/* ── KPI cards ── */}
            <View style={styles.kpiGrid}>
              {kpis.map((kpi, i) => (
                <KpiCard
                  key={kpi.title}
                  title={kpi.title}
                  value={kpi.value}
                  icon={kpi.icon}
                  iconBg={kpi.iconBg}
                  iconColor={kpi.iconColor}
                  delay={i * 60}
                />
              ))}
            </View>

            {/* ── Monthly earnings bar chart ── */}
            <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardAccent} />
                <Text style={styles.cardTitle}>Monthly Earnings</Text>
              </View>
              {analytics?.monthlyData && analytics.monthlyData.length > 0 ? (
                <HBarChart
                  data={analytics.monthlyData}
                  valueKey="earnings"
                  color={Colors.primary}
                />
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>No earnings data yet</Text>
                </View>
              )}
            </Animated.View>

            {/* ── Booking status donut ── */}
            <Animated.View entering={FadeInDown.delay(280).springify()} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={[styles.cardAccent, { backgroundColor: '#6366f1' }]} />
                <Text style={styles.cardTitle}>Booking Status Breakdown</Text>
              </View>
              <DonutChart
                confirmed={analytics?.confirmedBookings ?? 0}
                pending={analytics?.pendingBookings ?? 0}
                cancelled={analytics?.cancelledBookings ?? 0}
              />
            </Animated.View>

            {/* ── Monthly bookings bar chart ── */}
            <Animated.View entering={FadeInDown.delay(340).springify()} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={[styles.cardAccent, { backgroundColor: '#6366f1' }]} />
                <Text style={styles.cardTitle}>Monthly Bookings</Text>
              </View>
              {analytics?.monthlyData && analytics.monthlyData.length > 0 ? (
                <HBarChart
                  data={analytics.monthlyData}
                  valueKey="bookings"
                  color="#6366f1"
                />
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>No booking data yet</Text>
                </View>
              )}
            </Animated.View>

            {/* ── Monthly breakdown table ── */}
            <Animated.View entering={FadeInDown.delay(400).springify()} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={[styles.cardAccent, { backgroundColor: Colors.warning }]} />
                <Text style={styles.cardTitle}>Monthly Breakdown</Text>
              </View>
              {analytics?.monthlyData && analytics.monthlyData.length > 0 ? (
                <MonthlyTable data={analytics.monthlyData} />
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>No data available</Text>
                </View>
              )}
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
  loadingWrap: { paddingVertical: 60, alignItems: 'center' },

  pageHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  pageTitle: {
    fontSize: 24,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  pageSub: {
    fontSize: 13,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
    marginTop: 2,
  },

  // KPI grid (2-col wrap)
  kpiGrid: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  kpiCard: {
    backgroundColor: Colors.background,
    borderRadius: Radius.lg,
    padding: 14,
    minWidth: '30%',
    flex: 1,
    gap: 6,
    ...Shadow.sm,
  },
  kpiIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  kpiLabel: {
    fontSize: 10,
    fontFamily: FontFamily.medium,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  kpiValue: {
    fontSize: 18,
    fontFamily: FontFamily.bold,
    letterSpacing: -0.3,
  },

  // Card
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
    gap: 10,
    marginBottom: 14,
  },
  cardAccent: {
    width: 4,
    height: 20,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
  },

  // Bar chart
  barChartArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  barCol: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
  },
  bar: {},
  barLabels: {
    flexDirection: 'row',
    gap: 4,
  },
  barLabel: {
    fontSize: 9,
    fontFamily: FontFamily.medium,
    color: Colors.textMuted,
    textAlign: 'center',
  },

  // Donut
  donutWrap: { position: 'relative' },
  donutBars: { gap: 10 },
  donutSegRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  donutDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    flexShrink: 0,
  },
  donutSegLabel: {
    fontSize: 13,
    fontFamily: FontFamily.medium,
    color: Colors.textSecondary,
    width: 80,
    flexShrink: 0,
  },
  donutBarTrack: {
    flex: 1,
    height: 8,
    backgroundColor: Colors.surface,
    borderRadius: 4,
    overflow: 'hidden',
  },
  donutBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  donutCount: {
    fontSize: 13,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    width: 28,
    textAlign: 'right',
    flexShrink: 0,
  },
  donutPct: {
    fontSize: 11,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
    width: 36,
    flexShrink: 0,
  },
  donutTotal: {
    position: 'absolute',
    top: -4,
    right: 0,
    alignItems: 'center',
  },
  donutTotalNum: {
    fontSize: 22,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
  },
  donutTotalLabel: {
    fontSize: 11,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
  },

  // Table
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: Colors.border,
    marginBottom: 4,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  tableRowHighlight: {
    backgroundColor: Colors.primary + '08',
    borderRadius: 8,
    paddingHorizontal: 4,
    marginHorizontal: -4,
  },
  tableRowTotal: {
    borderTopWidth: 2,
    borderTopColor: Colors.border,
    borderBottomWidth: 0,
    marginTop: 4,
    paddingTop: 10,
  },
  tableCell: {
    fontSize: 11,
    fontFamily: FontFamily.bold,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    flex: 1,
  },
  tableCellRight: { textAlign: 'right' },
  tableRowText: {
    fontSize: 13,
    fontFamily: FontFamily.medium,
    color: Colors.textPrimary,
    flex: 1,
  },
  nowBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  nowBadgeText: {
    fontSize: 9,
    fontFamily: FontFamily.bold,
    color: '#fff',
  },

  emptyState: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    fontFamily: FontFamily.medium,
    color: Colors.textMuted,
  },
});
