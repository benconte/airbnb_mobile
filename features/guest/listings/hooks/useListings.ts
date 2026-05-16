import { useQuery, keepPreviousData } from '@tanstack/react-query';
import api from '@/lib/api';
import type { Listing, ListingsResponse } from '../types';

export type SortBy = 'latest' | 'price-low' | 'price-high' | 'rating';

export interface ListingsFilter {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: SortBy;
  page?: number;
  limit?: number;
}

export function useListings(filters: ListingsFilter = {}) {
  const {
    search = '',
    category = '',
    minPrice,
    maxPrice,
    sortBy = 'latest',
    page = 1,
    limit = 20,
  } = filters;

  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('limit', String(limit));
  if (search.trim()) params.set('search', search.trim());
  if (category) params.set('type', category);
  if (minPrice !== undefined) params.set('minPrice', String(minPrice));
  if (maxPrice !== undefined) params.set('maxPrice', String(maxPrice));
  if (sortBy !== 'latest') params.set('sortBy', sortBy);

  return useQuery<ListingsResponse>({
    queryKey: ['listings', { search, category, minPrice, maxPrice, sortBy, page, limit }],
    queryFn: async () => {
      const res = await api.get<ListingsResponse>(`/listings?${params.toString()}`);
      return res.data;
    },
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000, // 1 min
  });
}
