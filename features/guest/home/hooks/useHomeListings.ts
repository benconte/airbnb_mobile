import { useQuery } from '@tanstack/react-query';
import { FeaturedResponse } from '../types';
import api from '@/lib/api';

interface UseHomeListingsOptions {
  sections?: number;
  perSection?: number;
}

export function useHomeListings({ sections = 10, perSection = 20 }: UseHomeListingsOptions = {}) {
  const params = new URLSearchParams({
    sections: String(sections),
    perSection: String(perSection),
  });

  const { data, isLoading, error, refetch } = useQuery<FeaturedResponse>({
    queryKey: ['home-listings', sections, perSection],
    queryFn: async () => {
      const res = await api.get<FeaturedResponse>(`/listings/featured?${params.toString()}`);
      return res.data;
    },
    staleTime: 2 * 60 * 1000,
  });

  return {
    sections: data?.sections ?? [],
    isLoading,
    error,
    refetch,
  };
}
