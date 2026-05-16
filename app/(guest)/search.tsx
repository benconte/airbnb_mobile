import React, {
  useState,
  useCallback,
  useRef,
  useDeferredValue,
} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  Pressable,
  Platform,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  interpolate,
  Extrapolation,
  useAnimatedScrollHandler,
} from 'react-native-reanimated';
import { Colors, Shadow } from '@/constants/theme';
import { useListings } from '@/features/guest/listings/hooks/useListings';
import { useFavorites } from '@/features/guest/listings/hooks/useFavorites';
import { SearchListingCard } from '@/features/guest/listings/components/SearchListingCard';
import {
  FilterBottomSheet,
  FilterState,
} from '@/features/guest/listings/components/FilterBottomSheet';
import type { Listing } from '@/features/guest/listings/types';
import { useQueryClient } from '@tanstack/react-query';

const CATEGORY_CHIPS = [
  { key: '', label: 'All', icon: 'grid-outline' as const },
  { key: 'APARTMENT', label: 'Apartments', icon: 'business-outline' as const },
  { key: 'HOUSE', label: 'Houses', icon: 'home-outline' as const },
  { key: 'VILLA', label: 'Villas', icon: 'flower-outline' as const },
  { key: 'CABIN', label: 'Cabins', icon: 'leaf-outline' as const },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const AnimatedFlatList = Animated.createAnimatedComponent(FlatList) as any;

export default function SearchScreen() {
  const [searchInput, setSearchInput] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    category: '',
    minPrice: 0,
    maxPrice: 5000,
    sortBy: 'latest',
  });
  const [page, setPage] = useState(1);
  const inputRef = useRef<TextInput>(null);
  const deferredSearch = useDeferredValue(searchInput);
  const queryClient = useQueryClient();

  // Animated header shadow on scroll
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  const headerShadowStyle = useAnimatedStyle(() => {
    const shadowOpacity = interpolate(scrollY.value, [0, 40], [0, 0.1], Extrapolation.CLAMP);
    const elevation = interpolate(scrollY.value, [0, 40], [0, 6], Extrapolation.CLAMP);
    return { shadowOpacity, elevation };
  });

  const queryKey = ['listings', { search: deferredSearch, category: filters.category, minPrice: filters.minPrice > 0 ? filters.minPrice : undefined, maxPrice: filters.maxPrice < 5000 ? filters.maxPrice : undefined, sortBy: filters.sortBy, page, limit: 15 }];

  const { data, isLoading, isFetching, isPlaceholderData, refetch } = useListings({
    search: deferredSearch,
    category: filters.category,
    minPrice: filters.minPrice > 0 ? filters.minPrice : undefined,
    maxPrice: filters.maxPrice < 5000 ? filters.maxPrice : undefined,
    sortBy: filters.sortBy,
    page,
    limit: 15,
  });

  const favorites = useFavorites();

  const listings = data?.data ?? [];
  const meta = data?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const total = meta?.total ?? 0;

  const activeFiltersCount =
    (filters.category ? 1 : 0) +
    (filters.minPrice > 0 ? 1 : 0) +
    (filters.maxPrice < 5000 ? 1 : 0) +
    (filters.sortBy !== 'latest' ? 1 : 0);

  // Pull-to-refresh
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setPage(1);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleApplyFilters = useCallback((newFilters: FilterState) => {
    setFilters(newFilters);
    setPage(1);
  }, []);

  const handleCategoryChip = useCallback((key: string) => {
    setFilters((prev) => ({ ...prev, category: key }));
    setPage(1);
  }, []);

  const handleSearch = useCallback((text: string) => {
    setSearchInput(text);
    setPage(1);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (!isFetching && !isPlaceholderData && page < totalPages) {
      setPage((p) => p + 1);
    }
  }, [isFetching, isPlaceholderData, page, totalPages]);

  const renderItem = useCallback(
    ({ item, index }: { item: Listing; index: number }) => (
      <SearchListingCard
        listing={item}
        saved={favorites.isSaved(item.id)}
        onToggleSave={() => favorites.toggle(item.id, item.title)}
        index={index}
      />
    ),
    [favorites],
  );

  const keyExtractor = useCallback((item: Listing) => item.id, []);

  const renderHeader = () => (
    <View style={styles.listHeader}>
      {/* Category chips */}
      <FlatList
        data={CATEGORY_CHIPS}
        keyExtractor={(item) => item.key}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsContent}
        renderItem={({ item }) => {
          const active = filters.category === item.key;
          return (
            <TouchableOpacity
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => handleCategoryChip(item.key)}
              activeOpacity={0.75}
            >
              <Ionicons
                name={item.icon}
                size={15}
                color={active ? '#fff' : Colors.textSecondary}
              />
              <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        }}
      />

      {/* Result count */}
      <View style={styles.resultRow}>
        {isLoading ? (
          <ActivityIndicator size="small" color={Colors.primary} />
        ) : (
          <Text style={styles.resultCount}>
            <Text style={styles.resultNumber}>{total.toLocaleString()}</Text>
            {' '}place{total !== 1 ? 's' : ''} found
          </Text>
        )}
        {totalPages > 1 && (
          <Text style={styles.pageIndicator}>
            Page {page} of {totalPages}
          </Text>
        )}
      </View>
    </View>
  );

  const renderEmpty = () => {
    if (isLoading) return null;
    return (
      <View style={styles.emptyState}>
        <View style={styles.emptyIcon}>
          <Ionicons name="search-outline" size={40} color={Colors.primary} />
        </View>
        <Text style={styles.emptyTitle}>No listings found</Text>
        <Text style={styles.emptySubtitle}>
          {deferredSearch
            ? `No results for "${deferredSearch}"`
            : 'Try adjusting your filters'}
        </Text>
        <TouchableOpacity
          style={styles.clearBtn}
          onPress={() => {
            setSearchInput('');
            setFilters({ category: '', minPrice: 0, maxPrice: 5000, sortBy: 'latest' });
            setPage(1);
          }}
        >
          <Text style={styles.clearBtnText}>Clear all filters</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderFooter = () => {
    if (!isFetching || isLoading) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={Colors.primary} />
      </View>
    );
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;
    return (
      <View style={styles.pagination}>
        <TouchableOpacity
          style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]}
          onPress={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page === 1}
        >
          <Ionicons name="chevron-back" size={18} color={page === 1 ? Colors.textMuted : Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.pageBtnLabel}>{page} / {totalPages}</Text>
        <TouchableOpacity
          style={[styles.pageBtn, page === totalPages && styles.pageBtnDisabled]}
          onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page === totalPages}
        >
          <Ionicons name="chevron-forward" size={18} color={page === totalPages ? Colors.textMuted : Colors.textPrimary} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      {/* ── Sticky Search Header — owns the top safe area since headerShown=false ── */}
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <Animated.View style={[styles.header, headerShadowStyle]}>
          <View style={styles.searchRow}>
            <Pressable style={styles.searchBox} onPress={() => inputRef.current?.focus()}>
              <Ionicons name="search" size={18} color={Colors.textSecondary} style={styles.searchIcon} />
              <TextInput
                ref={inputRef}
                style={styles.searchInput}
                placeholder="Search by title or location..."
                placeholderTextColor={Colors.textMuted}
                value={searchInput}
                onChangeText={handleSearch}
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
              />
              {searchInput.length > 0 && (
                <TouchableOpacity
                  onPress={() => { setSearchInput(''); setPage(1); }}
                  hitSlop={8}
                >
                  <View style={styles.clearX}>
                    <Ionicons name="close" size={12} color="#fff" />
                  </View>
                </TouchableOpacity>
              )}
              {isFetching && !isLoading && !refreshing && (
                <ActivityIndicator size="small" color={Colors.primary} style={{ marginLeft: 6 }} />
              )}
            </Pressable>

            {/* Filter button */}
            <TouchableOpacity
              style={[styles.filterBtn, activeFiltersCount > 0 && styles.filterBtnActive]}
              onPress={() => setFilterVisible(true)}
              activeOpacity={0.8}
            >
              <Ionicons
                name="options-outline"
                size={20}
                color={activeFiltersCount > 0 ? '#fff' : Colors.textPrimary}
              />
              {activeFiltersCount > 0 && (
                <View style={styles.filterBadge}>
                  <Text style={styles.filterBadgeText}>{activeFiltersCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </SafeAreaView>

      {/* ── Main List ── */}
      <AnimatedFlatList
        data={listings}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          <View>
            {renderFooter()}
            {renderPagination()}
            <View style={{ height: 100 }} />
          </View>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      />

      {/* ── Filter Sheet ── */}
      <FilterBottomSheet
        visible={filterVisible}
        filters={filters}
        onApply={handleApplyFilters}
        onClose={() => setFilterVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  // SafeAreaView only covers top inset — matches GuestHeader color so it's seamless
  safeArea: {
    backgroundColor: Colors.background,
    zIndex: 10,
  },
  header: {
    backgroundColor: Colors.background,
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 0,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.textPrimary,
    fontFamily: Platform.OS === 'ios' ? 'System' : undefined,
  },
  clearX: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  filterBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.background,
  },
  filterBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  // List
  listContent: {
    paddingTop: 4,
  },
  listHeader: {
    paddingTop: 12,
    paddingBottom: 4,
    backgroundColor: Colors.surface,
  },
  // Category chips
  chipsContent: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 24,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    ...Shadow.sm,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chipLabelActive: {
    color: '#fff',
  },
  // Result row
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: Colors.surface,
  },
  resultCount: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  resultNumber: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  pageIndicator: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  // Empty state
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFF1F3',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  clearBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: Colors.primary,
  },
  clearBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  // Footer
  footerLoader: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  // Pagination
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  pageBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    ...Shadow.sm,
  },
  pageBtnDisabled: {
    opacity: 0.45,
  },
  pageBtnLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
});
