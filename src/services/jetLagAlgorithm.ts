import { v4 as uuidv4 } from 'uuid';
import {
  format,
  addDays,
  addHours,
  addMinutes,
  setHours,
  setMinutes,
  parseISO,
  startOfDay,
} from 'date-fns';
import {
  JetLagParameters,
  Schedule,
  DaySchedule,
  ScheduledActivity,
  ActivityType,
} from '@/src/types';

// Activity templates with titles and descriptions
const ACTIVITY_TEMPLATES: Record<ActivityType, { title: string; description: string }> = {
  light_seek: {
    title: 'Seek Bright Light',
    description: 'Get 30+ minutes of bright light. Go outside, sit by a window, or use a light therapy lamp.',
  },
  light_avoid: {
    title: 'Avoid Bright Light',
    description: 'Wear sunglasses, dim indoor lights, and reduce screen brightness. This helps shift your body clock.',
  },
  sleep_start: {
    title: 'Target Bedtime',
    description: 'Try to fall asleep around this time. Create a dark, cool environment.',
  },
  sleep_end: {
    title: 'Target Wake Time',
    description: 'Set your alarm for this time. Get up even if you feel tired to help adjust your rhythm.',
  },
  caffeine_cutoff: {
    title: 'Caffeine Cutoff',
    description: 'No more coffee, tea, cola, or energy drinks after this time to ensure good sleep.',
  },
  melatonin: {
    title: 'Take Melatonin',
    description: 'Take your melatonin supplement now to help shift your body clock.',
  },
};

/**
 * Parse a time string (HH:mm) and apply it to a given date
 */
function parseTimeToDate(date: Date, timeStr: string): Date {
  const [hours, minutes] = timeStr.split(':').map(Number);
  let result = setHours(date, hours);
  result = setMinutes(result, minutes);
  return result;
}

/**
 * Create a scheduled activity
 */
function createActivity(
  tripId: string,
  type: ActivityType,
  scheduledTime: Date,
  duration: number = 0,
  customDescription?: string
): ScheduledActivity {
  const template = ACTIVITY_TEMPLATES[type];
  return {
    id: `${tripId}-${uuidv4().slice(0, 8)}`,
    tripId,
    type,
    title: template.title,
    description: customDescription || template.description,
    scheduledTime: scheduledTime.toISOString(),
    duration,
    completed: false,
  };
}

/**
 * Generate the jet lag adjustment schedule
 */
export function generateSchedule(params: JetLagParameters): Schedule {
  const {
    tripId,
    timezoneShiftHours,
    direction,
    prepDays,
    flightDate,
    userSleepTime,
    userWakeTime,
    melatoninDosage,
  } = params;

  const absShift = Math.abs(timezoneShiftHours);

  // Adjustment rate: aim for 1 hour per day, but cap based on shift
  const adjustmentRate = 1; // hours per day
  const totalAdjustmentDays = Math.ceil(absShift / adjustmentRate);

  // Calculate how many days we're actually scheduling (prep + travel + post-arrival)
  const postArrivalDays = Math.max(0, totalAdjustmentDays - prepDays);

  const days: DaySchedule[] = [];

  // Parse user's normal sleep/wake times
  const normalSleepHour = parseInt(userSleepTime.split(':')[0]);
  const normalWakeHour = parseInt(userWakeTime.split(':')[0]);

  // Generate prep days (before flight)
  for (let d = prepDays; d >= 1; d--) {
    const dayIndex = prepDays - d; // 0, 1, 2, ...
    const date = addDays(flightDate, -d);
    const daySchedule = generatePrepDaySchedule(
      tripId,
      date,
      -d,
      dayIndex,
      direction,
      normalSleepHour,
      normalWakeHour,
      adjustmentRate,
      melatoninDosage
    );
    days.push(daySchedule);
  }

  // Generate travel day
  const travelDaySchedule = generateTravelDaySchedule(
    tripId,
    flightDate,
    direction,
    prepDays,
    normalSleepHour,
    normalWakeHour,
    adjustmentRate
  );
  days.push(travelDaySchedule);

  // Generate post-arrival days
  for (let d = 1; d <= postArrivalDays; d++) {
    const date = addDays(flightDate, d);
    const dayIndex = prepDays + d;
    const daySchedule = generateArrivalDaySchedule(
      tripId,
      date,
      d,
      dayIndex,
      direction,
      normalSleepHour,
      normalWakeHour,
      adjustmentRate,
      melatoninDosage,
      absShift
    );
    days.push(daySchedule);
  }

  return {
    tripId,
    timezoneShift: timezoneShiftHours,
    direction,
    totalAdjustmentDays,
    days,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Generate schedule for a prep day (before the flight)
 */
function generatePrepDaySchedule(
  tripId: string,
  date: Date,
  dayNumber: number,
  dayIndex: number,
  direction: 'eastward' | 'westward',
  normalSleepHour: number,
  normalWakeHour: number,
  adjustmentRate: number,
  melatoninDosage: number
): DaySchedule {
  const activities: ScheduledActivity[] = [];
  const dateStart = startOfDay(date);

  // Calculate shift for this day
  // For eastward: shift earlier (negative hours)
  // For westward: shift later (positive hours)
  const shiftHours = direction === 'eastward'
    ? -(dayIndex + 1) * adjustmentRate
    : (dayIndex + 1) * adjustmentRate;

  // Adjusted sleep/wake times
  const adjustedSleepHour = (normalSleepHour + shiftHours + 24) % 24;
  const adjustedWakeHour = (normalWakeHour + shiftHours + 24) % 24;

  // Light exposure strategy
  if (direction === 'eastward') {
    // Eastward: seek morning light, avoid evening light
    // This advances the circadian rhythm
    const lightSeekTime = setHours(dateStart, adjustedWakeHour);
    activities.push(createActivity(
      tripId,
      'light_seek',
      lightSeekTime,
      120, // 2 hour window
      'Get bright light exposure in the morning to advance your body clock for eastward travel.'
    ));

    const lightAvoidTime = setHours(dateStart, (adjustedSleepHour - 3 + 24) % 24);
    activities.push(createActivity(
      tripId,
      'light_avoid',
      lightAvoidTime,
      180, // 3 hour window until sleep
      'Avoid bright light in the evening. Dim lights, wear blue-light blocking glasses, and minimize screens.'
    ));
  } else {
    // Westward: seek evening light, avoid morning light
    // This delays the circadian rhythm
    const lightAvoidTime = setHours(dateStart, adjustedWakeHour);
    activities.push(createActivity(
      tripId,
      'light_avoid',
      lightAvoidTime,
      120, // 2 hour window
      'Avoid bright light in the morning. Wear sunglasses if you go outside.'
    ));

    const lightSeekTime = setHours(dateStart, (adjustedSleepHour - 4 + 24) % 24);
    activities.push(createActivity(
      tripId,
      'light_seek',
      lightSeekTime,
      120, // 2 hour window
      'Get bright light exposure in the evening to delay your body clock for westward travel.'
    ));
  }

  // Caffeine cutoff (7 hours before target sleep)
  const caffeineCutoffHour = (adjustedSleepHour - 7 + 24) % 24;
  const caffeineCutoffTime = setHours(dateStart, caffeineCutoffHour);
  activities.push(createActivity(
    tripId,
    'caffeine_cutoff',
    caffeineCutoffTime,
    0
  ));

  // Melatonin (30 minutes before target bedtime)
  if (melatoninDosage > 0) {
    const melatoninTime = addMinutes(setHours(dateStart, adjustedSleepHour), -30);
    activities.push(createActivity(
      tripId,
      'melatonin',
      melatoninTime,
      0,
      `Take ${melatoninDosage}mg melatonin now to help shift your body clock.`
    ));
  }

  // Target bedtime
  const sleepTime = setHours(dateStart, adjustedSleepHour);
  activities.push(createActivity(
    tripId,
    'sleep_start',
    sleepTime,
    0
  ));

  // Target wake time (next day for late sleep times)
  let wakeDate = dateStart;
  if (adjustedWakeHour < adjustedSleepHour) {
    wakeDate = addDays(dateStart, 1);
  }
  const wakeTime = setHours(wakeDate, adjustedWakeHour);
  activities.push(createActivity(
    tripId,
    'sleep_end',
    wakeTime,
    0
  ));

  // Sort activities by time
  activities.sort((a, b) =>
    new Date(a.scheduledTime).getTime() - new Date(b.scheduledTime).getTime()
  );

  return {
    date: format(date, 'yyyy-MM-dd'),
    dayNumber,
    dayLabel: Math.abs(dayNumber) === 1
      ? '1 day before flight'
      : `${Math.abs(dayNumber)} days before flight`,
    activities,
  };
}

/**
 * Generate schedule for travel day
 */
function generateTravelDaySchedule(
  tripId: string,
  date: Date,
  direction: 'eastward' | 'westward',
  prepDays: number,
  normalSleepHour: number,
  normalWakeHour: number,
  adjustmentRate: number
): DaySchedule {
  const activities: ScheduledActivity[] = [];
  const dateStart = startOfDay(date);

  // On travel day, continue the shift from prep days
  const shiftHours = direction === 'eastward'
    ? -(prepDays + 1) * adjustmentRate
    : (prepDays + 1) * adjustmentRate;

  const adjustedWakeHour = (normalWakeHour + shiftHours + 24) % 24;

  // Wake time
  const wakeTime = setHours(dateStart, adjustedWakeHour);
  activities.push(createActivity(
    tripId,
    'sleep_end',
    wakeTime,
    0,
    'Wake up at your adjusted time before your flight.'
  ));

  // Light exposure based on direction
  if (direction === 'eastward') {
    const lightSeekTime = addHours(wakeTime, 1);
    activities.push(createActivity(
      tripId,
      'light_seek',
      lightSeekTime,
      120,
      'Get bright light exposure before your flight to continue advancing your body clock.'
    ));
  } else {
    const lightAvoidTime = wakeTime;
    activities.push(createActivity(
      tripId,
      'light_avoid',
      lightAvoidTime,
      120,
      'Avoid bright light this morning. Wear sunglasses before your flight.'
    ));
  }

  // Caffeine cutoff (earlier on travel day)
  const caffeineCutoffTime = setHours(dateStart, 14); // 2 PM
  activities.push(createActivity(
    tripId,
    'caffeine_cutoff',
    caffeineCutoffTime,
    0,
    'Stop caffeine early today to help you sleep on your new schedule.'
  ));

  activities.sort((a, b) =>
    new Date(a.scheduledTime).getTime() - new Date(b.scheduledTime).getTime()
  );

  return {
    date: format(date, 'yyyy-MM-dd'),
    dayNumber: 0,
    dayLabel: 'Travel Day',
    activities,
  };
}

/**
 * Generate schedule for days after arrival
 */
function generateArrivalDaySchedule(
  tripId: string,
  date: Date,
  dayNumber: number,
  dayIndex: number,
  direction: 'eastward' | 'westward',
  normalSleepHour: number,
  normalWakeHour: number,
  adjustmentRate: number,
  melatoninDosage: number,
  totalShift: number
): DaySchedule {
  const activities: ScheduledActivity[] = [];
  const dateStart = startOfDay(date);

  // After arrival, we want to converge toward destination time
  // The shift continues from where prep days left off
  const shiftHours = direction === 'eastward'
    ? -(dayIndex + 1) * adjustmentRate
    : (dayIndex + 1) * adjustmentRate;

  // Cap the shift at the total needed
  const cappedShift = direction === 'eastward'
    ? Math.max(shiftHours, -totalShift)
    : Math.min(shiftHours, totalShift);

  const adjustedSleepHour = (normalSleepHour + cappedShift + 24) % 24;
  const adjustedWakeHour = (normalWakeHour + cappedShift + 24) % 24;

  // Wake time
  const wakeTime = setHours(dateStart, adjustedWakeHour);
  activities.push(createActivity(
    tripId,
    'sleep_end',
    wakeTime,
    0,
    'Wake up at this time, even if you feel tired. Consistency helps your body adjust.'
  ));

  // Light exposure based on direction
  if (direction === 'eastward') {
    // Continue seeking morning light
    const lightSeekTime = addHours(wakeTime, 0.5);
    activities.push(createActivity(
      tripId,
      'light_seek',
      lightSeekTime,
      120,
      'Get outside and get bright light exposure. This is crucial for adjusting to your new timezone.'
    ));

    const lightAvoidTime = setHours(dateStart, (adjustedSleepHour - 3 + 24) % 24);
    activities.push(createActivity(
      tripId,
      'light_avoid',
      lightAvoidTime,
      180,
      'Start winding down. Dim the lights and avoid screens.'
    ));
  } else {
    // Continue avoiding morning light, seeking evening light
    const lightAvoidTime = wakeTime;
    activities.push(createActivity(
      tripId,
      'light_avoid',
      lightAvoidTime,
      120,
      'Avoid bright light this morning. Stay indoors or wear sunglasses outside.'
    ));

    const lightSeekTime = setHours(dateStart, (adjustedSleepHour - 4 + 24) % 24);
    activities.push(createActivity(
      tripId,
      'light_seek',
      lightSeekTime,
      120,
      'Get bright light exposure now. Go outside or use a light therapy lamp.'
    ));
  }

  // Caffeine cutoff
  const caffeineCutoffHour = (adjustedSleepHour - 7 + 24) % 24;
  const caffeineCutoffTime = setHours(dateStart, caffeineCutoffHour);
  activities.push(createActivity(
    tripId,
    'caffeine_cutoff',
    caffeineCutoffTime,
    0
  ));

  // Melatonin (continue for first few days after arrival)
  if (melatoninDosage > 0 && dayNumber <= 3) {
    const melatoninTime = addMinutes(setHours(dateStart, adjustedSleepHour), -30);
    activities.push(createActivity(
      tripId,
      'melatonin',
      melatoninTime,
      0,
      `Take ${melatoninDosage}mg melatonin. Continue using for the first few days at your destination.`
    ));
  }

  // Target bedtime
  const sleepTime = setHours(dateStart, adjustedSleepHour);
  activities.push(createActivity(
    tripId,
    'sleep_start',
    sleepTime,
    0,
    'Try to sleep at this time. Your body is adjusting - be patient with yourself.'
  ));

  activities.sort((a, b) =>
    new Date(a.scheduledTime).getTime() - new Date(b.scheduledTime).getTime()
  );

  return {
    date: format(date, 'yyyy-MM-dd'),
    dayNumber,
    dayLabel: dayNumber === 1
      ? 'Day 1 at destination'
      : `Day ${dayNumber} at destination`,
    activities,
  };
}

/**
 * Calculate the total timezone shift in hours
 */
export function calculateTimezoneShift(
  originUtcOffset: number,
  destinationUtcOffset: number
): number {
  // Offsets are in minutes, convert to hours
  return (destinationUtcOffset - originUtcOffset) / 60;
}

/**
 * Determine travel direction
 */
export function getTravelDirection(
  timezoneShiftHours: number
): 'eastward' | 'westward' | null {
  if (timezoneShiftHours === 0) return null;
  return timezoneShiftHours > 0 ? 'eastward' : 'westward';
}
