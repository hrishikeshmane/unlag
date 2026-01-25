import { useState, useEffect, useCallback, useMemo } from 'react';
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
  const [currentTime, setCurrentTime] = useState(() => new Date());

  // Load schedule
  useEffect(() => {
    if (!tripId) {
      setSchedule(null);
      setLoading(false);
      return;
    }

    loadSchedule(tripId);
  }, [tripId]);

  // Update current time every minute - this will only trigger re-renders of components
  // that actually use time-dependent data (progress, activity status)
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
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

  // Memoize progress calculation to avoid recalculating on every render
  // Only recalculate when schedule or currentTime changes
  const progressData = useMemo(() => {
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
  }, [schedule, currentTime]);

  // Keep getProgress as a function for backward compatibility
  const getProgress = useCallback((): { completed: number; total: number; percentage: number } => {
    return progressData;
  }, [progressData]);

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
