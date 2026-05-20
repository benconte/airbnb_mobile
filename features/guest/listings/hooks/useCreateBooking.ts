import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { CreateBookingPayload, Booking } from '../types';
import { requestNotificationPermission, registerPushToken } from '@/features/notifications';

export function useCreateBooking() {
  const queryClient = useQueryClient();

  return useMutation<Booking, Error, CreateBookingPayload>({
    mutationFn: async (payload) => {
      const res = await api.post<Booking>('/bookings', payload);
      return res.data;
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['trips'] });

      // Request notification permissions after a successful booking (value-moment)
      const granted = await requestNotificationPermission();
      if (granted) {
        await registerPushToken();
      }
    },
  });
}
