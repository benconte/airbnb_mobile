import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/store/authStore';
import api from '@/lib/api';
import type { Listing } from '@/features/guest/listings/types';

/**
 * Fetches the full wishlist listings (not just IDs) for the current user.
 * GET /api/v1/users/:userId/wishlists  → { data: Listing[] }
 */
export function useWishlists() {
  const { user } = useAuthStore();

  return useQuery<Listing[]>({
    queryKey: ['wishlists-full', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const res = await api.get<{ data: Listing[] }>(`/users/${user.id}/wishlists`);
      return res.data?.data ?? [];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
  });
}
