import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Trip,
  Schedule,
  UserSettings,
  DEFAULT_SETTINGS,
  StorageSchema,
} from '@/src/types';

const STORAGE_KEYS = {
  TRIPS: '@unlag/trips',
  SCHEDULES: '@unlag/schedules',
  SETTINGS: '@unlag/settings',
  COMPLETED_ACTIVITIES: '@unlag/completed_activities',
  NOTIFICATION_PERMISSION: '@unlag/notification_permission',
} as const;

// ============ Trips ============

export async function getTrips(): Promise<Trip[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.TRIPS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to get trips:', error);
    return [];
  }
}

export async function saveTrips(trips: Trip[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.TRIPS, JSON.stringify(trips));
  } catch (error) {
    console.error('Failed to save trips:', error);
    throw error;
  }
}

export async function getTrip(tripId: string): Promise<Trip | null> {
  const trips = await getTrips();
  return trips.find((t) => t.id === tripId) || null;
}

export async function addTrip(trip: Trip): Promise<void> {
  const trips = await getTrips();
  trips.unshift(trip); // Add to beginning
  await saveTrips(trips);
}

export async function updateTrip(tripId: string, updates: Partial<Trip>): Promise<void> {
  const trips = await getTrips();
  const index = trips.findIndex((t) => t.id === tripId);
  if (index !== -1) {
    trips[index] = {
      ...trips[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    await saveTrips(trips);
  }
}

export async function deleteTrip(tripId: string): Promise<void> {
  const trips = await getTrips();
  const filtered = trips.filter((t) => t.id !== tripId);
  await saveTrips(filtered);
  // Also delete associated schedule
  await deleteSchedule(tripId);
}

// ============ Schedules ============

export async function getSchedules(): Promise<Record<string, Schedule>> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.SCHEDULES);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error('Failed to get schedules:', error);
    return {};
  }
}

export async function saveSchedules(schedules: Record<string, Schedule>): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(schedules));
  } catch (error) {
    console.error('Failed to save schedules:', error);
    throw error;
  }
}

export async function getSchedule(tripId: string): Promise<Schedule | null> {
  const schedules = await getSchedules();
  return schedules[tripId] || null;
}

export async function saveSchedule(schedule: Schedule): Promise<void> {
  const schedules = await getSchedules();
  schedules[schedule.tripId] = schedule;
  await saveSchedules(schedules);
}

export async function deleteSchedule(tripId: string): Promise<void> {
  const schedules = await getSchedules();
  delete schedules[tripId];
  await saveSchedules(schedules);
}

// ============ Settings ============

export async function getSettings(): Promise<UserSettings> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (data) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
    }
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error('Failed to get settings:', error);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: Partial<UserSettings>): Promise<void> {
  try {
    const current = await getSettings();
    const updated = { ...current, ...settings };
    await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
  } catch (error) {
    console.error('Failed to save settings:', error);
    throw error;
  }
}

// ============ Completed Activities ============

export async function getCompletedActivities(): Promise<string[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.COMPLETED_ACTIVITIES);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to get completed activities:', error);
    return [];
  }
}

export async function markActivityCompleted(activityId: string): Promise<void> {
  try {
    const completed = await getCompletedActivities();
    if (!completed.includes(activityId)) {
      completed.push(activityId);
      await AsyncStorage.setItem(
        STORAGE_KEYS.COMPLETED_ACTIVITIES,
        JSON.stringify(completed)
      );
    }
  } catch (error) {
    console.error('Failed to mark activity completed:', error);
    throw error;
  }
}

export async function clearCompletedActivitiesForTrip(tripId: string): Promise<void> {
  try {
    const completed = await getCompletedActivities();
    const filtered = completed.filter((id) => !id.startsWith(tripId));
    await AsyncStorage.setItem(
      STORAGE_KEYS.COMPLETED_ACTIVITIES,
      JSON.stringify(filtered)
    );
  } catch (error) {
    console.error('Failed to clear completed activities:', error);
    throw error;
  }
}

// ============ Notification Permission ============

export async function getCachedNotificationPermission(): Promise<boolean | null> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATION_PERMISSION);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Failed to get cached notification permission:', error);
    return null;
  }
}

export async function setCachedNotificationPermission(granted: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS.NOTIFICATION_PERMISSION,
      JSON.stringify(granted)
    );
  } catch (error) {
    console.error('Failed to cache notification permission:', error);
    throw error;
  }
}

// ============ Clear All Data ============

export async function clearAllData(): Promise<void> {
  try {
    await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
  } catch (error) {
    console.error('Failed to clear all data:', error);
    throw error;
  }
}
