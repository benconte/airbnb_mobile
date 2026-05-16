import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontFamily, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { useListingReviews } from '../hooks/useListingReviews';
import type { Review } from '../types';

interface Props {
  listingId: string;
  rating: number;
  totalReviews: number;
}

function StarRow({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <View style={styles.starRow}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Ionicons
          key={s}
          name={s <= Math.round(rating) ? 'star' : 'star-outline'}
          size={size}
          color={s <= Math.round(rating) ? '#F59E0B' : '#D1D5DB'}
        />
      ))}
    </View>
  );
}

function RatingBar({ stars, count, pct }: { stars: number; count: number; pct: number }) {
  return (
    <View style={styles.barRow}>
      <Text style={styles.barStarNum}>{stars}</Text>
      <Ionicons name="star" size={11} color="#F59E0B" />
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${pct}%` }]} />
      </View>
      <Text style={styles.barCount}>{count}</Text>
    </View>
  );
}

function buildBreakdown(reviews: Review[]) {
  const counts = [0, 0, 0, 0, 0];
  reviews.forEach((r) => {
    if (r.rating >= 1 && r.rating <= 5) counts[r.rating - 1]++;
  });
  const max = Math.max(...counts, 1);
  return [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: counts[stars - 1],
    pct: (counts[stars - 1] / max) * 100,
  }));
}

function ReviewCard({ review }: { review: Review }) {
  const initials = review.user.name.charAt(0).toUpperCase();
  const date = new Date(review.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <View style={styles.reviewCard}>
      <View style={styles.reviewHeader}>
        {review.user.avatar ? (
          <Image
            source={{ uri: review.user.avatar }}
            style={styles.reviewAvatar}
            contentFit="cover"
          />
        ) : (
          <View style={styles.reviewInitials}>
            <Text style={styles.reviewInitialsText}>{initials}</Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <View style={styles.reviewMeta}>
            <Text style={styles.reviewName}>{review.user.name}</Text>
            <StarRow rating={review.rating} size={12} />
          </View>
          <Text style={styles.reviewDate}>{date}</Text>
        </View>
      </View>
      <Text style={styles.reviewComment}>{review.comment}</Text>
    </View>
  );
}

function ReviewSkeleton() {
  return (
    <View style={[styles.reviewCard, { opacity: 0.5 }]}>
      <View style={styles.reviewHeader}>
        <View style={[styles.reviewAvatar, { backgroundColor: Colors.divider }]} />
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ height: 12, width: 100, backgroundColor: Colors.divider, borderRadius: 6 }} />
          <View style={{ height: 10, width: 60, backgroundColor: Colors.divider, borderRadius: 6 }} />
        </View>
      </View>
      <View style={{ height: 12, width: '100%', backgroundColor: Colors.divider, borderRadius: 6, marginTop: 8 }} />
      <View style={{ height: 12, width: '80%', backgroundColor: Colors.divider, borderRadius: 6, marginTop: 6 }} />
    </View>
  );
}

export function ReviewsSection({ listingId, rating, totalReviews }: Props) {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useListingReviews(listingId, page);

  const reviews = data?.data ?? [];
  const meta = data?.meta;
  const breakdown = buildBreakdown(reviews);

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={styles.sectionTitle}>Reviews</Text>
        {totalReviews > 0 && (
          <View style={styles.ratingPill}>
            <Ionicons name="star" size={13} color={Colors.primary} />
            <Text style={styles.ratingPillText}>{rating?.toFixed(2)}</Text>
          </View>
        )}
      </View>

      {/* Rating summary card */}
      <View style={styles.summaryCard}>
        {/* Big score */}
        <View style={styles.scoreBlock}>
          <Text style={styles.scoreNumber}>{totalReviews > 0 ? rating?.toFixed(1) : '—'}</Text>
          <StarRow rating={rating} size={16} />
          <Text style={styles.totalReviewsText}>
            {totalReviews.toLocaleString()} review{totalReviews !== 1 ? 's' : ''}
          </Text>
        </View>

        <View style={styles.summaryDivider} />

        {/* Breakdown bars */}
        <View style={styles.barsBlock}>
          {breakdown.map((row) => (
            <RatingBar key={row.stars} {...row} />
          ))}
        </View>
      </View>

      {/* Review cards */}
      {isLoading ? (
        <View style={{ gap: 12 }}>
          {[...Array(3)].map((_, i) => (
            <ReviewSkeleton key={i} />
          ))}
        </View>
      ) : reviews.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="chatbubble-outline" size={32} color={Colors.textMuted} />
          <Text style={styles.emptyText}>No reviews yet.</Text>
          <Text style={styles.emptySubText}>Be the first to review this place!</Text>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {reviews.map((r) => (
            <ReviewCard key={r.id} review={r} />
          ))}
        </View>
      )}

      {/* Pagination */}
      {meta && meta.totalPages > 1 && (
        <View style={styles.pagination}>
          <TouchableOpacity
            style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
            onPress={() => setPage((p) => p - 1)}
            disabled={page <= 1}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={16} color={page <= 1 ? Colors.textMuted : Colors.textPrimary} />
            <Text style={[styles.pageBtnText, page <= 1 && styles.pageBtnTextDisabled]}>Prev</Text>
          </TouchableOpacity>

          <Text style={styles.pageIndicator}>
            {meta.page} / {meta.totalPages}
          </Text>

          <TouchableOpacity
            style={[styles.pageBtn, page >= meta.totalPages && styles.pageBtnDisabled]}
            onPress={() => setPage((p) => p + 1)}
            disabled={page >= meta.totalPages}
            activeOpacity={0.7}
          >
            <Text style={[styles.pageBtnText, page >= meta.totalPages && styles.pageBtnTextDisabled]}>
              Next
            </Text>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={page >= meta.totalPages ? Colors.textMuted : Colors.textPrimary}
            />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionTitle: {
    fontSize: FontSize.xl,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF1F2',
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  ratingPillText: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.bold,
    color: Colors.primary,
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 16,
    ...Shadow.sm,
  },
  scoreBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minWidth: 80,
  },
  scoreNumber: {
    fontSize: FontSize['3xl'],
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
  },
  totalReviewsText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: FontFamily.sans,
    textAlign: 'center',
  },
  summaryDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
  },
  barsBlock: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 6,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  barStarNum: {
    fontSize: 11,
    color: Colors.textSecondary,
    width: 10,
    textAlign: 'right',
  },
  barTrack: {
    flex: 1,
    height: 5,
    backgroundColor: Colors.border,
    borderRadius: 99,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 99,
  },
  barCount: {
    fontSize: 11,
    color: Colors.textMuted,
    width: 18,
  },
  starRow: {
    flexDirection: 'row',
    gap: 2,
  },
  reviewCard: {
    backgroundColor: Colors.background,
    borderRadius: Radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
    ...Shadow.sm,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  reviewAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reviewInitials: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF1F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewInitialsText: {
    fontSize: FontSize.base,
    fontFamily: FontFamily.bold,
    color: Colors.primary,
  },
  reviewMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reviewName: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    flex: 1,
  },
  reviewDate: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: FontFamily.sans,
    marginTop: 2,
  },
  reviewComment: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontFamily: FontFamily.sans,
    lineHeight: 20,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyText: {
    fontSize: FontSize.base,
    fontFamily: FontFamily.medium,
    color: Colors.textSecondary,
  },
  emptySubText: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    fontFamily: FontFamily.sans,
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 8,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  pageBtnDisabled: {
    opacity: 0.4,
  },
  pageBtnText: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.medium,
    color: Colors.textPrimary,
  },
  pageBtnTextDisabled: {
    color: Colors.textMuted,
  },
  pageIndicator: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontFamily: FontFamily.sans,
  },
});
