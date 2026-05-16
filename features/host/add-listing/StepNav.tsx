import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontFamily, Radius, Shadow } from '@/constants/theme';
import { STEP_META, TOTAL_STEPS } from './types';

interface Props {
  currentStep: number;
  canNext: boolean;
  isSubmitting?: boolean;
  onNext: () => void;
  onPrev: () => void;
}

export function StepNav({ currentStep, canNext, isSubmitting, onNext, onPrev }: Props) {
  const meta = STEP_META[currentStep - 1];
  const isLast = currentStep === TOTAL_STEPS;
  const progress = (currentStep / TOTAL_STEPS) * 100;

  return (
    <View style={styles.wrap}>
      {/* ── Step header ── */}
      <View style={styles.stepHeader}>
        <View style={styles.stepIconWrap}>
          <Text style={styles.stepEmoji}>{meta.emoji}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.stepTitle}>{meta.title}</Text>
          <Text style={styles.stepSub}>{meta.subtitle}</Text>
        </View>
        <Text style={styles.stepCount}>{currentStep}/{TOTAL_STEPS}</Text>
      </View>

      {/* ── Progress bar ── */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress}%` }]} />
      </View>

      {/* ── Step dots ── */}
      <View style={styles.dots}>
        {STEP_META.map((s) => (
          <View
            key={s.id}
            style={[
              styles.dot,
              currentStep === s.id && styles.dotActive,
              currentStep > s.id && styles.dotDone,
            ]}
          >
            {currentStep > s.id && (
              <Ionicons name="checkmark" size={10} color="#fff" />
            )}
          </View>
        ))}
      </View>

      {/* ── Nav buttons ── */}
      <View style={styles.navRow}>
        <TouchableOpacity
          style={[styles.prevBtn, currentStep === 1 && styles.btnDisabled]}
          disabled={currentStep === 1}
          onPress={onPrev}
          activeOpacity={0.75}
        >
          <Ionicons name="chevron-back" size={18} color={currentStep === 1 ? Colors.textMuted : Colors.textPrimary} />
          <Text style={[styles.prevText, currentStep === 1 && { color: Colors.textMuted }]}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.nextBtn, (!canNext || isSubmitting) && styles.btnDisabled]}
          disabled={!canNext || isSubmitting}
          onPress={onNext}
          activeOpacity={0.85}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Text style={styles.nextText}>{isLast ? 'Publish Listing' : 'Next'}</Text>
              <Ionicons
                name={isLast ? 'checkmark-circle-outline' : 'chevron-forward'}
                size={18}
                color="#fff"
              />
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 10,
  },

  // Step header
  stepHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepEmoji: { fontSize: 20 },
  stepTitle: { fontSize: 15, fontFamily: FontFamily.bold, color: Colors.textPrimary },
  stepSub: { fontSize: 12, fontFamily: FontFamily.sans, color: Colors.textMuted },
  stepCount: { fontSize: 13, fontFamily: FontFamily.bold, color: Colors.textMuted },

  // Progress bar
  progressTrack: {
    height: 4,
    backgroundColor: Colors.surface,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },

  // Dots
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotActive: { backgroundColor: Colors.primary, width: 20, borderRadius: 5 },
  dotDone: { backgroundColor: Colors.success },

  // Nav
  navRow: { flexDirection: 'row', gap: 10 },
  prevBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  prevText: { fontSize: 14, fontFamily: FontFamily.medium, color: Colors.textPrimary },
  nextBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    ...Shadow.md,
  },
  nextText: { fontSize: 15, fontFamily: FontFamily.bold, color: '#fff' },
  btnDisabled: { opacity: 0.45 },
});
