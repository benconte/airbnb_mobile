import { router } from 'expo-router';
import { NotificationData } from '../types';
import { useAuthStore } from '@/features/auth/store/authStore';

/**
 * Handles a notification tap by navigating to the correct screen.
 *
 * Uses expo-router to push the appropriate screens.
 */
export async function handleNotificationTap(
  data: NotificationData | undefined | null
): Promise<void> {
  if (!data?.screen) {
    router.replace('/');
    return;
  }
  console.log("Notification Tapped", data);

  // Wait for navigator to be ready (cold-launch scenario)
  await new Promise((r) => setTimeout(r, 150));

  const role = useAuthStore.getState().user?.role;

  switch (data.screen) {
    case 'BookingDetail':
      router.push('/(guest)/trips' as never);
      break;

    case 'HostBookingDetail':
    case 'HostBookings':
      router.push('/(host)/bookings' as never);
      break;

    case 'ListingDetail':
    case 'ListingReviews':
      if (data.listingId) {
        router.push(`/listing/${data.listingId}` as never);
      } else {
        router.push('/');
      }
      break;

    case 'MessageThread':
      if (role === 'HOST') {
        router.push('/(host)/disputes' as never);
      } else {
        router.push('/(guest)/disputes' as never);
      }
      break;

    case 'Home':
    default:
      if (role === 'HOST') {
        router.replace('/(host)/' as never);
      } else {
        router.replace('/(guest)/' as never);
      }
      break;
  }
}
