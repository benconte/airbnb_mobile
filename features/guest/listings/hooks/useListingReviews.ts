import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import type { ReviewsResponse } from '../types';

export function useListingReviews(listingId: string, page = 1, limit = 6) {
  return useQuery<ReviewsResponse>({
    queryKey: ['reviews', listingId, page],
    queryFn: async () => {
      const res = await api.get<ReviewsResponse>(
        `/listings/${listingId}/reviews?page=${page}&limit=${limit}`
      );
      return res.data;
    },
    enabled: !!listingId,
    placeholderData: (prev) => prev,
    staleTime: 2 * 60 * 1000,
  });
}
