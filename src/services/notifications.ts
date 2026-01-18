import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { ScheduledActivity, Schedule } from '@/src/types';

// Check if we're running on a platform that supports notifications
const isNotificationSupported = Platform.OS !== 'web';

// Configure notification behavior (only on native platforms)
if (isNotificationSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/**
 * Request notification permissions
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  if (!isNotificationSupported) {
    console.warn('Notifications not supported on web');
    return false;
  }

  if (!Device.isDevice) {
    console.warn('Push notifications only work on physical devices');
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return false;
  }

  // Set up Android notification channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('schedule', {
      name: 'Schedule Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF3D00',
    });
  }

  return true;
}

/**
 * Check if notifications are enabled
 */
export async function areNotificationsEnabled(): Promise<boolean> {
  if (!isNotificationSupported) {
    return false;
  }
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

/**
 * Schedule a notification for an activity
 */
export async function scheduleActivityNotification(
  activity: ScheduledActivity,
  advanceMinutes: number = 15
): Promise<string | null> {
  if (!isNotificationSupported) {
    return null;
  }

  try {
    const triggerDate = new Date(activity.scheduledTime);
    triggerDate.setMinutes(triggerDate.getMinutes() - advanceMinutes);

    // Don't schedule notifications in the past
    if (triggerDate <= new Date()) {
      return null;
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: activity.title,
        body: activity.description,
        data: {
          tripId: activity.tripId,
          activityId: activity.id,
          type: activity.type,
        },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        channelId: Platform.OS === 'android' ? 'schedule' : undefined,
      },
    });

    return notificationId;
  } catch (error) {
    console.error('Failed to schedule notification:', error);
    return null;
  }
}

/**
 * Schedule all notifications for a schedule
 */
export async function scheduleAllNotifications(
  schedule: Schedule,
  advanceMinutes: number = 15
): Promise<Map<string, string>> {
  const notificationIds = new Map<string, string>();

  if (!isNotificationSupported) {
    return notificationIds;
  }

  for (const day of schedule.days) {
    for (const activity of day.activities) {
      const notificationId = await scheduleActivityNotification(
        activity,
        advanceMinutes
      );
      if (notificationId) {
        notificationIds.set(activity.id, notificationId);
      }
    }
  }

  return notificationIds;
}

/**
 * Cancel a specific notification
 */
export async function cancelNotification(notificationId: string): Promise<void> {
  if (!isNotificationSupported) {
    return;
  }

  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.error('Failed to cancel notification:', error);
  }
}

/**
 * Cancel all notifications for a trip
 */
export async function cancelTripNotifications(tripId: string): Promise<void> {
  if (!isNotificationSupported) {
    return;
  }

  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();

    for (const notification of scheduled) {
      if (notification.content.data?.tripId === tripId) {
        await Notifications.cancelScheduledNotificationAsync(
          notification.identifier
        );
      }
    }
  } catch (error) {
    console.error('Failed to cancel trip notifications:', error);
  }
}

/**
 * Cancel all scheduled notifications
 */
export async function cancelAllNotifications(): Promise<void> {
  if (!isNotificationSupported) {
    return;
  }

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Failed to cancel all notifications:', error);
  }
}

/**
 * Get count of pending notifications
 */
export async function getPendingNotificationCount(): Promise<number> {
  if (!isNotificationSupported) {
    return 0;
  }

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled.length;
}

/**
 * Set up notification response listener
 */
export function setupNotificationResponseListener(
  onNotificationResponse: (tripId: string, activityId: string) => void
): () => void {
  if (!isNotificationSupported) {
    return () => {}; // Return no-op cleanup function
  }

  const subscription = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      const { tripId, activityId } = response.notification.request.content.data as {
        tripId: string;
        activityId: string;
      };
      if (tripId && activityId) {
        onNotificationResponse(tripId, activityId);
      }
    }
  );

  return () => subscription.remove();
}

/**
 * Set up notification received listener (for foreground notifications)
 */
export function setupNotificationReceivedListener(
  onNotificationReceived: (notification: Notifications.Notification) => void
): () => void {
  if (!isNotificationSupported) {
    return () => {}; // Return no-op cleanup function
  }

  const subscription = Notifications.addNotificationReceivedListener(
    onNotificationReceived
  );

  return () => subscription.remove();
}
