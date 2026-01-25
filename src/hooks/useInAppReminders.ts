import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import { useTrips } from './useTrips';
import { ScheduledActivity, getTripOrigin, getTripFinalDestination } from '@/src/types';
import { getSchedule } from '@/src/services/storage';
import { areNotificationsEnabled } from '@/src/services/notifications';

interface UpcomingReminder {
  activity: ScheduledActivity;
  tripName: string;
  timeUntil: number;
}

export function useInAppReminders(enabled: boolean = true) {
  const [upcomingReminders, setUpcomingReminders] = useState<UpcomingReminder[]>([]);
  const [dismissedReminders, setDismissedReminders] = useState<Set<string>>(new Set());
  const { trips } = useTrips();

  // Check for upcoming activities
  const checkForReminders = useCallback(async () => {
    if (!enabled) return;

    // Only use in-app reminders if notifications are disabled
    const notificationsEnabled = await areNotificationsEnabled();
    if (notificationsEnabled) return;

    const now = Date.now();
    const reminderWindow = 15 * 60 * 1000; // 15 minutes
    const reminders: UpcomingReminder[] = [];

    for (const trip of trips) {
      const schedule = await getSchedule(trip.id);
      if (!schedule) continue;

      for (const day of schedule.days) {
        for (const activity of day.activities) {
          const activityTime = new Date(activity.scheduledTime).getTime();
          const timeUntil = activityTime - now;

          // Check if activity is within reminder window and not yet passed
          if (timeUntil > 0 && timeUntil <= reminderWindow) {
            // Skip if already dismissed
            if (dismissedReminders.has(activity.id)) continue;

            const origin = getTripOrigin(trip);
            const destination = getTripFinalDestination(trip);
            const tripName = `${origin.code} → ${destination.code}`;

            reminders.push({
              activity,
              tripName,
              timeUntil,
            });
          }
        }
      }
    }

    // Sort by time (soonest first)
    reminders.sort((a, b) => a.timeUntil - b.timeUntil);
    setUpcomingReminders(reminders);

    // Show alert for the most urgent reminder if it's within 1 minute
    if (reminders.length > 0 && reminders[0].timeUntil <= 60000) {
      const reminder = reminders[0];
      if (!dismissedReminders.has(reminder.activity.id)) {
        showReminderAlert(reminder);
      }
    }
  }, [enabled, trips, dismissedReminders]);

  // Show reminder alert
  const showReminderAlert = useCallback((reminder: UpcomingReminder) => {
    const minutes = Math.round(reminder.timeUntil / 60000);
    const timeText = minutes <= 1 ? 'now' : `in ${minutes} minutes`;

    Alert.alert(
      reminder.activity.title,
      `${reminder.activity.description}\n\nScheduled ${timeText} for ${reminder.tripName}`,
      [
        {
          text: 'Snooze 5m',
          style: 'cancel',
          onPress: () => {
            // Temporarily dismiss for 5 minutes
            setTimeout(() => {
              setDismissedReminders((prev) => {
                const next = new Set(prev);
                next.delete(reminder.activity.id);
                return next;
              });
            }, 5 * 60 * 1000);
            setDismissedReminders((prev) => new Set(prev).add(reminder.activity.id));
          },
        },
        {
          text: 'Dismiss',
          onPress: () => {
            setDismissedReminders((prev) => new Set(prev).add(reminder.activity.id));
          },
        },
      ]
    );
  }, []);

  // Check for reminders on mount and periodically
  useEffect(() => {
    if (!enabled) return;

    checkForReminders();

    // Check every minute
    const interval = setInterval(checkForReminders, 60000);

    return () => clearInterval(interval);
  }, [checkForReminders, enabled]);

  // Manually trigger reminder check
  const refreshReminders = useCallback(() => {
    checkForReminders();
  }, [checkForReminders]);

  return {
    upcomingReminders,
    dismissedReminders: dismissedReminders.size,
    refreshReminders,
  };
}