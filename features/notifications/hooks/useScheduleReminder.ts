import * as Notifications from 'expo-notifications';

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface ReminderIds {
  checkInId: string;
  checkOutId: string;
}

// ─── Schedule ─────────────────────────────────────────────────────────────────

/**
 * Schedule a check-in reminder at 8am on check-in day and
 * a check-out reminder at 8am on check-out day.
 *
 * Returns both notification identifiers so you can cancel them later.
 * If either date is already in the past, that reminder is skipped (returns '').
 */
export async function scheduleBookingReminders(params: {
  bookingId: string;
  listingTitle: string;
  listingAddress: string;
  checkInDate: Date;
  checkOutDate: Date;
}): Promise<ReminderIds> {
  const { bookingId, listingTitle, listingAddress, checkInDate, checkOutDate } = params;

  const checkInTrigger = new Date(checkInDate);
  checkInTrigger.setHours(8, 0, 0, 0);

  const checkOutTrigger = new Date(checkOutDate);
  checkOutTrigger.setHours(8, 0, 0, 0);

  const now = Date.now();

  let checkInId = '';
  let checkOutId = '';

  if (checkInTrigger.getTime() > now) {
    checkInId = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Check-in today! 🏠',
        body: `You check in to ${listingTitle} today.\nAddress: ${listingAddress}`,
        data: { screen: 'BookingDetail', bookingId },
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: checkInTrigger,
      },
    });
  }

  if (checkOutTrigger.getTime() > now) {
    checkOutId = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Check-out reminder 🧳',
        body: `Your stay at ${listingTitle} ends today. Check-out by 11am.`,
        data: { screen: 'BookingDetail', bookingId },
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: checkOutTrigger,
      },
    });
  }

  return { checkInId, checkOutId };
}

// ─── Cancel ────────────────────────────────────────────────────────────────────

/**
 * Cancel both reminders for a booking.
 * Silently ignores empty / invalid identifiers.
 */
export async function cancelBookingReminders(ids: ReminderIds): Promise<void> {
  const { checkInId, checkOutId } = ids;

  const cancellations: Promise<void>[] = [];

  if (checkInId) {
    cancellations.push(
      Notifications.cancelScheduledNotificationAsync(checkInId).catch(() => {})
    );
  }

  if (checkOutId) {
    cancellations.push(
      Notifications.cancelScheduledNotificationAsync(checkOutId).catch(() => {})
    );
  }

  await Promise.all(cancellations);
}

/**
 * Cancel ALL scheduled notifications (e.g. on logout).
 */
export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

// ─── Storage keys ─────────────────────────────────────────────────────────────

export function reminderStorageKey(bookingId: string): string {
  return `reminder_ids_${bookingId}`;
}
