import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import { LISTING_TYPES, type ListingTypeValue } from './types';

interface Props {
  value: ListingTypeValue | '';
  onChange: (v: ListingTypeValue) => void;
}

export function Step1Type({ value, onChange }: Props) {
  return (
    <View style={styles.grid}>
      {LISTING_TYPES.map((t) => {
        const selected = value === t.value;
        return (
          <TouchableOpacity
            key={t.value}
            style={[styles.card, selected && styles.cardSelected]}
            onPress={() => onChange(t.value)}
            activeOpacity={0.75}
          >
            <Text style={styles.emoji}>{t.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, selected && styles.labelSelected]}>{t.label}</Text>
              <Text style={styles.desc}>{t.desc}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: Radius.lg,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  cardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '08',
  },
  emoji: { fontSize: 30 },
  label: {
    fontSize: 15,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
  },
  labelSelected: { color: Colors.primary },
  desc: {
    fontSize: 12,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
    marginTop: 2,
  },
});
