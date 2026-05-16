import React from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { Colors } from '@/constants/theme';
import { useHomeListings } from '@/features/guest/home/hooks/useHomeListings';
import { SectionCarousel } from '@/features/guest/home/components/SectionCarousel';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function ExploreScreen() {
  const { sections, isLoading, error, refetch } = useHomeListings({ sections: 10, perSection: 10 });
  const [refreshing, setRefreshing] = React.useState(false);
  const router = useRouter();

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  if (isLoading && !refreshing) {
    return (
      <View className="flex-1 bg-background justify-center items-center">
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View className="flex-1 bg-background justify-center items-center px-6">
        <Ionicons name="alert-circle-outline" size={48} color={Colors.textSecondary} style={{ marginBottom: 16 }} />
        <Text className="text-xl font-semibold text-textPrimary mb-2 text-center">
          Couldn't load featured listings
        </Text>
        <Text className="text-sm text-textSecondary text-center">
          {error instanceof Error ? error.message : 'Something went wrong. Please try again.'}
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />
        }
      >
        {/* Search prompt bar — tapping navigates to the full search screen */}
        <TouchableOpacity
          style={styles.searchPrompt}
          onPress={() => router.push('/(guest)/search')}
          activeOpacity={0.8}
        >
          <View style={styles.searchPromptInner}>
            <View style={styles.searchIconWrap}>
              <Ionicons name="search" size={18} color={Colors.primary} />
            </View>
            <View style={styles.searchTextWrap}>
              <Text style={styles.searchPromptTitle}>Search listings</Text>
              <Text style={styles.searchPromptSub}>Location · Type · Price</Text>
            </View>
            <View style={styles.filterIconWrap}>
              <Ionicons name="options-outline" size={18} color={Colors.textSecondary} />
            </View>
          </View>
        </TouchableOpacity>

        {/* Featured sections */}
        {!sections || sections.length === 0 ? (
          <View className="flex-1 items-center justify-center px-6 py-16">
            <Ionicons name="home-outline" size={48} color={Colors.textSecondary} style={{ marginBottom: 16 }} />
            <Text className="text-xl font-semibold text-textPrimary mb-2 text-center">
              No listings yet
            </Text>
            <Text className="text-sm text-textSecondary text-center">
              Check back soon — new places are being added!
            </Text>
          </View>
        ) : (
          sections.map((section, i) => (
            <SectionCarousel
              key={i}
              title={section.title}
              subtitle={section.subtitle}
              listings={section.listings}
              hasSeeAll={i === 0}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  searchPrompt: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    borderRadius: 18,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#EEE8E6',
  },
  searchPromptInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  searchIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFF1F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchTextWrap: {
    flex: 1,
  },
  searchPromptTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 1,
  },
  searchPromptSub: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  filterIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
