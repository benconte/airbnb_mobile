import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import { detailsSchema, BADGE_OPTIONS, type DetailsForm, type PricingTierDraft } from './types';

// ── Pricing tier row ──────────────────────────────────────────────────────────

function TierCard({
  tier,
  index,
  onChange,
  onRemove,
}: {
  tier: PricingTierDraft;
  index: number;
  onChange: (t: PricingTierDraft) => void;
  onRemove: () => void;
}) {
  const set = (k: keyof PricingTierDraft, v: string) => onChange({ ...tier, [k]: v });
  return (
    <View style={styles.tierCard}>
      <View style={styles.tierHeader}>
        <Text style={styles.tierLabel}>Room / Tier {index + 1}</Text>
        <TouchableOpacity onPress={onRemove}>
          <Ionicons name="close-circle-outline" size={20} color={Colors.error} />
        </TouchableOpacity>
      </View>

      <View style={styles.row2}>
        <View style={{ flex: 1 }}>
          <Text style={styles.fLabel}>Name *</Text>
          <TextInput
            style={styles.tierInput}
            placeholder="e.g. Ocean Suite"
            placeholderTextColor={Colors.textMuted}
            value={tier.name}
            onChangeText={(v) => set('name', v)}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.fLabel}>Price / night *</Text>
          <TextInput
            style={styles.tierInput}
            placeholder="150"
            placeholderTextColor={Colors.textMuted}
            keyboardType="decimal-pad"
            value={tier.price}
            onChangeText={(v) => set('price', v)}
          />
        </View>
      </View>

      <Text style={styles.fLabel}>Description</Text>
      <TextInput
        style={styles.tierInput}
        placeholder="King bed, sea view..."
        placeholderTextColor={Colors.textMuted}
        value={tier.description}
        onChangeText={(v) => set('description', v)}
      />

      <Text style={styles.fLabel}>Tags (comma-separated)</Text>
      <TextInput
        style={styles.tierInput}
        placeholder="Sea View, King Bed"
        placeholderTextColor={Colors.textMuted}
        value={tier.tags}
        onChangeText={(v) => set('tags', v)}
      />

      <Text style={styles.fLabel}>Badge</Text>
      <View style={styles.badgeRow}>
        {BADGE_OPTIONS.map((b) => (
          <TouchableOpacity
            key={b.value}
            style={[styles.badgeChip, tier.badge === b.value && styles.badgeChipOn]}
            onPress={() => set('badge', b.value)}
          >
            <Text style={[styles.badgeChipText, tier.badge === b.value && { color: '#fff' }]}>
              {b.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// ── Main step ─────────────────────────────────────────────────────────────────

interface Props {
  defaultValues: DetailsForm;
  pricingTiers: PricingTierDraft[];
  onChange: (data: DetailsForm) => void;
  onTiersChange: (tiers: PricingTierDraft[]) => void;
  onFormReady: (validate: () => Promise<boolean>) => void;
}

export function Step4Details({
  defaultValues,
  pricingTiers,
  onChange,
  onTiersChange,
  onFormReady,
}: Props) {
  const { control, trigger, getValues, formState: { errors } } = useForm<DetailsForm>({
    resolver: zodResolver(detailsSchema),
    defaultValues,
    mode: 'onChange',
  });

  React.useEffect(() => {
    onFormReady(async () => {
      const ok = await trigger();
      if (ok) onChange(getValues());
      return ok;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addTier = () =>
    onTiersChange([
      ...pricingTiers,
      { draftId: `${Date.now()}`, name: '', description: '', tags: '', price: '', badge: '' },
    ]);

  const updateTier = (id: string, updated: PricingTierDraft) =>
    onTiersChange(pricingTiers.map((t) => (t.draftId === id ? updated : t)));

  const removeTier = (id: string) =>
    onTiersChange(pricingTiers.filter((t) => t.draftId !== id));

  return (
    <View style={styles.wrap}>
      {/* Title */}
      <View style={styles.field}>
        <Text style={styles.label}>Listing Title *</Text>
        <Controller
          control={control}
          name="title"
          render={({ field }) => (
            <TextInput
              style={[styles.textInput, errors.title && styles.inputError]}
              placeholder="e.g. Stunning Beachfront Villa with Ocean Views"
              placeholderTextColor={Colors.textMuted}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
        {errors.title && <Text style={styles.errorMsg}>{errors.title.message}</Text>}
      </View>

      {/* Description */}
      <View style={styles.field}>
        <Text style={styles.label}>Description *</Text>
        <Controller
          control={control}
          name="description"
          render={({ field }) => (
            <TextInput
              style={[styles.textarea, errors.description && styles.inputError]}
              placeholder="Describe your property…"
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={4}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
        {errors.description && <Text style={styles.errorMsg}>{errors.description.message}</Text>}
      </View>

      {/* Base price */}
      <View style={styles.field}>
        <Text style={styles.label}>Base Price / Night (USD) *</Text>
        <Controller
          control={control}
          name="pricePerNight"
          render={({ field }) => (
            <View style={[styles.inputRow, errors.pricePerNight && styles.inputError]}>
              <Ionicons name="cash-outline" size={18} color={Colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="120"
                placeholderTextColor={Colors.textMuted}
                keyboardType="decimal-pad"
                value={field.value ? String(field.value) : ''}
                onChangeText={(v) => field.onChange(parseFloat(v) || 0)}
                onBlur={field.onBlur}
              />
            </View>
          )}
        />
        {errors.pricePerNight && (
          <Text style={styles.errorMsg}>{errors.pricePerNight.message}</Text>
        )}
        <Text style={styles.hint}>Used when no room tiers are defined.</Text>
      </View>

      {/* Pricing tiers */}
      <View style={styles.field}>
        <View style={styles.tierHeaderRow}>
          <View>
            <Text style={styles.label}>Room / Pricing Tiers</Text>
            <Text style={styles.hint}>Optional — add room types with individual prices.</Text>
          </View>
          <TouchableOpacity style={styles.addTierBtn} onPress={addTier}>
            <Ionicons name="add" size={16} color={Colors.primary} />
            <Text style={styles.addTierText}>Add Tier</Text>
          </TouchableOpacity>
        </View>

        {pricingTiers.length === 0 ? (
          <View style={styles.emptyTier}>
            <Ionicons name="pricetag-outline" size={28} color={Colors.textMuted} />
            <Text style={styles.emptyTierText}>No tiers — base price only</Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {pricingTiers.map((tier, i) => (
              <TierCard
                key={tier.draftId}
                tier={tier}
                index={i}
                onChange={(u) => updateTier(tier.draftId, u)}
                onRemove={() => removeTier(tier.draftId)}
              />
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 18 },
  field: { gap: 6 },
  label: { fontSize: 13, fontFamily: FontFamily.bold, color: Colors.textPrimary },
  hint: { fontSize: 11, fontFamily: FontFamily.sans, color: Colors.textMuted },
  textInput: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: FontFamily.sans,
    color: Colors.textPrimary,
  },
  textarea: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: FontFamily.sans,
    color: Colors.textPrimary,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  inputError: { borderColor: Colors.error },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: FontFamily.sans,
    color: Colors.textPrimary,
    padding: 0,
  },
  errorMsg: { fontSize: 11, fontFamily: FontFamily.sans, color: Colors.error },

  // Tiers
  tierHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 5,
  },
  addTierBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    flexShrink: 0,
  },
  addTierText: { fontSize: 12, fontFamily: FontFamily.bold, color: Colors.primary },
  emptyTier: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    borderRadius: Radius.lg,
  },
  emptyTierText: { fontSize: 13, fontFamily: FontFamily.medium, color: Colors.textMuted },

  tierCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 14,
    gap: 10,
  },
  tierHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tierLabel: { fontSize: 11, fontFamily: FontFamily.bold, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  row2: { flexDirection: 'row', gap: 10 },
  fLabel: { fontSize: 12, fontFamily: FontFamily.medium, color: Colors.textSecondary, marginBottom: 4 },
  tierInput: {
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    fontFamily: FontFamily.sans,
    color: Colors.textPrimary,
  },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badgeChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  badgeChipOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  badgeChipText: { fontSize: 11, fontFamily: FontFamily.medium, color: Colors.textSecondary },
});
