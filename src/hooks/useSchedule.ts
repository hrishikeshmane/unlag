import { useState, useEffect, useCallback } from 'react';
import { Schedule, DaySchedule, ScheduledActivity } from '@/src/types';
import * as storage from '@/src/services/storage';

export function useSchedule(tripId: string | undefined) {
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [completedActivities, setCompletedActivities] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Load schedule and completed activities
  useEffect(() => {
    if (!tripId) {
      setSchedule(null);
      setLoading(false);
      return;
    }

    loadSchedule(tripId);
  }, [tripId]);

  const loadSchedule = useCallback(async (id: string) => {
    try {
      setLoading(true);
      setError(null);

      const [loadedSchedule, loadedCompleted] = await Promise.all([
        storage.getSchedule(id),
        storage.getCompletedActivities(),
      ]);

      setSchedule(loadedSchedule);
      setCompletedActivities(new Set(loadedCompleted));
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load schedule'));
    } finally {
      setLoading(false);
    }
  }, []);

  const markActivityComplete = useCallback(async (activityId: string) => {
    try {
      await storage.markActivityCompleted(activityId);
      setCompletedActivities((prev) => new Set([...prev, activityId]));
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to mark activity complete'));
    }
  }, []);

  const isActivityCompleted = useCallback(
    (activityId: string): boolean => {
      return completedActivities.has(activityId);
    },
    [completedActivities]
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

      const now = new Date();
      const allActivities: ScheduledActivity[] = [];

      for (const day of schedule.days) {
        for (const activity of day.activities) {
          const activityTime = new Date(activity.scheduledTime);
          if (activityTime > now && !completedActivities.has(activity.id)) {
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
    [schedule, completedActivities]
  );

  const getActivitiesWithStatus = useCallback(
    (daySchedule: DaySchedule | null): Array<ScheduledActivity & { isCompleted: boolean }> => {
      if (!daySchedule) return [];

      return daySchedule.activities.map((activity) => ({
        ...activity,
        isCompleted: completedActivities.has(activity.id),
      }));
    },
    [completedActivities]
  );

  const getProgress = useCallback((): { completed: number; total: number; percentage: number } => {
    if (!schedule) return { completed: 0, total: 0, percentage: 0 };

    let total = 0;
    let completed = 0;

    for (const day of schedule.days) {
      for (const activity of day.activities) {
        total++;
        if (completedActivities.has(activity.id)) {
          completed++;
        }
      }
    }

    return {
      completed,
      total,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  }, [schedule, completedActivities]);

  return {
    schedule,
    loading,
    error,
    markActivityComplete,
    isActivityCompleted,
    getDaySchedule,
    getDayByIndex,
    getUpcomingActivities,
    getActivitiesWithStatus,
    getProgress,
    refresh: tripId ? () => loadSchedule(tripId) : () => {},
  };
}
