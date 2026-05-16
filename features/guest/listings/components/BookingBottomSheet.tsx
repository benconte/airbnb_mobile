import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  ActivityIndicator,
  Alert,
  StyleSheet,
  Pressable,
} from 'react-native';
import {
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetBackdrop,
} from '@gorhom/bottom-sheet';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Colors, Radius, Shadow, Spacing, FontFamily, FontSize } from '@/constants/theme';
import type { ListingPricing } from '../types';
import { useCreateBooking } from '../hooks/useCreateBooking';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SERVICE_FEE_PCT = 0.14;
const CLEANING_FEE_THRESHOLD = 1;

interface Props {
  listingId: string;
  basePrice: number;
  pricings?: ListingPricing[];
  maxGuests?: number;
  bottomSheetRef: React.RefObject<BottomSheetModal | null>;
}

function formatDate(dateStr: string) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function diffDays(a: string, b: string) {
  if (!a || !b) return 0;
  return Math.max(
    0,
    Math.round((new Date(b).getTime() - new Date(a).getTime()) / (1000 * 60 * 60 * 24))
  );
}

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

function tomorrowISO() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

interface PricingBadgeChipProps {
  badge?: string | null;
}

function PricingBadgeChip({ badge }: PricingBadgeChipProps) {
  if (!badge) return null;

  const label = badge.replace('_', ' ');
  const colorMap: Record<string, { bg: string; text: string }> = {
    NEW: { bg: '#ECFDF5', text: '#059669' },
    RECOMMENDED: { bg: '#FFF7ED', text: '#D97706' },
    POPULAR: { bg: '#EEF2FF', text: '#6366F1' },
    BEST_VALUE: { bg: '#FFF1F2', text: '#E11D48' },
  };
  const c = colorMap[badge] ?? { bg: '#F3F4F6', text: '#6B7280' };

  return (
    <View style={[styles.badgeChip, { backgroundColor: c.bg }]}>
      <Text style={[styles.badgeText, { color: c.text }]}>{label}</Text>
    </View>
  );
}

export function BookingBottomSheet({
  listingId,
  basePrice,
  pricings = [],
  maxGuests = 10,
  bottomSheetRef,
}: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { mutate, isPending } = useCreateBooking();

  const snapPoints = useMemo(() => ['70%', '95%'], []);

  // ─── Form state ──────────────────────────────────────────────────────────
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState(1);
  const [selectedPricingId, setSelectedPricingId] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // ─── Computed values ─────────────────────────────────────────────────────
  const hasTiers = pricings.length > 0;

  const selectedTier = useMemo(
    () => (hasTiers && selectedPricingId ? pricings.find((p) => p.id === selectedPricingId) : null),
    [hasTiers, selectedPricingId, pricings]
  );

  const nightlyRate = selectedTier?.price ?? basePrice;

  const breakdown = useMemo(() => {
    const nights = diffDays(checkIn, checkOut);
    if (nights <= 0) return null;
    const roomTotal = nightlyRate * nights;
    const cleaningFee = nights > CLEANING_FEE_THRESHOLD ? Math.round(nightlyRate * 0.12) : 0;
    const serviceFee = Math.round(roomTotal * SERVICE_FEE_PCT);
    const total = roomTotal + cleaningFee + serviceFee;
    return { nights, nightlyRate, roomTotal, cleaningFee, serviceFee, total };
  }, [checkIn, checkOut, nightlyRate]);

  // ─── Backdrop ────────────────────────────────────────────────────────────
  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.6}
      />
    ),
    []
  );

  // ─── Validation + Submit ─────────────────────────────────────────────────
  const validate = () => {
    const errs: Record<string, string> = {};
    if (!checkIn) errs.checkIn = 'Check-in date required';
    if (!checkOut) errs.checkOut = 'Check-out date required';
    if (checkIn && checkOut && checkIn >= checkOut) {
      errs.checkOut = 'Check-out must be after check-in';
    }
    if (guests < 1 || guests > maxGuests) {
      errs.guests = `Guests must be between 1 and ${maxGuests}`;
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    mutate(
      {
        listingId,
        checkIn: new Date(checkIn).toISOString(),
        checkOut: new Date(checkOut).toISOString(),
        guests,
        pricingId: selectedPricingId || undefined,
      },
      {
        onSuccess: () => {
          bottomSheetRef.current?.close();
          Alert.alert(
            'Booking Requested! 🎉',
            "Your request has been sent. You'll receive an email once the host approves.",
            [
              {
                text: 'View My Trips',
                onPress: () => router.push('/(guest)/trips' as any),
              },
              { text: 'Stay here', style: 'cancel' },
            ]
          );
          // Reset form
          setCheckIn('');
          setCheckOut('');
          setGuests(1);
          setSelectedPricingId('');
          setErrors({});
        },
        onError: (err) => {
          Alert.alert('Booking Failed', err.message || 'Something went wrong. Please try again.');
        },
      }
    );
  };

  // ─── Stepper for guests ───────────────────────────────────────────────────
  const GuestStepper = () => (
    <View style={styles.stepperRow}>
      <TouchableOpacity
        onPress={() => setGuests((g) => Math.max(1, g - 1))}
        style={[styles.stepperBtn, guests <= 1 && styles.stepperBtnDisabled]}
        disabled={guests <= 1}
        activeOpacity={0.7}
      >
        <Ionicons name="remove" size={18} color={guests <= 1 ? Colors.textMuted : Colors.textPrimary} />
      </TouchableOpacity>
      <Text style={styles.stepperValue}>{guests}</Text>
      <TouchableOpacity
        onPress={() => setGuests((g) => Math.min(maxGuests, g + 1))}
        style={[styles.stepperBtn, guests >= maxGuests && styles.stepperBtnDisabled]}
        disabled={guests >= maxGuests}
        activeOpacity={0.7}
      >
        <Ionicons name="add" size={18} color={guests >= maxGuests ? Colors.textMuted : Colors.textPrimary} />
      </TouchableOpacity>
    </View>
  );

  return (
    <BottomSheetModal
      ref={bottomSheetRef}
      index={0}
      snapPoints={snapPoints}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      handleIndicatorStyle={styles.handle}
      backgroundStyle={styles.sheetBg}
    >
      <BottomSheetScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Sheet header */}
        <View style={styles.sheetHeader}>
          <View>
            <Text style={styles.sheetLabel}>Reserve your stay</Text>
            <View style={styles.priceRow}>
              <Text style={styles.priceAmount}>${basePrice}</Text>
              <Text style={styles.priceUnit}> / night</Text>
            </View>
          </View>
          <View style={styles.availablePill}>
            <View style={styles.greenDot} />
            <Text style={styles.availableText}>Available</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Pricing Tiers */}
        {hasTiers && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Room / Package</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tiersScroll}>
              {/* Standard */}
              <TouchableOpacity
                style={[
                  styles.tierCard,
                  !selectedPricingId && styles.tierCardSelected,
                ]}
                onPress={() => setSelectedPricingId('')}
                activeOpacity={0.8}
              >
                <Text style={[styles.tierName, !selectedPricingId && styles.tierNameSelected]}>
                  Standard
                </Text>
                <Text style={[styles.tierPrice, !selectedPricingId && styles.tierPriceSelected]}>
                  ${basePrice}/night
                </Text>
              </TouchableOpacity>

              {pricings.map((tier) => (
                <TouchableOpacity
                  key={tier.id}
                  style={[
                    styles.tierCard,
                    selectedPricingId === tier.id && styles.tierCardSelected,
                  ]}
                  onPress={() => setSelectedPricingId(tier.id)}
                  activeOpacity={0.8}
                >
                  <View style={styles.tierTopRow}>
                    <Text style={[styles.tierName, selectedPricingId === tier.id && styles.tierNameSelected]}>
                      {tier.name}
                    </Text>
                    <PricingBadgeChip badge={tier.badge} />
                  </View>
                  <Text style={[styles.tierPrice, selectedPricingId === tier.id && styles.tierPriceSelected]}>
                    ${tier.price}/night
                  </Text>
                  {tier.description && (
                    <Text style={styles.tierDesc} numberOfLines={2}>{tier.description}</Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Date Range */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Dates</Text>
          <View style={styles.dateRow}>
            {/* Check-in */}
            <View style={[styles.dateBox, errors.checkIn ? styles.inputError : null]}>
              <View style={styles.dateBoxInner}>
                <Ionicons name="calendar-outline" size={16} color={Colors.textSecondary} />
                <Text style={styles.dateLabel}>Check-in</Text>
              </View>
              <TextInput
                value={checkIn}
                onChangeText={(v) => {
                  setCheckIn(v);
                  setErrors((e) => ({ ...e, checkIn: '' }));
                }}
                placeholder={todayISO()}
                placeholderTextColor={Colors.textMuted}
                style={styles.dateInput}
              />
            </View>

            <View style={styles.dateArrow}>
              <Ionicons name="arrow-forward" size={16} color={Colors.textMuted} />
            </View>

            {/* Check-out */}
            <View style={[styles.dateBox, errors.checkOut ? styles.inputError : null]}>
              <View style={styles.dateBoxInner}>
                <Ionicons name="calendar-outline" size={16} color={Colors.textSecondary} />
                <Text style={styles.dateLabel}>Check-out</Text>
              </View>
              <TextInput
                value={checkOut}
                onChangeText={(v) => {
                  setCheckOut(v);
                  setErrors((e) => ({ ...e, checkOut: '' }));
                }}
                placeholder={tomorrowISO()}
                placeholderTextColor={Colors.textMuted}
                style={styles.dateInput}
              />
            </View>
          </View>
          {(errors.checkIn || errors.checkOut) && (
            <Text style={styles.errorText}>{errors.checkIn || errors.checkOut}</Text>
          )}
          <Text style={styles.dateHint}>Format: YYYY-MM-DD</Text>
        </View>

        {/* Guests */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Guests</Text>
          <View style={styles.guestsRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.guestsTitle}>
                {guests} Guest{guests !== 1 ? 's' : ''}
              </Text>
              <Text style={styles.guestsCapacity}>Max {maxGuests} guests</Text>
            </View>
            <GuestStepper />
          </View>
          {errors.guests && <Text style={styles.errorText}>{errors.guests}</Text>}
        </View>

        {/* Price Breakdown */}
        {breakdown && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Price Breakdown</Text>
            <View style={styles.breakdownCard}>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>
                  ${breakdown.nightlyRate.toFixed(0)} × {breakdown.nights} night{breakdown.nights !== 1 ? 's' : ''}
                </Text>
                <Text style={styles.breakdownValue}>${breakdown.roomTotal.toFixed(2)}</Text>
              </View>

              {breakdown.cleaningFee > 0 && (
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Cleaning fee</Text>
                  <Text style={styles.breakdownValue}>${breakdown.cleaningFee.toFixed(2)}</Text>
                </View>
              )}

              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Service fee (14%)</Text>
                <Text style={styles.breakdownValue}>${breakdown.serviceFee.toFixed(2)}</Text>
              </View>

              <View style={styles.totalDivider} />

              <View style={styles.breakdownRow}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>${breakdown.total.toFixed(2)}</Text>
              </View>
            </View>
          </View>
        )}

        {/* CTA */}
        <View style={styles.ctaSection}>
          <TouchableOpacity
            style={[styles.reserveBtn, isPending && styles.reserveBtnDisabled]}
            onPress={handleSubmit}
            disabled={isPending}
            activeOpacity={0.85}
          >
            {isPending ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                <MaterialIcons name="event-available" size={20} color="white" />
                <Text style={styles.reserveBtnText}>Request to Book</Text>
              </>
            )}
          </TouchableOpacity>
          <Text style={styles.chargeNote}>
            You won't be charged yet — booking requires host approval.
          </Text>
        </View>
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: Spacing.md,
  },
  handle: {
    backgroundColor: '#D1D5DB',
    width: 36,
  },
  sheetBg: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sheetLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    fontFamily: FontFamily.medium,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  priceAmount: {
    fontSize: FontSize['2xl'],
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
  },
  priceUnit: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontFamily: FontFamily.sans,
  },
  availablePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDF4',
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  greenDot: {
    width: 7,
    height: 7,
    borderRadius: 99,
    backgroundColor: '#22C55E',
  },
  availableText: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.medium,
    color: '#16A34A',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginBottom: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.bold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  tiersScroll: {
    marginHorizontal: -Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  tierCard: {
    minWidth: 140,
    maxWidth: 180,
    padding: 12,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    marginRight: 10,
    ...Shadow.sm,
  },
  tierCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: '#FFF1F2',
  },
  tierTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  tierName: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.medium,
    color: Colors.textPrimary,
  },
  tierNameSelected: {
    color: Colors.primary,
    fontFamily: FontFamily.bold,
  },
  tierPrice: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    fontFamily: FontFamily.sans,
    marginTop: 2,
  },
  tierPriceSelected: {
    color: Colors.primaryDark,
  },
  tierDesc: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 6,
    lineHeight: 15,
  },
  badgeChip: {
    borderRadius: Radius.full,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 9,
    fontFamily: FontFamily.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateBox: {
    flex: 1,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    padding: 12,
  },
  inputError: {
    borderColor: Colors.error,
  },
  dateBoxInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  dateLabel: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dateInput: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.sans,
    color: Colors.textPrimary,
    padding: 0,
  },
  dateArrow: {
    padding: 4,
    marginTop: 8,
  },
  dateHint: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 6,
    fontFamily: FontFamily.sans,
  },
  errorText: {
    fontSize: 12,
    color: Colors.error,
    marginTop: 6,
    fontFamily: FontFamily.sans,
  },
  guestsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: 14,
  },
  guestsTitle: {
    fontSize: FontSize.base,
    fontFamily: FontFamily.medium,
    color: Colors.textPrimary,
  },
  guestsCapacity: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontFamily: FontFamily.sans,
    marginTop: 2,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  stepperBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  stepperBtnDisabled: {
    borderColor: Colors.divider,
    backgroundColor: Colors.divider,
  },
  stepperValue: {
    fontSize: FontSize.lg,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    minWidth: 24,
    textAlign: 'center',
  },
  breakdownCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breakdownLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontFamily: FontFamily.sans,
  },
  breakdownValue: {
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    fontFamily: FontFamily.medium,
  },
  totalDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
  },
  totalLabel: {
    fontSize: FontSize.base,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
  },
  totalValue: {
    fontSize: FontSize.lg,
    fontFamily: FontFamily.bold,
    color: Colors.primary,
  },
  ctaSection: {
    gap: 12,
  },
  reserveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    height: 56,
    ...Shadow.md,
  },
  reserveBtnDisabled: {
    opacity: 0.6,
  },
  reserveBtnText: {
    fontSize: FontSize.base,
    fontFamily: FontFamily.bold,
    color: 'white',
    letterSpacing: 0.3,
  },
  chargeNote: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textMuted,
    fontFamily: FontFamily.sans,
    lineHeight: 17,
  },
});
