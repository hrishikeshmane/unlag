import { useState, useEffect, useCallback } from 'react';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import * as notificationService from '@/src/services/notifications';
import { Schedule } from '@/src/types';

export function useNotifications() {
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const [pendingCount, setPendingCount] = useState(0);

  // Check permission status on mount
  useEffect(() => {
    checkPermission();
    updatePendingCount();

    // Set up notification response listener for deep linking
    const unsubscribe = notificationService.setupNotificationResponseListener(
      (tripId, activityId) => {
        // Navigate to the schedule when user taps notification
        router.push(`/schedule/${tripId}`);
      }
    );

    return unsubscribe;
  }, []);

  const checkPermission = useCallback(async () => {
    const granted = await notificationService.areNotificationsEnabled();
    setPermissionGranted(granted);
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    const granted = await notificationService.requestNotificationPermissions();
    setPermissionGranted(granted);
    return granted;
  }, []);

  const updatePendingCount = useCallback(async () => {
    const count = await notificationService.getPendingNotificationCount();
    setPendingCount(count);
  }, []);

  const scheduleNotifications = useCallback(
    async (schedule: Schedule, advanceMinutes: number = 15) => {
      if (!permissionGranted) {
        const granted = await requestPermission();
        if (!granted) {
          Alert.alert(
            'Notifications Disabled',
            'Please enable notifications in settings to receive schedule reminders.'
          );
          return new Map();
        }
      }

      const result = await notificationService.scheduleAllNotifications(
        schedule,
        advanceMinutes
      );

      await updatePendingCount();

      // Show error alert if there were failures
      if (result.errors.length > 0) {
        const errorMessage =
          result.successCount === 0
            ? 'Failed to schedule any notifications. Please try again.'
            : `Scheduled ${result.successCount} of ${result.totalCount} notifications. Some activities may not have reminders.`;

        Alert.alert('Notification Scheduling Issue', errorMessage);
      }

      return result.notificationIds;
    },
    [permissionGranted, requestPermission, updatePendingCount]
  );

  const cancelTripNotifications = useCallback(
    async (tripId: string) => {
      await notificationService.cancelTripNotifications(tripId);
      await updatePendingCount();
    },
    [updatePendingCount]
  );

  const cancelAllNotifications = useCallback(async () => {
    await notificationService.cancelAllNotifications();
    await updatePendingCount();
  }, [updatePendingCount]);

  const sendTestNotification = useCallback(async () => {
    try {
      if (!permissionGranted) {
        const granted = await requestPermission();
        if (!granted) {
          Alert.alert(
            'Notifications Disabled',
            'Please enable notifications to test this feature.'
          );
          return false;
        }
      }

      await notificationService.scheduleTestNotification(5);
      Alert.alert(
        'Test Notification Scheduled',
        'You should receive a test notification in 5 seconds.'
      );
      return true;
    } catch (error) {
      Alert.alert(
        'Test Failed',
        error instanceof Error ? error.message : 'Failed to send test notification'
      );
      return false;
    }
  }, [permissionGranted, requestPermission]);

  return {
    permissionGranted,
    pendingCount,
    requestPermission,
    checkPermission,
    scheduleNotifications,
    cancelTripNotifications,
    cancelAllNotifications,
    updatePendingCount,
    sendTestNotification,
  };
}
