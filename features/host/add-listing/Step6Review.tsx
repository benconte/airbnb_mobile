import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import type { WizardState } from './types';

interface Props {
  wizard: WizardState;
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={2}>{value || '—'}</Text>
    </View>
  );
}

export function Step6Review({ wizard }: Props) {
  const validTiers = wizard.pricingTiers.filter((t) => t.name.trim() && t.price);

  return (
    <View style={styles.wrap}>
      {/* Ready banner */}
      <View style={styles.banner}>
        <Ionicons name="checkmark-circle-outline" size={22} color={Colors.success} />
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerTitle}>Almost ready to publish!</Text>
          <Text style={styles.bannerSub}>Review your listing details before submitting.</Text>
        </View>
      </View>

      {/* Summary grid */}
      <View style={styles.card}>
        <ReviewRow label="Type" value={wizard.type} />
        <ReviewRow label="Location" value={wizard.location} />
        <ReviewRow label="Max Guests" value={String(wizard.guests || '—')} />
        <ReviewRow label="Base Price" value={wizard.pricePerNight ? `$${wizard.pricePerNight}/night` : '—'} />
        <ReviewRow label="Title" value={wizard.title} />
        <ReviewRow label="Amenities" value={wizard.amenities.length ? `${wizard.amenities.length} selected` : 'None'} />
        <ReviewRow label="Pricing Tiers" value={validTiers.length ? `${validTiers.length} tier(s)` : 'Base price only'} />
        <ReviewRow label="Photos" value={`${wizard.photos.length} photo${wizard.photos.length !== 1 ? 's' : ''}`} />
      </View>

      {/* Pricing tiers summary */}
      {validTiers.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.subheading}>Pricing Tiers</Text>
          {validTiers.map((t, i) => (
            <View key={t.draftId} style={styles.tierRow}>
              <Text style={styles.tierName}>{i + 1}. {t.name}</Text>
              <Text style={styles.tierPrice}>${parseFloat(t.price || '0').toFixed(2)}/night</Text>
            </View>
          ))}
        </View>
      )}

      {/* Review notice */}
      <View style={styles.notice}>
        <Ionicons name="time-outline" size={20} color={Colors.warning} style={{ flexShrink: 0 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.noticeTitle}>Your listing will be reviewed before going live</Text>
          <Text style={styles.noticeSub}>
            Once submitted, our team reviews your listing details, photos, and pricing to ensure
            everything meets platform standards. You'll receive an email once approved.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    backgroundColor: '#ECFDF5',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#6ee7b7',
  },
  bannerTitle: { fontSize: 14, fontFamily: FontFamily.bold, color: '#065f46' },
  bannerSub: { fontSize: 12, fontFamily: FontFamily.sans, color: '#047857', marginTop: 2 },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 14,
    gap: 0,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
    gap: 10,
  },
  rowLabel: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    flexShrink: 0,
  },
  rowValue: {
    fontSize: 13,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    textAlign: 'right',
    flex: 1,
  },

  subheading: {
    fontSize: 12,
    fontFamily: FontFamily.bold,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  tierRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  tierName: { fontSize: 13, fontFamily: FontFamily.medium, color: Colors.textPrimary },
  tierPrice: { fontSize: 13, fontFamily: FontFamily.bold, color: Colors.primary },

  notice: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    backgroundColor: '#FFFBEB',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#fcd34d',
  },
  noticeTitle: { fontSize: 13, fontFamily: FontFamily.bold, color: '#92400e', marginBottom: 4 },
  noticeSub: {
    fontSize: 12,
    fontFamily: FontFamily.sans,
    color: '#78350f',
    lineHeight: 18,
  },
});
