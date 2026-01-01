import { useState, useEffect, useCallback } from 'react';
import { router } from 'expo-router';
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
        if (!granted) return new Map();
      }

      const ids = await notificationService.scheduleAllNotifications(
        schedule,
        advanceMinutes
      );
      await updatePendingCount();
      return ids;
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

  return {
    permissionGranted,
    pendingCount,
    requestPermission,
    checkPermission,
    scheduleNotifications,
    cancelTripNotifications,
    cancelAllNotifications,
    updatePendingCount,
  };
}
