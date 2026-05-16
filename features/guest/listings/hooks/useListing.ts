import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import type { Listing } from '../types';

export function useListing(id: string) {
  return useQuery<Listing>({
    queryKey: ['listing', id],
    queryFn: async () => {
      const res = await api.get<Listing>(`/listings/${id}`);
      return res.data;
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
}
