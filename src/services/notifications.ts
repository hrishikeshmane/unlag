import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { ScheduledActivity, Schedule } from '@/src/types';
import {
  getCachedNotificationPermission,
  setCachedNotificationPermission,
} from './storage';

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
    await setCachedNotificationPermission(false);
    return false;
  }

  if (!Device.isDevice) {
    console.warn('Push notifications only work on physical devices');
    await setCachedNotificationPermission(false);
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  const granted = finalStatus === 'granted';
  await setCachedNotificationPermission(granted);

  if (granted) {
    // Set up Android notification channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('schedule', {
        name: 'Schedule Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF3D00',
      });
    }
  }

  return granted;
}

/**
 * Check if notifications are enabled
 */
export async function areNotificationsEnabled(useCache: boolean = true): Promise<boolean> {
  if (!isNotificationSupported) {
    return false;
  }

  // Use cached value if available and requested
  if (useCache) {
    const cached = await getCachedNotificationPermission();
    if (cached !== null) {
      return cached;
    }
  }

  // Check actual permission status
  const { status } = await Notifications.getPermissionsAsync();
  const granted = status === 'granted';

  // Update cache
  await setCachedNotificationPermission(granted);

  return granted;
}

/**
 * Schedule a notification for an activity with retry logic
 */
export async function scheduleActivityNotification(
  activity: ScheduledActivity,
  advanceMinutes: number = 15,
  retryCount: number = 3
): Promise<string | null> {
  if (!isNotificationSupported) {
    return null;
  }

  const triggerDate = new Date(activity.scheduledTime);
  triggerDate.setMinutes(triggerDate.getMinutes() - advanceMinutes);

  // Don't schedule notifications in the past
  if (triggerDate <= new Date()) {
    return null;
  }

  // Retry logic
  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= retryCount; attempt++) {
    try {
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
      lastError = error instanceof Error ? error : new Error('Unknown error');
      console.error(`Failed to schedule notification (attempt ${attempt}/${retryCount}):`, error);

      // Wait before retrying (exponential backoff)
      if (attempt < retryCount) {
        await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempt) * 100));
      }
    }
  }

  // All retries failed
  if (lastError) {
    throw lastError;
  }

  return null;
}

export interface NotificationScheduleResult {
  notificationIds: Map<string, string>;
  errors: Array<{
    activityId: string;
    activityTitle: string;
    error: string;
  }>;
  successCount: number;
  totalCount: number;
}

/**
 * Schedule all notifications for a schedule with batching
 */
export async function scheduleAllNotifications(
  schedule: Schedule,
  advanceMinutes: number = 15
): Promise<NotificationScheduleResult> {
  const notificationIds = new Map<string, string>();
  const errors: NotificationScheduleResult['errors'] = [];
  let totalCount = 0;
  const MAX_BATCH_SIZE = 100; // iOS limit for scheduled notifications

  if (!isNotificationSupported) {
    return {
      notificationIds,
      errors: [],
      successCount: 0,
      totalCount: 0,
    };
  }

  // Collect all activities
  const allActivities: ScheduledActivity[] = [];
  for (const day of schedule.days) {
    allActivities.push(...day.activities);
  }

  totalCount = allActivities.length;

  // Process in batches
  for (let i = 0; i < allActivities.length; i += MAX_BATCH_SIZE) {
    const batch = allActivities.slice(i, Math.min(i + MAX_BATCH_SIZE, allActivities.length));

    // Schedule notifications in the current batch
    for (const activity of batch) {
      try {
        const notificationId = await scheduleActivityNotification(
          activity,
          advanceMinutes
        );
        if (notificationId) {
          notificationIds.set(activity.id, notificationId);
        }
      } catch (error) {
        errors.push({
          activityId: activity.id,
          activityTitle: activity.title,
          error: error instanceof Error ? error.message : 'Failed to schedule notification',
        });
      }
    }

    // If we've hit the max batch size and there are more to schedule,
    // cancel old notifications to make room
    if (notificationIds.size >= MAX_BATCH_SIZE && i + MAX_BATCH_SIZE < allActivities.length) {
      console.warn(`Reached ${MAX_BATCH_SIZE} notification limit. Later activities may not have reminders.`);
      break; // Stop scheduling more to avoid hitting system limits
    }
  }

  return {
    notificationIds,
    errors,
    successCount: notificationIds.size,
    totalCount,
  };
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
 * Schedule a test notification
 */
export async function scheduleTestNotification(delaySeconds: number = 5): Promise<boolean> {
  if (!isNotificationSupported) {
    throw new Error('Notifications not supported on this platform');
  }

  if (!Device.isDevice) {
    throw new Error('Test notifications only work on physical devices');
  }

  try {
    const triggerDate = new Date();
    triggerDate.setSeconds(triggerDate.getSeconds() + delaySeconds);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Test Notification',
        body: `Your jet lag reminders will look like this. This notification was scheduled ${delaySeconds} seconds ago.`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        channelId: Platform.OS === 'android' ? 'schedule' : undefined,
      },
    });

    return true;
  } catch (error) {
    console.error('Failed to schedule test notification:', error);
    throw error;
  }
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
