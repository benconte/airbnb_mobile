import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/store/authStore';
import api from '@/lib/api';
import { Alert } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Notifications from 'expo-notifications';
import {
  scheduleBookingReminders,
  cancelBookingReminders,
  reminderStorageKey,
} from '@/features/notifications';
import { AxiosError } from 'axios';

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
 * Syncs local reminders with the user's bookings.
 */
async function syncReminders(bookings: TripBooking[]) {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const activeBookingIds = new Set(
      bookings.filter((b) => b.status === 'CONFIRMED').map((b) => b.id)
    );

    // Cancel any scheduled notifications for bookings that are no longer active/confirmed
    for (const notif of scheduled) {
      const data = notif.content.data as any;
      if (data?.bookingId && !activeBookingIds.has(data.bookingId)) {
        await Notifications.cancelScheduledNotificationAsync(notif.identifier).catch(() => { });
      }
    }

    // Ensure all active confirmed bookings have reminders scheduled
    for (const booking of bookings) {
      const key = reminderStorageKey(booking.id);
      const storedStr = await SecureStore.getItemAsync(key);
      const storedIds = storedStr ? JSON.parse(storedStr) : null;

      if (booking.status === 'CONFIRMED') {
        if (!storedIds) {
          const ids = await scheduleBookingReminders({
            bookingId: booking.id,
            listingTitle: booking.listing.title,
            listingAddress: booking.listing.location,
            checkInDate: new Date(booking.checkIn),
            checkOutDate: new Date(booking.checkOut),
          });
          await SecureStore.setItemAsync(key, JSON.stringify(ids));
        }
      } else {
        if (storedIds) {
          await cancelBookingReminders(storedIds);
          await SecureStore.deleteItemAsync(key);
        }
      }
    }
  } catch (err) {
    console.warn('[syncReminders] Failed to sync reminders:', err);
  }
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
      const bookings = res.data?.data ?? [];

      syncReminders(bookings);

      return bookings;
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
      console.log('Booking cancelled');

      // Proactively cancel reminders
      try {
        const key = reminderStorageKey(bookingId);
        const storedStr = await SecureStore.getItemAsync(key);
        if (storedStr) {
          await cancelBookingReminders(JSON.parse(storedStr));
          await SecureStore.deleteItemAsync(key);
        }
      } catch (err) {
        console.log(err)
        if (err instanceof AxiosError) {
          if (err.response?.data) {
            console.warn('[useCancelBooking] Failed to cancel local reminder:', err.response.data);
          }
        } else {
          console.warn('[useCancelBooking] Failed to cancel local reminder:', err);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips', user?.id] });
    },
    onError: (err) => {
      if (err instanceof AxiosError) {
        console.log(err.response?.data)
        if (err.response?.data) {
          Alert.alert('Error', err.response.data.message || 'Could not cancel booking');
        } else {
          Alert.alert('Error', err.message || 'Could not cancel booking');
        }
      } else {
        Alert.alert('Error', err.message || 'Could not cancel booking');
      }
    },
  });
}
