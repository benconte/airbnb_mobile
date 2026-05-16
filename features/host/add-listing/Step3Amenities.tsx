import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import { AMENITY_OPTIONS } from './types';

interface Props {
  selected: string[];
  onChange: (amenities: string[]) => void;
}

export function Step3Amenities({ selected, onChange }: Props) {
  const toggle = (a: string) =>
    onChange(selected.includes(a) ? selected.filter((x) => x !== a) : [...selected, a]);

  return (
    <View style={styles.wrap}>
      <Text style={styles.hint}>Select all that apply. You can update these later.</Text>
      <View style={styles.chips}>
        {AMENITY_OPTIONS.map((a) => {
          const on = selected.includes(a);
          return (
            <TouchableOpacity
              key={a}
              style={[styles.chip, on && styles.chipOn]}
              onPress={() => toggle(a)}
              activeOpacity={0.75}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{a}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={styles.count}>{selected.length} selected</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  hint: {
    fontSize: 13,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  chipOn: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontFamily: FontFamily.medium,
    color: Colors.textPrimary,
  },
  chipTextOn: { color: '#fff' },
  count: {
    fontSize: 12,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
  },
});
