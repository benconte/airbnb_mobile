import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Dimensions,
  Modal,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing } from '@/constants/theme';
import Animated, {
  FadeInDown,
  FadeOutDown,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export type SortBy = 'latest' | 'price-low' | 'price-high' | 'rating';

const CATEGORIES = [
  { key: 'APARTMENT', label: 'Apartment', icon: 'business-outline' as const },
  { key: 'HOUSE', label: 'House', icon: 'home-outline' as const },
  { key: 'VILLA', label: 'Villa', icon: 'flower-outline' as const },
  { key: 'CABIN', label: 'Cabin', icon: 'leaf-outline' as const },
];

const SORT_OPTIONS: { key: SortBy; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'latest', label: 'Latest first', icon: 'time-outline' },
  { key: 'price-low', label: 'Price: Low to high', icon: 'trending-down-outline' },
  { key: 'price-high', label: 'Price: High to low', icon: 'trending-up-outline' },
  { key: 'rating', label: 'Highest rated', icon: 'star-outline' },
];

export interface FilterState {
  category: string;
  minPrice: number;
  maxPrice: number;
  sortBy: SortBy;
}

interface FilterBottomSheetProps {
  visible: boolean;
  filters: FilterState;
  onApply: (filters: FilterState) => void;
  onClose: () => void;
}

export function FilterBottomSheet({
  visible,
  filters,
  onApply,
  onClose,
}: FilterBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const [local, setLocal] = useState<FilterState>(filters);

  // Sync with external filters when sheet opens
  React.useEffect(() => {
    if (visible) setLocal(filters);
  }, [visible, filters]);

  const setCategory = useCallback((key: string) => {
    setLocal((prev) => ({ ...prev, category: prev.category === key ? '' : key }));
  }, []);

  const setSortBy = useCallback((key: SortBy) => {
    setLocal((prev) => ({ ...prev, sortBy: key }));
  }, []);

  const setMinPrice = useCallback((val: number) => {
    setLocal((prev) => ({ ...prev, minPrice: val }));
  }, []);

  const setMaxPrice = useCallback((val: number) => {
    setLocal((prev) => ({ ...prev, maxPrice: val }));
  }, []);

  const handleApply = () => {
    onApply(local);
    onClose();
  };

  const handleClear = () => {
    const cleared: FilterState = { category: '', minPrice: 0, maxPrice: 5000, sortBy: 'latest' };
    setLocal(cleared);
    onApply(cleared);
    onClose();
  };

  const PRICE_STEPS = [0, 50, 100, 200, 300, 500, 1000, 2000, 5000];

  const activeFiltersCount =
    (local.category ? 1 : 0) +
    (local.minPrice > 0 ? 1 : 0) +
    (local.maxPrice < 5000 ? 1 : 0) +
    (local.sortBy !== 'latest' ? 1 : 0);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {/* Backdrop */}
      <Pressable style={styles.backdrop} onPress={onClose} />

      {/* Sheet */}
      <View
        // <animated.View
        // entering={SlideInDown.springify().damping(22).stiffness(200)}
        // exiting={SlideOutDown.duration(220)}
        style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}
      >
        {/* Handle */}
        <View style={styles.handle} />

        {/* Header */}
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>Filters</Text>
          {activeFiltersCount > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{activeFiltersCount}</Text>
            </View>
          )}
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={8}>
            <Ionicons name="close" size={20} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* ── Category ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Property type</Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((cat) => {
                const selected = local.category === cat.key;
                return (
                  <TouchableOpacity
                    key={cat.key}
                    style={[styles.categoryChip, selected && styles.categoryChipActive]}
                    onPress={() => setCategory(cat.key)}
                    activeOpacity={0.75}
                  >
                    <Ionicons
                      name={cat.icon}
                      size={20}
                      color={selected ? Colors.primary : Colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.categoryChipLabel,
                        selected && styles.categoryChipLabelActive,
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.divider} />

          {/* ── Price Range ── */}
          <View style={styles.section}>
            <View style={styles.priceHeader}>
              <Text style={styles.sectionLabel}>Price range</Text>
              <Text style={styles.priceRange}>
                ${local.minPrice} – ${local.maxPrice === 5000 ? '5000+' : local.maxPrice}
              </Text>
            </View>

            <Text style={styles.subLabel}>Minimum price per night</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.priceScroll}>
              {PRICE_STEPS.filter((p) => p <= local.maxPrice).map((step) => (
                <TouchableOpacity
                  key={`min-${step}`}
                  style={[styles.priceChip, local.minPrice === step && styles.priceChipActive]}
                  onPress={() => setMinPrice(step)}
                >
                  <Text
                    style={[
                      styles.priceChipText,
                      local.minPrice === step && styles.priceChipTextActive,
                    ]}
                  >
                    ${step}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={[styles.subLabel, { marginTop: 12 }]}>Maximum price per night</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.priceScroll}>
              {PRICE_STEPS.filter((p) => p >= local.minPrice).map((step) => (
                <TouchableOpacity
                  key={`max-${step}`}
                  style={[styles.priceChip, local.maxPrice === step && styles.priceChipActive]}
                  onPress={() => setMaxPrice(step)}
                >
                  <Text
                    style={[
                      styles.priceChipText,
                      local.maxPrice === step && styles.priceChipTextActive,
                    ]}
                  >
                    {step === 5000 ? '$5000+' : `$${step}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.divider} />

          {/* ── Sort ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Sort by</Text>
            {SORT_OPTIONS.map((opt) => {
              const selected = local.sortBy === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.sortRow, selected && styles.sortRowActive]}
                  onPress={() => setSortBy(opt.key)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.sortIcon, selected && styles.sortIconActive]}>
                    <Ionicons
                      name={opt.icon}
                      size={16}
                      color={selected ? '#fff' : Colors.textSecondary}
                    />
                  </View>
                  <Text style={[styles.sortLabel, selected && styles.sortLabelActive]}>
                    {opt.label}
                  </Text>
                  {selected && (
                    <Ionicons name="checkmark" size={18} color={Colors.primary} style={{ marginLeft: 'auto' }} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {/* Footer Actions */}
        <View style={styles.footer}>
          <TouchableOpacity style={styles.clearBtn} onPress={handleClear}>
            <Text style={styles.clearBtnText}>Clear all</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.applyBtn} onPress={handleApply}>
            <Text style={styles.applyBtnText}>Show results</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: SCREEN_HEIGHT * 0.88,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 16,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    flex: 1,
  },
  countBadge: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginRight: 10,
  },
  countBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 16,
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 14,
  },
  subLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 10,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginHorizontal: 20,
  },
  // Categories
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9F9F9',
  },
  categoryChipActive: {
    borderColor: Colors.primary,
    backgroundColor: '#FFF1F3',
  },
  categoryChipLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  categoryChipLabelActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  // Price
  priceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  priceRange: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
    backgroundColor: '#FFF1F3',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  priceScroll: {
    marginHorizontal: -4,
  },
  priceChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9F9F9',
    marginHorizontal: 4,
  },
  priceChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  priceChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  priceChipTextActive: {
    color: '#fff',
  },
  // Sort
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: '#F9F9F9',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  sortRowActive: {
    borderColor: Colors.primary,
    backgroundColor: '#FFF1F3',
  },
  sortIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#E9EEF4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortIconActive: {
    backgroundColor: Colors.primary,
  },
  sortLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  sortLabelActive: {
    fontWeight: '600',
  },
  // Footer
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  clearBtn: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  applyBtn: {
    flex: 2,
    height: 50,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  applyBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
});
