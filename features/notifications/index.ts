// Public API for the notifications feature

export { useNotifications } from './hooks/useNotifications';
export { scheduleBookingReminders, cancelBookingReminders, cancelAllReminders, reminderStorageKey } from './hooks/useScheduleReminder';
export { requestNotificationPermission, registerPushToken, removePushToken } from './hooks/useRegisterToken';
export { InAppBanner } from './components/InAppBanner';
export { handleNotificationTap } from './utils/handleNotificationTap';
export { navigationRef, navigate } from './utils/navigationRef';
export type { NotificationData, NotificationChannel, NotificationScreen, InAppBannerState } from './types';
export type { ReminderIds as BookingReminderIds } from './hooks/useScheduleReminder';
