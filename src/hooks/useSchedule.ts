import { useState, useEffect, useCallback } from 'react';
import { isPast } from 'date-fns';
import { Schedule, DaySchedule, ScheduledActivity } from '@/src/types';
import * as storage from '@/src/services/storage';

// Check if an activity is completed based on current time
const isActivityPast = (activity: ScheduledActivity): boolean => {
  const activityTime = new Date(activity.scheduledTime);
  // For activities with duration, check if the activity has ended
  if (activity.duration > 0) {
    const endTime = new Date(activityTime.getTime() + activity.duration * 60 * 1000);
    return isPast(endTime);
  }
  return isPast(activityTime);
};

export function useSchedule(tripId: string | undefined) {
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [, setTick] = useState(0); // Force re-render for time updates

  // Load schedule
  useEffect(() => {
    if (!tripId) {
      setSchedule(null);
      setLoading(false);
      return;
    }

    loadSchedule(tripId);
  }, [tripId]);

  // Update progress every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  const loadSchedule = useCallback(async (id: string) => {
    try {
      setLoading(true);
      setError(null);

      const loadedSchedule = await storage.getSchedule(id);
      setSchedule(loadedSchedule);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load schedule'));
    } finally {
      setLoading(false);
    }
  }, []);

  const isActivityCompleted = useCallback(
    (activityId: string): boolean => {
      if (!schedule) return false;
      for (const day of schedule.days) {
        const activity = day.activities.find((a) => a.id === activityId);
        if (activity) {
          return isActivityPast(activity);
        }
      }
      return false;
    },
    [schedule]
  );

  const getDaySchedule = useCallback(
    (date: string): DaySchedule | null => {
      if (!schedule) return null;
      return schedule.days.find((d) => d.date === date) || null;
    },
    [schedule]
  );

  const getDayByIndex = useCallback(
    (index: number): DaySchedule | null => {
      if (!schedule || index < 0 || index >= schedule.days.length) return null;
      return schedule.days[index];
    },
    [schedule]
  );

  const getUpcomingActivities = useCallback(
    (limit: number = 5): ScheduledActivity[] => {
      if (!schedule) return [];

      const allActivities: ScheduledActivity[] = [];

      for (const day of schedule.days) {
        for (const activity of day.activities) {
          if (!isActivityPast(activity)) {
            allActivities.push(activity);
          }
        }
      }

      // Sort by time and take the first `limit`
      return allActivities
        .sort((a, b) =>
          new Date(a.scheduledTime).getTime() - new Date(b.scheduledTime).getTime()
        )
        .slice(0, limit);
    },
    [schedule]
  );

  const getActivitiesWithStatus = useCallback(
    (daySchedule: DaySchedule | null): Array<ScheduledActivity & { isCompleted: boolean }> => {
      if (!daySchedule) return [];

      return daySchedule.activities.map((activity) => ({
        ...activity,
        isCompleted: isActivityPast(activity),
      }));
    },
    []
  );

  const getProgress = useCallback((): { completed: number; total: number; percentage: number } => {
    if (!schedule) return { completed: 0, total: 0, percentage: 0 };

    let total = 0;
    let completed = 0;

    for (const day of schedule.days) {
      for (const activity of day.activities) {
        total++;
        if (isActivityPast(activity)) {
          completed++;
        }
      }
    }

    return {
      completed,
      total,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  }, [schedule]);

  return {
    schedule,
    loading,
    error,
    isActivityCompleted,
    getDaySchedule,
    getDayByIndex,
    getUpcomingActivities,
    getActivitiesWithStatus,
    getProgress,
    refresh: tripId ? () => loadSchedule(tripId) : () => {},
  };
}
