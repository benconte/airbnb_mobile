// ─── Notification screen destinations ────────────────────────────────────────

export type NotificationScreen =
  | 'BookingDetail'
  | 'HostBookingDetail'
  | 'ListingDetail'
  | 'ListingReviews'
  | 'MessageThread'
  | 'HostBookings'
  | 'Home';

// ─── Data payload embedded in each notification ──────────────────────────────

export interface NotificationData {
  screen: NotificationScreen;
  /** Screen-specific parameters */
  bookingId?: string;
  listingId?: string;
  threadId?: string;
  channelId?: NotificationChannel;
}

// ─── Android channel identifiers ─────────────────────────────────────────────

export type NotificationChannel =
  | 'bookings'
  | 'messages'
  | 'reminders'
  | 'promotions';

// ─── InApp banner props ───────────────────────────────────────────────────────

export interface InAppBannerState {
  visible: boolean;
  title: string;
  body: string;
  data: NotificationData;
  channelId: NotificationChannel;
}
