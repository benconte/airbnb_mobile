import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
// import { NotificationChannel } from '../types';

/**
 * Create Android notification channels.
 * Must be called before any notification can possibly arrive.
 * Silently no-ops on iOS.
 */
export async function createNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Promise.all([
    // Booking confirmations — heads-up banner, plays sound
    Notifications.setNotificationChannelAsync('bookings', {
      name: 'Booking Updates',
      description: 'Confirmations, cancellations, and booking changes',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#ff385c',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    }),

    // Host / guest messages
    Notifications.setNotificationChannelAsync('messages', {
      name: 'Messages',
      description: 'Messages from hosts and guests',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    }),

    // Check-in and check-out reminders
    Notifications.setNotificationChannelAsync('reminders', {
      name: 'Reminders',
      description: 'Check-in and check-out reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
    }),

    // Price drops / promotions — silent
    Notifications.setNotificationChannelAsync('promotions', {
      name: 'Promotions',
      description: 'Price drops and special offers',
      importance: Notifications.AndroidImportance.LOW,
      sound: null,
    }),
  ]);
}
