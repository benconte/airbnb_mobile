import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import type { ListingPricing } from '../types';

export function useListingPricings(listingId: string) {
  return useQuery<ListingPricing[]>({
    queryKey: ['listing-pricings', listingId],
    queryFn: async () => {
      const res = await api.get<ListingPricing[]>(`/listings/${listingId}/pricings`);
      return res.data;
    },
    enabled: !!listingId,
    staleTime: 5 * 60 * 1000,
  });
}
