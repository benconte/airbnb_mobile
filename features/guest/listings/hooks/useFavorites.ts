import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/store/authStore';
import api from '@/lib/api';
import { Alert } from 'react-native';

export function useFavorites() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: saved = [] } = useQuery({
    queryKey: ['wishlists', user?.id],
    queryFn: async () => {
      if (!user) return [];
      // The API returns { data: Listing[] } where each listing has an id
      const res = await api.get<{ data: { id: string }[] }>(`/users/${user.id}/wishlists`);
      return (res.data?.data?.map((l) => l.id)) || [];
    },
    enabled: !!user,
  });

  const { mutate } = useMutation({
    mutationFn: async ({ id }: { id: string; title: string }) => {
      await api.post(`/users/${user?.id}/wishlists/${id}`, {});
      return { id };
    },
    onMutate: async ({ id, title }) => {
      // Cancel both caches so they don't overwrite our optimistic update
      await queryClient.cancelQueries({ queryKey: ['wishlists', user?.id] });
      await queryClient.cancelQueries({ queryKey: ['wishlists-full', user?.id] });

      const previousIds = queryClient.getQueryData(['wishlists', user?.id]) as string[];
      const previousFull = queryClient.getQueryData(['wishlists-full', user?.id]) as any[];

      const exists = previousIds?.includes(id);

      // Optimistically update the IDs list
      queryClient.setQueryData(['wishlists', user?.id], (old: string[] = []) =>
        exists ? old.filter((x) => x !== id) : [...old, id],
      );

      // Optimistically remove from the full listings list (used by Wishlists screen)
      if (exists && previousFull) {
        queryClient.setQueryData(
          ['wishlists-full', user?.id],
          previousFull.filter((l: any) => l.id !== id),
        );
      }

      return { previousIds, previousFull, exists, title };
    },
    onError: (err: any, _, context) => {
      // Roll back both caches on error
      if (context?.previousIds) {
        queryClient.setQueryData(['wishlists', user?.id], context.previousIds);
      }
      if (context?.previousFull) {
        queryClient.setQueryData(['wishlists-full', user?.id], context.previousFull);
      }
      Alert.alert('Error', err.message || 'Failed to update wishlist');
    },
    onSettled: () => {
      // Sync both caches with the server after mutation settles
      queryClient.invalidateQueries({ queryKey: ['wishlists', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['wishlists-full', user?.id] });
    },
  });

  return {
    toggle: (id: string, title: string) => {
      if (!user) {
        Alert.alert('Login Required', 'Please login to save to wishlist');
        return;
      }
      mutate({ id, title });
    },
    count: saved.length,
    isSaved: (id: string) => saved.includes(id),
  };
}
