import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/store/authStore';
import api from '@/lib/api';
import { Alert } from 'react-native';

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';

export interface TripBooking {
  id: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalPrice: number;
  status: BookingStatus;
  createdAt: string;
  pricingId?: string | null;
  listing: {
    id: string;
    title: string;
    location: string;
    pricePerNight: number;
    photos?: { url: string }[];
    type: string;
    host?: {
      name: string;
      avatar?: string | null;
    };
    isApproved: boolean;
  };
}

export interface TripsResponse {
  data: TripBooking[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Fetches guest bookings (trips) for the current user.
 * GET /api/v1/bookings?role=guest
 */
export function useTrips() {
  const { user } = useAuthStore();

  return useQuery<TripBooking[]>({
    queryKey: ['trips', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const res = await api.get<TripsResponse>(`/users/${user.id}/bookings`);
      return res.data?.data ?? [];
    },
    enabled: !!user,
    staleTime: 60 * 1000,
  });
}

/**
 * Cancel a booking (guest).
 * PATCH /api/v1/bookings/:id/status  { status: 'CANCELLED' }
 */
export function useCancelBooking() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  return useMutation<void, Error, string>({
    mutationFn: async (bookingId) => {
      await api.patch(`/bookings/${bookingId}/status`, { status: 'CANCELLED' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips', user?.id] });
    },
    onError: (err) => {
      Alert.alert('Error', err.message || 'Could not cancel booking');
    },
  });
}
