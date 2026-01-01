// ============ Core Domain Types ============

export interface Airport {
  code: string;           // IATA code (e.g., "JFK")
  name: string;           // Full name (e.g., "John F. Kennedy International")
  city: string;           // City name
  country: string;        // Country name
  timezone: string;       // IANA timezone (e.g., "America/New_York")
  utcOffset: number;      // UTC offset in minutes (e.g., -300 for EST)
}

export interface Trip {
  id: string;
  departureAirport: Airport;
  arrivalAirport: Airport;
  flightDate: string;            // ISO date string (YYYY-MM-DD)
  prepDays: number;              // Days to prep before flight (1-7)
  createdAt: string;             // ISO timestamp
  updatedAt: string;             // ISO timestamp
  status: TripStatus;
  notificationsEnabled: boolean;
}

export type TripStatus = 'upcoming' | 'active' | 'completed' | 'cancelled';

// ============ Schedule Types ============

export type ActivityType =
  | 'light_seek'      // Get bright light exposure
  | 'light_avoid'     // Avoid bright light
  | 'sleep_start'     // Go to sleep
  | 'sleep_end'       // Wake up
  | 'caffeine_cutoff' // Last caffeine allowed
  | 'melatonin';      // Take melatonin

export interface ScheduledActivity {
  id: string;
  tripId: string;
  type: ActivityType;
  title: string;              // Human-readable title
  description: string;        // Detailed instruction
  scheduledTime: string;      // ISO timestamp
  duration: number;           // Duration in minutes (0 for instant activities)
  notificationId?: string;    // Expo notification identifier
  completed: boolean;
  completedAt?: string;
}

export interface DaySchedule {
  date: string;               // YYYY-MM-DD
  dayNumber: number;          // Relative to trip (negative = prep, 0 = travel, positive = destination)
  dayLabel: string;           // "3 days before" | "Travel Day" | "Day 2 at destination"
  activities: ScheduledActivity[];
}

export interface Schedule {
  tripId: string;
  timezoneShift: number;      // Hours to shift (positive = east, negative = west)
  direction: 'eastward' | 'westward';
  totalAdjustmentDays: number;
  days: DaySchedule[];
  generatedAt: string;
}

// ============ Settings Types ============

export interface UserSettings {
  theme: 'light' | 'dark' | 'system';
  notificationsEnabled: boolean;
  notificationAdvanceMinutes: number;  // How early to notify (default: 15)
  defaultPrepDays: number;             // Default prep days for new trips
  melatoninDosage: number;             // mg (0.5, 1, 2, 3)
  usualSleepTime: string;              // HH:mm format (e.g., "23:00")
  usualWakeTime: string;               // HH:mm format (e.g., "07:00")
}

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'system',
  notificationsEnabled: true,
  notificationAdvanceMinutes: 15,
  defaultPrepDays: 3,
  melatoninDosage: 0.5,
  usualSleepTime: '23:00',
  usualWakeTime: '07:00',
};

// ============ Algorithm Types ============

export interface JetLagParameters {
  tripId: string;
  timezoneShiftHours: number;
  direction: 'eastward' | 'westward';
  prepDays: number;
  flightDate: Date;
  userSleepTime: string;      // User's normal sleep time (HH:mm)
  userWakeTime: string;       // User's normal wake time (HH:mm)
  originTimezone: string;
  destinationTimezone: string;
  melatoninDosage: number;
}

export interface LightWindow {
  type: 'seek' | 'avoid';
  startHour: number;          // 0-23 in local time
  endHour: number;
  reasoning: string;
}

// ============ Storage Types ============

export interface StorageSchema {
  trips: Trip[];
  schedules: Record<string, Schedule>;  // tripId -> Schedule
  settings: UserSettings;
  completedActivities: string[];        // Activity IDs
}

// ============ Input Types (for forms) ============

export interface CreateTripInput {
  departureAirportCode: string;
  arrivalAirportCode: string;
  flightDate: string;         // YYYY-MM-DD
  prepDays: number;
}

// ============ Activity Icons & Colors ============

export const ACTIVITY_CONFIG: Record<ActivityType, {
  icon: string;
  color: string;
  lightColor: string;
}> = {
  light_seek: {
    icon: 'sun',
    color: '#FFB800',
    lightColor: '#F59E0B',
  },
  light_avoid: {
    icon: 'moon',
    color: '#6B7280',
    lightColor: '#9CA3AF',
  },
  sleep_start: {
    icon: 'moon',
    color: '#6366F1',
    lightColor: '#4F46E5',
  },
  sleep_end: {
    icon: 'sunrise',
    color: '#6366F1',
    lightColor: '#4F46E5',
  },
  caffeine_cutoff: {
    icon: 'coffee',
    color: '#8B4513',
    lightColor: '#92400E',
  },
  melatonin: {
    icon: 'pill',
    color: '#9333EA',
    lightColor: '#7C3AED',
  },
};
