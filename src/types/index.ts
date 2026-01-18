// ============ Core Domain Types ============

export interface Airport {
  code: string;           // IATA code (e.g., "JFK")
  name: string;           // Full name (e.g., "John F. Kennedy International")
  city: string;           // City name
  country: string;        // Country name
  timezone: string;       // IANA timezone (e.g., "America/New_York")
  utcOffset: number;      // UTC offset in minutes (e.g., -300 for EST)
}

// ============ Flight Leg Types ============

export type StopType = 'layover' | 'stay';

export interface FlightLeg {
  id: string;
  departureAirport: Airport;
  arrivalAirport: Airport;
  departureDate: string;      // YYYY-MM-DD (local time at departure)
  departureTime: string;      // HH:mm (local time at departure)
  arrivalDate: string;        // YYYY-MM-DD (local time at arrival)
  arrivalTime: string;        // HH:mm (local time at arrival)
  // Stop info (for the destination of this leg)
  stopType: StopType;         // layover (<24hrs) or stay (>=24hrs)
  stayDuration?: number;      // Days staying at destination (for 'stay' type)
  // Per-leg overrides (optional - falls back to trip/global settings)
  overrides?: FlightLegOverrides;
}

export interface FlightLegOverrides {
  prepDays?: number;
  includeMelatonin?: boolean;
  preFlightBuffer?: number;   // Hours
  postFlightBuffer?: number;  // Hours
  sleepTime?: string;         // HH:mm
  wakeTime?: string;          // HH:mm
}

// ============ Trip Types ============

export type TripType = 'one-way' | 'round-trip' | 'multi-city';

export type AlgorithmMode =
  | 'cumulative'           // Track timezone shifts across all legs
  | 'per-leg'              // Calculate separately for each leg
  | 'final-destination';   // Optimize for longest stay destination

export interface Trip {
  id: string;
  type: TripType;
  legs: FlightLeg[];           // Array of flight legs
  prepDays: number;            // Days to prep before first flight
  algorithmMode: AlgorithmMode;
  createdAt: string;
  updatedAt: string;
  status: TripStatus;
  notificationsEnabled: boolean;
  // Convenience getters (derived from legs)
  // First leg departure is trip start, last leg arrival is trip end
}

export type TripStatus = 'upcoming' | 'active' | 'completed' | 'cancelled';

// Helper to get trip origin/destination
// Includes backward compatibility for old trip format
export function getTripOrigin(trip: Trip): Airport {
  // Handle old format (single departure/arrival airport on trip)
  if ((trip as any).departureAirport) {
    return (trip as any).departureAirport;
  }
  // New format with legs array
  if (trip.legs && trip.legs.length > 0) {
    return trip.legs[0].departureAirport;
  }
  throw new Error('Invalid trip format: no origin found');
}

export function getTripFinalDestination(trip: Trip): Airport {
  // Handle old format
  if ((trip as any).arrivalAirport) {
    return (trip as any).arrivalAirport;
  }
  // New format with legs array
  if (trip.legs && trip.legs.length > 0) {
    return trip.legs[trip.legs.length - 1].arrivalAirport;
  }
  throw new Error('Invalid trip format: no destination found');
}

export function getTripStartDate(trip: Trip): string {
  // Handle old format
  if ((trip as any).flightDate) {
    return (trip as any).flightDate;
  }
  // New format with legs array
  if (trip.legs && trip.legs.length > 0) {
    return trip.legs[0].departureDate;
  }
  throw new Error('Invalid trip format: no start date found');
}

export function getTripEndDate(trip: Trip): string {
  // Handle old format
  if ((trip as any).flightDate) {
    return (trip as any).flightDate;
  }
  // New format with legs array
  if (trip.legs && trip.legs.length > 0) {
    const lastLeg = trip.legs[trip.legs.length - 1];
    return lastLeg.arrivalDate;
  }
  throw new Error('Invalid trip format: no end date found');
}

// ============ Schedule Types ============

export type ActivityType =
  | 'light_seek'      // Get bright light exposure
  | 'light_avoid'     // Avoid bright light
  | 'sleep_start'     // Go to sleep
  | 'sleep_end'       // Wake up
  | 'caffeine_cutoff' // Last caffeine allowed
  | 'melatonin'       // Take melatonin
  | 'flight';         // Flight indicator

export interface ScheduledActivity {
  id: string;
  tripId: string;
  legId?: string;             // Which leg this activity belongs to
  type: ActivityType;
  title: string;
  description: string;
  scheduledTime: string;      // ISO timestamp
  duration: number;           // Duration in minutes (0 for instant)
  notificationId?: string;
  completed: boolean;
  completedAt?: string;
  isBufferPeriod?: boolean;   // True if during flight buffer (soft buffer)
  isOptional?: boolean;       // Marked optional during travel
}

export interface DaySchedule {
  date: string;               // YYYY-MM-DD
  dayNumber: number;          // Relative to trip start
  dayLabel: string;
  activities: ScheduledActivity[];
  hasFlight?: boolean;        // True if there's a flight on this day
  flightInfo?: {              // Flight details for this day
    legId: string;
    departureTime?: string;   // If departing this day
    arrivalTime?: string;     // If arriving this day
    route: string;            // e.g., "SFO → DXB"
  };
}

export interface Schedule {
  tripId: string;
  legs: LegScheduleInfo[];    // Info about each leg
  totalAdjustmentDays: number;
  days: DaySchedule[];
  generatedAt: string;
}

export interface LegScheduleInfo {
  legId: string;
  timezoneShift: number;      // Hours
  direction: 'eastward' | 'westward' | null;
  stopType: StopType;
}

// ============ Settings Types ============

export interface UserSettings {
  theme: 'light' | 'dark' | 'system';
  notificationsEnabled: boolean;
  notificationAdvanceMinutes: number;
  // Jet lag defaults
  defaultPrepDays: number;
  defaultAlgorithmMode: AlgorithmMode;
  // Melatonin
  includeMelatonin: boolean;
  melatoninDosage: number;    // mg (0.5, 1, 2, 3)
  // Buffer times (hours)
  preFlightBuffer: number;    // Hours before departure (default: 4)
  postFlightBuffer: number;   // Hours after landing (default: 4)
  // Sleep schedule
  usualSleepTime: string;     // HH:mm (e.g., "23:00")
  usualWakeTime: string;      // HH:mm (e.g., "07:00")
  // Stop type threshold
  layoverThresholdHours: number; // Auto-suggest layover if < this (default: 24)
}

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'system',
  notificationsEnabled: true,
  notificationAdvanceMinutes: 15,
  defaultPrepDays: 3,
  defaultAlgorithmMode: 'cumulative',
  includeMelatonin: true,
  melatoninDosage: 0.5,
  preFlightBuffer: 4,
  postFlightBuffer: 4,
  usualSleepTime: '23:00',
  usualWakeTime: '07:00',
  layoverThresholdHours: 24,
};

// ============ Algorithm Types ============

export interface JetLagParameters {
  tripId: string;
  legs: FlightLeg[];
  algorithmMode: AlgorithmMode;
  prepDays: number;
  userSleepTime: string;
  userWakeTime: string;
  includeMelatonin: boolean;
  melatoninDosage: number;
  preFlightBuffer: number;
  postFlightBuffer: number;
}

export interface LegParameters {
  leg: FlightLeg;
  timezoneShiftHours: number;
  direction: 'eastward' | 'westward' | null;
  prepDays: number;
  userSleepTime: string;
  userWakeTime: string;
  includeMelatonin: boolean;
  melatoninDosage: number;
  preFlightBuffer: number;
  postFlightBuffer: number;
}

// ============ Storage Types ============

export interface StorageSchema {
  trips: Trip[];
  schedules: Record<string, Schedule>;
  settings: UserSettings;
  completedActivities: string[];
}

// ============ Input Types (for forms) ============

export interface CreateTripInput {
  type: TripType;
  legs: CreateLegInput[];
  prepDays: number;
  algorithmMode: AlgorithmMode;
}

export interface CreateLegInput {
  departureAirportCode: string;
  arrivalAirportCode: string;
  departureDate: string;      // YYYY-MM-DD
  departureTime: string;      // HH:mm
  arrivalDate: string;        // YYYY-MM-DD
  arrivalTime: string;        // HH:mm
  stopType: StopType;
  stayDuration?: number;
  overrides?: FlightLegOverrides;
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
  flight: {
    icon: 'plane',
    color: '#3B82F6',
    lightColor: '#2563EB',
  },
};

// ============ Utility Functions ============

/**
 * Calculate hours between two stops to suggest stop type
 */
export function suggestStopType(
  arrivalTime: string,
  nextDepartureTime: string,
  thresholdHours: number = 24
): StopType {
  const arrival = new Date(arrivalTime);
  const departure = new Date(nextDepartureTime);
  const hoursDiff = (departure.getTime() - arrival.getTime()) / (1000 * 60 * 60);
  return hoursDiff < thresholdHours ? 'layover' : 'stay';
}

/**
 * Format flight time display (local time indicator)
 */
export function formatFlightTime(time: string, airportCode: string): string {
  return `${time} (${airportCode} local)`;
}
