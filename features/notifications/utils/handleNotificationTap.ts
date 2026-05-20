import { navigate, navigationRef } from './navigationRef';
import { NotificationData } from '../types';

/**
 * Handles a notification tap by navigating to the correct screen.
 *
 * If the navigator is not yet ready (cold launch), polls until it is
 * (max 3 seconds) then navigates.
 */
export async function handleNotificationTap(
  data: NotificationData | undefined | null
): Promise<void> {
  if (!data?.screen) {
    navigate('Home');
    return;
  }

  // Wait for navigator to be ready (cold-launch scenario)
  let waited = 0;
  while (!navigationRef.isReady() && waited < 3000) {
    await new Promise((r) => setTimeout(r, 100));
    waited += 100;
  }

  switch (data.screen) {
    case 'BookingDetail':
      navigate('BookingDetail', { bookingId: data.bookingId });
      break;

    case 'HostBookingDetail':
      navigate('HostBookingDetail', { bookingId: data.bookingId });
      break;

    case 'ListingDetail':
      navigate('ListingDetail', { listingId: data.listingId });
      break;

    case 'ListingReviews':
      navigate('ListingReviews', { listingId: data.listingId });
      break;

    case 'MessageThread':
      navigate('MessageThread', { threadId: data.threadId });
      break;

    case 'HostBookings':
      navigate('HostBookings');
      break;

    case 'Home':
    default:
      navigate('Home');
      break;
  }
}
