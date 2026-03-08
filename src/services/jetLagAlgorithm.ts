import * as Crypto from 'expo-crypto';
import {
  format,
  addDays,
  addHours,
  addMinutes,
  setHours,
  setMinutes,
  parseISO,
  startOfDay,
  differenceInHours,
  isSameDay,
  isWithinInterval,
} from 'date-fns';
import {
  JetLagParameters,
  LegParameters,
  FlightLeg,
  Schedule,
  DaySchedule,
  ScheduledActivity,
  ActivityType,
  LegScheduleInfo,
  AlgorithmMode,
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
  flight: {
    title: 'Flight',
    description: 'Your flight is scheduled during this time.',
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
  legId: string | undefined,
  type: ActivityType,
  scheduledTime: Date,
  duration: number = 0,
  options?: {
    customDescription?: string;
    isBufferPeriod?: boolean;
    isOptional?: boolean;
  }
): ScheduledActivity {
  const template = ACTIVITY_TEMPLATES[type];
  return {
    id: `${tripId}-${Crypto.randomUUID().slice(0, 8)}`,
    tripId,
    legId,
    type,
    title: template.title,
    description: options?.customDescription || template.description,
    scheduledTime: scheduledTime.toISOString(),
    duration,
    completed: false,
    isBufferPeriod: options?.isBufferPeriod,
    isOptional: options?.isOptional,
  };
}

/**
 * Calculate timezone shift between two airports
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

/**
 * Get leg timezone info
 */
function getLegTimezoneInfo(leg: FlightLeg): {
  shiftHours: number;
  direction: 'eastward' | 'westward' | null;
} {
  const shiftHours = calculateTimezoneShift(
    leg.departureAirport.utcOffset,
    leg.arrivalAirport.utcOffset
  );
  return {
    shiftHours,
    direction: getTravelDirection(shiftHours),
  };
}

/**
 * Get flight datetime from leg
 */
function getFlightDeparture(leg: FlightLeg): Date {
  return parseTimeToDate(parseISO(leg.departureDate), leg.departureTime);
}

function getFlightArrival(leg: FlightLeg): Date {
  return parseTimeToDate(parseISO(leg.arrivalDate), leg.arrivalTime);
}

/**
 * Check if a time falls within a buffer period
 */
function isInBufferPeriod(
  time: Date,
  legs: FlightLeg[],
  preFlightBuffer: number,
  postFlightBuffer: number
): boolean {
  for (const leg of legs) {
    const departure = getFlightDeparture(leg);
    const arrival = getFlightArrival(leg);

    const bufferStart = addHours(departure, -preFlightBuffer);
    const bufferEnd = addHours(arrival, postFlightBuffer);

    if (time >= bufferStart && time <= bufferEnd) {
      return true;
    }
  }
  return false;
}

/**
 * Generate the jet lag adjustment schedule for multi-leg trips
 */
export function generateSchedule(params: JetLagParameters): Schedule {
  const {
    tripId,
    legs,
    algorithmMode,
    prepDays,
    userSleepTime,
    userWakeTime,
    includeMelatonin,
    melatoninDosage,
    preFlightBuffer,
    postFlightBuffer,
  } = params;

  // Calculate leg info
  const legInfos: LegScheduleInfo[] = legs.map((leg) => {
    const { shiftHours, direction } = getLegTimezoneInfo(leg);
    return {
      legId: leg.id,
      timezoneShift: shiftHours,
      direction,
      stopType: leg.stopType,
    };
  });

  // Determine which legs to optimize for based on algorithm mode
  const targetLegs = getTargetLegs(legs, algorithmMode);

  // Calculate total adjustment needed
  const totalShift = calculateTotalShift(legs, algorithmMode);
  const absShift = Math.abs(totalShift);
  const adjustmentRate = 1; // 1 hour per day
  const totalAdjustmentDays = Math.ceil(absShift / adjustmentRate);

  // Get first leg departure for prep day calculations
  const firstLegDeparture = getFlightDeparture(legs[0]);
  const lastLegArrival = getFlightArrival(legs[legs.length - 1]);

  // Determine primary direction based on total shift
  const primaryDirection = getTravelDirection(totalShift);

  // Parse user's normal sleep/wake times
  const normalSleepHour = parseInt(userSleepTime.split(':')[0]);
  const normalWakeHour = parseInt(userWakeTime.split(':')[0]);

  const days: DaySchedule[] = [];
  const allActivities: ScheduledActivity[] = [];

  // Generate prep days (before first flight)
  for (let d = prepDays; d >= 1; d--) {
    const date = addDays(firstLegDeparture, -d);
    const dayIndex = prepDays - d;

    const activities = generatePrepDayActivities(
      tripId,
      legs[0].id,
      date,
      dayIndex,
      primaryDirection,
      normalSleepHour,
      normalWakeHour,
      adjustmentRate,
      includeMelatonin ? melatoninDosage : 0
    );

    allActivities.push(...activities);
  }

  // Generate activities for each leg and stay period
  let currentDate = startOfDay(firstLegDeparture);
  let cumulativeShift = 0;

  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i];
    const legInfo = legInfos[i];
    const departure = getFlightDeparture(leg);
    const arrival = getFlightArrival(leg);

    // Add flight activity
    const flightDuration = Math.round(differenceInHours(arrival, departure));
    allActivities.push(createActivity(
      tripId,
      leg.id,
      'flight',
      departure,
      flightDuration * 60, // Convert to minutes
      {
        customDescription: `${leg.departureAirport.code} → ${leg.arrivalAirport.code}`,
      }
    ));

    // Update cumulative shift
    cumulativeShift += legInfo.timezoneShift;

    // Generate post-arrival activities
    if (leg.stopType === 'stay' || i === legs.length - 1) {
      // Determine stay duration
      const stayDuration = leg.stopType === 'stay' && i < legs.length - 1
        ? leg.stayDuration || 1
        : Math.max(1, totalAdjustmentDays - prepDays);

      // Generate activities for each day at this destination
      for (let d = 0; d < stayDuration; d++) {
        const stayDate = addDays(arrival, d);

        // Skip if we already have activities for this day from departure
        const direction = algorithmMode === 'cumulative'
          ? getTravelDirection(cumulativeShift)
          : legInfo.direction;

        const activities = generateStayDayActivities(
          tripId,
          leg.id,
          stayDate,
          d,
          direction,
          normalSleepHour,
          normalWakeHour,
          adjustmentRate,
          includeMelatonin ? melatoninDosage : 0,
          Math.abs(algorithmMode === 'cumulative' ? cumulativeShift : legInfo.timezoneShift),
          leg,
          d === 0, // isArrivalDay
          preFlightBuffer,
          postFlightBuffer,
          legs
        );

        allActivities.push(...activities);
      }
    } else if (leg.stopType === 'layover') {
      // For layovers, generate minimal activities (just rest)
      const layoverActivities = generateLayoverActivities(
        tripId,
        leg.id,
        arrival,
        legs[i + 1] ? getFlightDeparture(legs[i + 1]) : arrival,
        leg
      );
      allActivities.push(...layoverActivities);
    }
  }

  // Mark activities in buffer periods as optional
  allActivities.forEach((activity) => {
    const activityTime = parseISO(activity.scheduledTime);
    if (
      activity.type !== 'flight' &&
      isInBufferPeriod(activityTime, legs, preFlightBuffer, postFlightBuffer)
    ) {
      activity.isBufferPeriod = true;
      activity.isOptional = true;
      activity.description += ' (Optional during travel buffer)';
    }
  });

  // Group activities into days
  const activityDays = groupActivitiesByDay(allActivities, legs);

  return {
    tripId,
    legs: legInfos,
    totalAdjustmentDays,
    days: activityDays,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Determine which legs to optimize for based on algorithm mode
 */
function getTargetLegs(legs: FlightLeg[], mode: AlgorithmMode): FlightLeg[] {
  switch (mode) {
    case 'final-destination':
      // Only optimize for the final destination
      return [legs[legs.length - 1]];

    case 'per-leg':
      // Optimize for each leg independently
      return legs;

    case 'cumulative':
    default:
      // Track cumulative shift across all legs
      return legs;
  }
}

/**
 * Calculate total timezone shift based on algorithm mode
 */
function calculateTotalShift(legs: FlightLeg[], mode: AlgorithmMode): number {
  switch (mode) {
    case 'final-destination': {
      // Shift from origin to final destination
      const first = legs[0];
      const last = legs[legs.length - 1];
      return calculateTimezoneShift(
        first.departureAirport.utcOffset,
        last.arrivalAirport.utcOffset
      );
    }

    case 'per-leg': {
      // Maximum single-leg shift
      let maxShift = 0;
      for (const leg of legs) {
        const shift = calculateTimezoneShift(
          leg.departureAirport.utcOffset,
          leg.arrivalAirport.utcOffset
        );
        if (Math.abs(shift) > Math.abs(maxShift)) {
          maxShift = shift;
        }
      }
      return maxShift;
    }

    case 'cumulative':
    default: {
      // Sum of all shifts
      return legs.reduce((total, leg) => {
        return total + calculateTimezoneShift(
          leg.departureAirport.utcOffset,
          leg.arrivalAirport.utcOffset
        );
      }, 0);
    }
  }
}

/**
 * Generate activities for a prep day
 */
function generatePrepDayActivities(
  tripId: string,
  legId: string,
  date: Date,
  dayIndex: number,
  direction: 'eastward' | 'westward' | null,
  normalSleepHour: number,
  normalWakeHour: number,
  adjustmentRate: number,
  melatoninDosage: number
): ScheduledActivity[] {
  const activities: ScheduledActivity[] = [];
  const dateStart = startOfDay(date);

  if (!direction) return activities;

  // Calculate shift for this day
  const shiftHours = direction === 'eastward'
    ? -(dayIndex + 1) * adjustmentRate
    : (dayIndex + 1) * adjustmentRate;

  const adjustedSleepHour = (normalSleepHour + shiftHours + 24) % 24;
  const adjustedWakeHour = (normalWakeHour + shiftHours + 24) % 24;

  // Light exposure
  if (direction === 'eastward') {
    activities.push(createActivity(
      tripId,
      legId,
      'light_seek',
      setHours(dateStart, adjustedWakeHour),
      120,
      { customDescription: 'Get bright light exposure in the morning to advance your body clock.' }
    ));

    activities.push(createActivity(
      tripId,
      legId,
      'light_avoid',
      setHours(dateStart, (adjustedSleepHour - 3 + 24) % 24),
      180,
      { customDescription: 'Avoid bright light in the evening. Dim lights and minimize screens.' }
    ));
  } else {
    activities.push(createActivity(
      tripId,
      legId,
      'light_avoid',
      setHours(dateStart, adjustedWakeHour),
      120,
      { customDescription: 'Avoid bright light in the morning. Wear sunglasses if you go outside.' }
    ));

    activities.push(createActivity(
      tripId,
      legId,
      'light_seek',
      setHours(dateStart, (adjustedSleepHour - 4 + 24) % 24),
      120,
      { customDescription: 'Get bright light exposure in the evening to delay your body clock.' }
    ));
  }

  // Caffeine cutoff
  activities.push(createActivity(
    tripId,
    legId,
    'caffeine_cutoff',
    setHours(dateStart, (adjustedSleepHour - 7 + 24) % 24),
    0
  ));

  // Melatonin
  if (melatoninDosage > 0) {
    activities.push(createActivity(
      tripId,
      legId,
      'melatonin',
      addMinutes(setHours(dateStart, adjustedSleepHour), -30),
      0,
      { customDescription: `Take ${melatoninDosage}mg melatonin to help shift your body clock.` }
    ));
  }

  // Sleep times
  activities.push(createActivity(
    tripId,
    legId,
    'sleep_start',
    setHours(dateStart, adjustedSleepHour),
    0
  ));

  let wakeDate = dateStart;
  if (adjustedWakeHour < adjustedSleepHour) {
    wakeDate = addDays(dateStart, 1);
  }
  activities.push(createActivity(
    tripId,
    legId,
    'sleep_end',
    setHours(wakeDate, adjustedWakeHour),
    0
  ));

  return activities;
}

/**
 * Generate activities for a day at a destination
 */
function generateStayDayActivities(
  tripId: string,
  legId: string,
  date: Date,
  dayAtDestination: number,
  direction: 'eastward' | 'westward' | null,
  normalSleepHour: number,
  normalWakeHour: number,
  adjustmentRate: number,
  melatoninDosage: number,
  totalShift: number,
  leg: FlightLeg,
  isArrivalDay: boolean,
  preFlightBuffer: number,
  postFlightBuffer: number,
  allLegs: FlightLeg[]
): ScheduledActivity[] {
  const activities: ScheduledActivity[] = [];
  const dateStart = startOfDay(date);

  if (!direction) return activities;

  // Calculate how much we've adjusted by this day
  const daysAdjusted = dayAtDestination;
  const remainingShift = Math.max(0, totalShift - daysAdjusted * adjustmentRate);

  // Target times are destination-local
  const shiftHours = direction === 'eastward'
    ? -remainingShift
    : remainingShift;

  // Gradually move toward normal destination time
  const adjustedSleepHour = (normalSleepHour + Math.round(shiftHours) + 24) % 24;
  const adjustedWakeHour = (normalWakeHour + Math.round(shiftHours) + 24) % 24;

  // Wake time
  activities.push(createActivity(
    tripId,
    legId,
    'sleep_end',
    setHours(dateStart, adjustedWakeHour),
    0,
    {
      customDescription: isArrivalDay
        ? 'Wake up and start adjusting to local time. Even if tired, try to stay active.'
        : 'Wake up at this time to continue adjusting your rhythm.',
    }
  ));

  // Light exposure based on direction
  if (direction === 'eastward') {
    activities.push(createActivity(
      tripId,
      legId,
      'light_seek',
      addHours(setHours(dateStart, adjustedWakeHour), 0.5),
      120,
      { customDescription: 'Get bright light exposure to continue advancing your body clock.' }
    ));

    activities.push(createActivity(
      tripId,
      legId,
      'light_avoid',
      setHours(dateStart, (adjustedSleepHour - 3 + 24) % 24),
      180,
      { customDescription: 'Start winding down. Dim the lights and avoid screens.' }
    ));
  } else {
    activities.push(createActivity(
      tripId,
      legId,
      'light_avoid',
      setHours(dateStart, adjustedWakeHour),
      120,
      { customDescription: 'Avoid bright light this morning. Stay indoors or wear sunglasses.' }
    ));

    activities.push(createActivity(
      tripId,
      legId,
      'light_seek',
      setHours(dateStart, (adjustedSleepHour - 4 + 24) % 24),
      120,
      { customDescription: 'Get bright light exposure now to delay your body clock.' }
    ));
  }

  // Caffeine cutoff
  activities.push(createActivity(
    tripId,
    legId,
    'caffeine_cutoff',
    setHours(dateStart, (adjustedSleepHour - 7 + 24) % 24),
    0
  ));

  // Melatonin (continue for first few days)
  if (melatoninDosage > 0 && dayAtDestination <= 3) {
    activities.push(createActivity(
      tripId,
      legId,
      'melatonin',
      addMinutes(setHours(dateStart, adjustedSleepHour), -30),
      0,
      { customDescription: `Take ${melatoninDosage}mg melatonin to help with sleep.` }
    ));
  }

  // Bedtime
  activities.push(createActivity(
    tripId,
    legId,
    'sleep_start',
    setHours(dateStart, adjustedSleepHour),
    0,
    {
      customDescription: isArrivalDay
        ? 'Try to sleep at local bedtime. Your body is adjusting - be patient.'
        : 'Target bedtime. Stick to this schedule for best results.',
    }
  ));

  return activities;
}

/**
 * Generate minimal activities for layover periods
 */
function generateLayoverActivities(
  tripId: string,
  legId: string,
  arrival: Date,
  nextDeparture: Date,
  leg: FlightLeg
): ScheduledActivity[] {
  const activities: ScheduledActivity[] = [];

  // During layovers, just add a rest period note
  const layoverHours = Math.round(differenceInHours(nextDeparture, arrival));

  if (layoverHours >= 2) {
    activities.push(createActivity(
      tripId,
      legId,
      'light_avoid',
      addHours(arrival, 1),
      Math.min(layoverHours - 2, 4) * 60,
      {
        customDescription: `Layover at ${leg.arrivalAirport.code}. Rest if possible, stay hydrated.`,
        isBufferPeriod: true,
        isOptional: true,
      }
    ));
  }

  return activities;
}

/**
 * Group activities into day schedules
 */
function groupActivitiesByDay(
  activities: ScheduledActivity[],
  legs: FlightLeg[]
): DaySchedule[] {
  // Get all unique dates
  const dateMap = new Map<string, ScheduledActivity[]>();

  for (const activity of activities) {
    const dateKey = format(parseISO(activity.scheduledTime), 'yyyy-MM-dd');
    if (!dateMap.has(dateKey)) {
      dateMap.set(dateKey, []);
    }
    dateMap.get(dateKey)!.push(activity);
  }

  // Fill in any missing dates in the range so the day selector is continuous
  const allDateKeys = Array.from(dateMap.keys()).sort();
  if (allDateKeys.length >= 2) {
    let current = parseISO(allDateKeys[0]);
    const last = parseISO(allDateKeys[allDateKeys.length - 1]);
    while (current <= last) {
      const key = format(current, 'yyyy-MM-dd');
      if (!dateMap.has(key)) {
        dateMap.set(key, []);
      }
      current = addDays(current, 1);
    }
  }

  // Sort dates and create day schedules
  const sortedDates = Array.from(dateMap.keys()).sort();
  const firstFlightDate = parseISO(legs[0].departureDate);

  return sortedDates.map((dateStr) => {
    const date = parseISO(dateStr);
    const dayActivities = dateMap.get(dateStr)!;

    // Sort activities by time
    dayActivities.sort((a, b) =>
      parseISO(a.scheduledTime).getTime() - parseISO(b.scheduledTime).getTime()
    );

    // Calculate day number relative to first flight
    const dayNumber = Math.round(
      (date.getTime() - firstFlightDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    // Check if there's a flight on this day
    const flightActivity = dayActivities.find((a) => a.type === 'flight');
    const flightLeg = flightActivity
      ? legs.find((l) => l.id === flightActivity.legId)
      : undefined;

    // Also check if any leg arrives on this day (flight activity is on departure day)
    const arrivalLeg = !flightLeg
      ? legs.find((l) => isSameDay(date, parseISO(l.arrivalDate)))
      : undefined;
    const relevantLeg = flightLeg || arrivalLeg;

    // Generate day label
    let dayLabel: string;
    if (dayNumber < 0) {
      dayLabel = Math.abs(dayNumber) === 1
        ? '1 day before'
        : `${Math.abs(dayNumber)} days before`;
    } else if (dayNumber === 0) {
      dayLabel = 'Departure Day';
    } else {
      dayLabel = `Day ${dayNumber}`;
    }

    // Add destination info if available
    if (flightActivity && flightLeg) {
      dayLabel += ` - ${flightLeg.departureAirport.code} → ${flightLeg.arrivalAirport.code}`;
    } else if (arrivalLeg) {
      dayLabel += ` - Arrives ${arrivalLeg.arrivalAirport.code}`;
    }

    return {
      date: dateStr,
      dayNumber,
      dayLabel,
      activities: dayActivities,
      hasFlight: !!flightActivity || !!arrivalLeg,
      flightInfo: relevantLeg
        ? {
            legId: relevantLeg.id,
            departureTime: isSameDay(date, parseISO(relevantLeg.departureDate))
              ? relevantLeg.departureTime
              : undefined,
            arrivalTime: isSameDay(date, parseISO(relevantLeg.arrivalDate))
              ? relevantLeg.arrivalTime
              : undefined,
            route: `${relevantLeg.departureAirport.code} → ${relevantLeg.arrivalAirport.code}`,
          }
        : undefined,
    };
  });
}
