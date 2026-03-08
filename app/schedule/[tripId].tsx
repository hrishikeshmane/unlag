import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  SafeAreaView,
  Alert,
  Platform,
  FlatList,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { format, parseISO, isToday, isPast, isFuture, addDays, addHours, isSameDay } from 'date-fns';
import { Sun, MoonStar, BedDouble, AlarmClock, Coffee, Pill, Plane, PlaneTakeoff, PlaneLanding, Check, Trash2 } from 'lucide-react-native';
import type { LucideProps } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { useAudio } from '@/src/context/AudioContext';
import { useSchedule } from '@/src/hooks/useSchedule';
import { useTrips } from '@/src/hooks/useTrips';
import {
  ScheduledActivity,
  ActivityType,
  DaySchedule,
  getTripOrigin,
  getTripFinalDestination,
} from '@/src/types';
import { Button } from '@/src/components/ui/Button';
import { H2, H3, Body, Caption } from '@/src/components/ui/Typography';
import { ScheduleSkeleton } from '@/src/components/ui/Skeleton';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { FloatingPlayButton } from '@/src/components/sleep-sanctuary/FloatingPlayButton';
import { MiniPlayer } from '@/src/components/sleep-sanctuary/MiniPlayer';

const ACTIVITY_COLORS: Record<ActivityType, string> = {
  light_seek: '#FFB800',
  light_avoid: '#6B7280',
  sleep_start: '#6366F1',
  sleep_end: '#6366F1',
  caffeine_cutoff: '#8B4513',
  melatonin: '#9333EA',
  flight: '#3B82F6',
};

const ACTIVITY_ICONS: Record<ActivityType, React.ComponentType<LucideProps>> = {
  light_seek: Sun,
  light_avoid: MoonStar,
  sleep_start: BedDouble,
  sleep_end: AlarmClock,
  caffeine_cutoff: Coffee,
  melatonin: Pill,
  flight: Plane,
};

// Toggle to show all dates (including empty gap days) or only days with activities/flights
const SHOW_ALL_DATES = false;

export default function ScheduleView() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { colors } = useTheme();
  const { currentSound } = useAudio();
  const { trips, deleteTrip, getTripSummary } = useTrips();
  const {
    schedule,
    loading,
    error,
    getActivitiesWithStatus,
    getProgress,
    refresh,
  } = useSchedule(tripId);

  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

  const trip = trips.find((t) => t.id === tripId);
  const progress = getProgress();
  const tripSummary = trip ? getTripSummary(trip) : null;

  const getTimezoneInfo = useCallback((activity: ScheduledActivity) => {
    if (!schedule || !trip) return { shift: 0, originCode: '', destCode: '' };
    const legInfo = schedule.legs.find(l => l.legId === activity.legId);
    const leg = trip.legs?.find(l => l.id === activity.legId);
    const origin = getTripOrigin(trip);
    return {
      shift: legInfo?.timezoneShift ?? 0,
      originCode: origin?.code ?? '',
      destCode: leg?.arrivalAirport?.code ?? getTripFinalDestination(trip)?.code ?? '',
    };
  }, [schedule, trip]);

  // Filter days to only show relevant dates (up to a few days after final landing)
  // Also fill in any missing dates in the range so the day selector is continuous
  const relevantDays = useMemo(() => {
    if (!schedule) return [];

    const days = schedule.days;
    if (days.length === 0) return days;

    // Fill gaps: ensure every date from first to last is represented
    const firstDate = parseISO(days[0].date);
    const lastDate = parseISO(days[days.length - 1].date);
    const daysByDate = new Map(days.map(d => [d.date, d]));
    const firstFlightDate = trip?.legs?.[0]
      ? parseISO(trip.legs[0].departureDate)
      : firstDate;

    const filledDays: DaySchedule[] = [];
    let current = firstDate;
    while (current <= lastDate) {
      const dateStr = format(current, 'yyyy-MM-dd');
      const existing = daysByDate.get(dateStr);
      if (existing) {
        // Patch arrival info if missing (covers old schedules stored without it)
        if (trip?.legs) {
          const arrivalLeg = trip.legs.find(l =>
            isSameDay(current, parseISO(l.arrivalDate))
          );
          if (arrivalLeg) {
            existing.hasFlight = true;
            if (!existing.flightInfo) {
              existing.flightInfo = {
                legId: arrivalLeg.id,
                departureTime: isSameDay(current, parseISO(arrivalLeg.departureDate))
                  ? arrivalLeg.departureTime
                  : undefined,
                arrivalTime: arrivalLeg.arrivalTime,
                route: `${arrivalLeg.departureAirport.code} → ${arrivalLeg.arrivalAirport.code}`,
              };
            } else if (!existing.flightInfo.arrivalTime) {
              existing.flightInfo.arrivalTime = arrivalLeg.arrivalTime;
            }
            if (!existing.dayLabel.includes('Arrives') && !existing.dayLabel.includes('→')) {
              existing.dayLabel += ` - Arrives ${arrivalLeg.arrivalAirport.code}`;
            }
          }
        }
        filledDays.push(existing);
      } else {
        // Create a placeholder day for the gap
        const dayNumber = Math.round(
          (current.getTime() - firstFlightDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        let dayLabel = dayNumber < 0
          ? (Math.abs(dayNumber) === 1 ? '1 day before' : `${Math.abs(dayNumber)} days before`)
          : dayNumber === 0
            ? 'Departure Day'
            : `Day ${dayNumber}`;

        // Check if a flight arrives on this gap day
        let hasFlight = false;
        let flightInfo: DaySchedule['flightInfo'] = undefined;
        if (trip?.legs) {
          const arrivalLeg = trip.legs.find(l =>
            isSameDay(current, parseISO(l.arrivalDate))
          );
          if (arrivalLeg) {
            hasFlight = true;
            flightInfo = {
              legId: arrivalLeg.id,
              departureTime: isSameDay(current, parseISO(arrivalLeg.departureDate))
                ? arrivalLeg.departureTime
                : undefined,
              arrivalTime: arrivalLeg.arrivalTime,
              route: `${arrivalLeg.departureAirport.code} → ${arrivalLeg.arrivalAirport.code}`,
            };
            dayLabel += ` - Arrives ${arrivalLeg.arrivalAirport.code}`;
          }
        }

        filledDays.push({
          date: dateStr,
          dayNumber,
          dayLabel,
          activities: [],
          hasFlight,
          flightInfo,
        });
      }
      current = addDays(current, 1);
    }

    // Find the index of the last day with any flight (departure or arrival)
    let lastFlightIndex = -1;
    for (let i = filledDays.length - 1; i >= 0; i--) {
      if (filledDays[i].hasFlight || filledDays[i].flightInfo) {
        lastFlightIndex = i;
        break;
      }
    }

    // If no flight found, show all days
    if (lastFlightIndex === -1) return filledDays;

    // Show days up to 3 days after last flight (for adjustment), but not more
    const maxIndex = Math.min(lastFlightIndex + 3, filledDays.length - 1);
    const trimmed = filledDays.slice(0, maxIndex + 1);

    // Filter to only days with activities or flights (unless SHOW_ALL_DATES is on)
    if (!SHOW_ALL_DATES) {
      return trimmed.filter(d => d.activities.length > 0 || d.hasFlight);
    }
    return trimmed;
  }, [schedule, trip]);

  const selectedDay = relevantDays[selectedDayIndex] || null;
  const activitiesWithStatus = getActivitiesWithStatus(selectedDay);

  // Find today's index or first upcoming day - only run once when schedule loads
  useEffect(() => {
    if (!schedule) return;

    const days = relevantDays;
    if (days.length === 0) return;

    const todayIndex = days.findIndex((day) => isToday(parseISO(day.date)));
    if (todayIndex !== -1) {
      setSelectedDayIndex(todayIndex);
    } else {
      const futureIndex = days.findIndex((day) => isFuture(parseISO(day.date)));
      if (futureIndex !== -1) {
        setSelectedDayIndex(futureIndex);
      }
    }
  }, [schedule?.tripId]);

  const handleDeleteTrip = useCallback(async () => {
    const doDelete = async () => {
      await deleteTrip(tripId!);
      router.replace('/');
    };

    if (Platform.OS === 'web') {
      // Use window.confirm on web since Alert.alert doesn't work
      if (window.confirm('Are you sure you want to delete this trip and its schedule?')) {
        await doDelete();
      }
    } else {
      Alert.alert(
        'Delete Trip',
        'Are you sure you want to delete this trip and its schedule?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: doDelete,
          },
        ]
      );
    }
  }, [tripId, deleteTrip]);

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        {/* Header skeleton */}
        <View
          style={{
            paddingHorizontal: 24,
            paddingTop: 12,
            paddingBottom: 16,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <Pressable onPress={() => router.back()} style={{ paddingVertical: 4 }}>
              <Text style={{ color: colors.mutedForeground, fontSize: 16 }}>
                ← Back
              </Text>
            </Pressable>
          </View>
        </View>
        <ScheduleSkeleton />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        {/* Header */}
        <View
          style={{
            paddingHorizontal: 24,
            paddingTop: 12,
            paddingBottom: 16,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          }}
        >
          <Pressable onPress={() => router.back()} style={{ paddingVertical: 4 }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 16 }}>
              ← Back
            </Text>
          </Pressable>
        </View>
        <ErrorState
          title="Unable to load schedule"
          message={error || "We couldn't generate your schedule. Please try again."}
          onRetry={refresh}
        />
      </SafeAreaView>
    );
  }

  if (!schedule || !trip) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <H2 style={{ textAlign: 'center', marginBottom: 12 }}>
            Schedule not found
          </H2>
          <Body color="muted" style={{ textAlign: 'center', marginBottom: 24 }}>
            This trip may have been deleted.
          </Body>
          <Button title="Go Home" onPress={() => router.replace('/')} />
        </View>
      </SafeAreaView>
    );
  }

  const origin = getTripOrigin(trip);
  const destination = getTripFinalDestination(trip);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View
        style={{
          paddingHorizontal: 24,
          paddingTop: 12,
          paddingBottom: 16,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <Pressable onPress={() => router.back()} style={{ paddingVertical: 4 }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 16 }}>
              ← Back
            </Text>
          </Pressable>
          <Pressable onPress={handleDeleteTrip} style={{ paddingVertical: 4 }}>
            <Trash2 size={20} color="#EF4444" />
          </Pressable>
        </View>

        {/* Route */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Text
            style={{
              fontSize: 24,
              fontWeight: '700',
              color: colors.accent,
              letterSpacing: -0.5,
            }}
          >
            {origin.code}
          </Text>
          {tripSummary && tripSummary.legCount > 1 && (
            <>
              <Text
                style={{
                  fontSize: 14,
                  color: colors.mutedForeground,
                  marginHorizontal: 8,
                }}
              >
                ···
              </Text>
              <Text style={{ fontSize: 14, color: colors.mutedForeground }}>
                {tripSummary.legCount - 1} stop{tripSummary.legCount > 2 ? 's' : ''}
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  color: colors.mutedForeground,
                  marginHorizontal: 8,
                }}
              >
                ···
              </Text>
            </>
          )}
          {(!tripSummary || tripSummary.legCount === 1) && (
            <Text
              style={{
                fontSize: 16,
                color: colors.mutedForeground,
                marginHorizontal: 12,
              }}
            >
              →
            </Text>
          )}
          <Text
            style={{
              fontSize: 24,
              fontWeight: '700',
              color: colors.accent,
              letterSpacing: -0.5,
            }}
          >
            {destination.code}
          </Text>
        </View>

        {/* Multi-leg route preview */}
        {tripSummary && tripSummary.legCount > 1 && (
          <Text
            style={{
              fontSize: 12,
              color: colors.mutedForeground,
              marginBottom: 12,
            }}
          >
            {tripSummary.route}
          </Text>
        )}

        {/* Progress bar */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <View
            style={{
              flex: 1,
              height: 4,
              backgroundColor: colors.muted,
            }}
          >
            <View
              style={{
                height: 4,
                backgroundColor: colors.accent,
                width: `${progress.percentage}%`,
              }}
            />
          </View>
          <Caption color="muted">{progress.percentage}%</Caption>
        </View>
      </View>

      {/* Day Selector */}
      <View style={{ borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12 }}
        >
          {relevantDays.map((day, index) => {
            const isSelected = index === selectedDayIndex;
            const dayDate = parseISO(day.date);
            const isTodayDate = isToday(dayDate);
            const isPastDate = isPast(dayDate) && !isTodayDate;
            const isDeparture = !!day.flightInfo?.departureTime;
            const isArrival = !!day.flightInfo?.arrivalTime;
            const isSameDayFlight = isDeparture && isArrival;

            // Determine flight icon: Plane for same-day, PlaneTakeoff for departure only, PlaneLanding for arrival only
            const FlightIcon = isSameDayFlight ? Plane : isDeparture ? PlaneTakeoff : isArrival ? PlaneLanding : null;

            return (
              <Pressable
                key={day.date}
                onPress={() => setSelectedDayIndex(index)}
                style={{
                  minWidth: 52,
                  alignItems: 'center',
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  marginRight: 8,
                  borderWidth: isSelected ? 2 : 1,
                  borderColor: isSelected
                    ? colors.accent
                    : isTodayDate
                    ? colors.accent + '50'
                    : colors.border,
                  backgroundColor: isSelected ? colors.muted : 'transparent',
                  opacity: isPastDate ? 0.6 : 1,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '500',
                    color: isSelected ? colors.accent : colors.mutedForeground,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}
                >
                  {format(dayDate, 'EEE')}
                </Text>
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: '600',
                    color: isSelected ? colors.foreground : colors.mutedForeground,
                  }}
                >
                  {format(dayDate, 'd')}
                </Text>
                {/* Flight indicator below date */}
                {FlightIcon && (
                  <FlightIcon size={12} color={isSelected ? colors.accent : colors.mutedForeground} style={{ marginTop: 2 }} />
                )}
                {isTodayDate && !FlightIcon && (
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: colors.accent,
                      marginTop: 4,
                    }}
                  />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Day Label & Flight Info */}
      {selectedDay && (
        <View style={{ paddingHorizontal: 24, paddingTop: 14, paddingBottom: 4 }}>
          <Body style={{ fontWeight: '600' }}>{selectedDay.dayLabel}</Body>
          <Caption color="muted" style={{ marginTop: 2 }}>
            {format(parseISO(selectedDay.date), 'EEEE, MMMM d, yyyy')}
          </Caption>

          {/* Flight info banner */}
          {selectedDay.hasFlight && selectedDay.flightInfo && (
            <View
              style={{
                marginTop: 12,
                padding: 12,
                backgroundColor: colors.muted,
                borderLeftWidth: 3,
                borderLeftColor: ACTIVITY_COLORS.flight,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Plane size={16} color={colors.accent} />
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: colors.foreground,
                    }}
                  >
                    {selectedDay.flightInfo.route}
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: colors.mutedForeground,
                      marginTop: 2,
                    }}
                  >
                    {selectedDay.flightInfo.departureTime && (
                      <>Departs {selectedDay.flightInfo.departureTime}</>
                    )}
                    {selectedDay.flightInfo.departureTime && selectedDay.flightInfo.arrivalTime && ' • '}
                    {selectedDay.flightInfo.arrivalTime && (
                      <>Arrives {selectedDay.flightInfo.arrivalTime}</>
                    )}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>
      )}

      {/* Activities Timeline */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: currentSound ? 100 : 40 }}
        showsVerticalScrollIndicator={false}
      >
        {activitiesWithStatus.length === 0 ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <Body color="muted">No activities for this day</Body>
          </View>
        ) : (
          activitiesWithStatus.map((activity, index) => {
            const tzInfo = getTimezoneInfo(activity);
            return (
              <ActivityItem
                key={activity.id}
                activity={activity}
                isCompleted={activity.isCompleted}
                isLast={index === activitiesWithStatus.length - 1}
                colors={colors}
                timezoneShift={tzInfo.shift}
                originCode={tzInfo.originCode}
                destinationCode={tzInfo.destCode}
              />
            );
          })
        )}
      </ScrollView>

      {/* Mini Player - shows when audio is playing */}
      {currentSound && (
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }}>
          <MiniPlayer />
        </View>
      )}

      {/* Floating Play Button - shows when no audio playing */}
      {!currentSound && (
        <FloatingPlayButton
          style={{
            position: 'absolute',
            bottom: 24,
            right: 24,
          }}
        />
      )}
    </SafeAreaView>
  );
}

interface ActivityItemProps {
  activity: ScheduledActivity & { isCompleted: boolean };
  isCompleted: boolean;
  isLast: boolean;
  colors: any;
  timezoneShift: number;
  originCode: string;
  destinationCode: string;
}

// Memoized ActivityItem to prevent unnecessary re-renders
const ActivityItem = memo(function ActivityItem({
  activity,
  isCompleted,
  isLast,
  colors,
  timezoneShift,
  originCode,
  destinationCode,
}: ActivityItemProps) {
  const activityColor = ACTIVITY_COLORS[activity.type];
  const ActivityIcon = ACTIVITY_ICONS[activity.type];
  const activityTime = parseISO(activity.scheduledTime);
  const isOptional = activity.isOptional;

  return (
    <View style={{ flexDirection: 'row', marginTop: 8 }}>
      {/* Timeline */}
      <View style={{ width: 24, alignItems: 'center' }}>
        <View
          style={{
            width: 12,
            height: 12,
            borderRadius: 6,
            backgroundColor: isCompleted ? activityColor : 'transparent',
            borderWidth: 2,
            borderColor: activityColor,
          }}
        />
        {!isLast && (
          <View
            style={{
              width: 2,
              flex: 1,
              backgroundColor: colors.border,
              marginVertical: 4,
            }}
          />
        )}
      </View>

      {/* Content */}
      <View style={{ flex: 1, marginLeft: 16, paddingBottom: isLast ? 0 : 10 }}>
        {/* Time */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
          {timezoneShift !== 0 && (
            <>
              <Text style={{ fontSize: 11, color: colors.mutedForeground, fontWeight: '600' }}>
                {originCode}
              </Text>
              <Text style={{ fontSize: 12, color: colors.mutedForeground, marginLeft: 4 }}>
                {format(addHours(activityTime, -timezoneShift), 'h:mm a')}
              </Text>
              <Text style={{ fontSize: 12, color: colors.mutedForeground, marginHorizontal: 6 }}>
                /
              </Text>
              <Text style={{ fontSize: 11, color: colors.mutedForeground, fontWeight: '600', marginRight: 4 }}>
                {destinationCode}
              </Text>
            </>
          )}
          <Text style={{
            fontSize: timezoneShift !== 0 ? 12 : 14,
            fontWeight: '600',
            color: timezoneShift !== 0 ? colors.mutedForeground : activityColor,
          }}>
            {format(activityTime, 'h:mm a')}
          </Text>
          {activity.duration > 0 && (
            <Text style={{ fontSize: 14, color: colors.mutedForeground, marginLeft: 4 }}>
              · {activity.duration >= 60 ? `${Math.round(activity.duration / 60)}h` : `${activity.duration}m`}
            </Text>
          )}
          {isOptional && (
            <View
              style={{
                marginLeft: 8,
                paddingHorizontal: 6,
                paddingVertical: 2,
                backgroundColor: colors.muted,
                borderRadius: 4,
              }}
            >
              <Text style={{ fontSize: 10, color: colors.mutedForeground }}>OPTIONAL</Text>
            </View>
          )}
        </View>

        {/* Card */}
        <View
          style={{
            borderWidth: 1,
            borderColor: isCompleted ? colors.border : activityColor,
            borderLeftWidth: 3,
            borderLeftColor: activityColor,
            padding: 12,
            opacity: isCompleted ? 0.6 : isOptional ? 0.8 : 1,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
            <ActivityIcon size={20} color={isCompleted ? colors.mutedForeground : activityColor} style={{ marginRight: 8 }} />
            <Text
              style={{
                fontSize: 16,
                fontWeight: '600',
                color: isCompleted ? colors.mutedForeground : colors.foreground,
                flex: 1,
                textDecorationLine: isCompleted ? 'line-through' : 'none',
              }}
            >
              {activity.title}
            </Text>
            {isCompleted && (
              <Check size={14} color={colors.mutedForeground} />
            )}
          </View>
          <Text
            style={{
              fontSize: 14,
              color: colors.mutedForeground,
              lineHeight: 20,
            }}
          >
            {activity.description}
          </Text>

          {/* Sleep Session Button - shows on sleep_start activities when not completed */}
          {activity.type === 'sleep_start' && !isCompleted && (
            <Pressable
              onPress={() => router.push('/sleep-sanctuary')}
              style={({ pressed }) => ({
                marginTop: 12,
                backgroundColor: colors.accent,
                paddingVertical: 12,
                alignItems: 'center',
                opacity: pressed ? 0.8 : 1,
                transform: [{ translateY: pressed ? 1 : 0 }],
              })}
            >
              <Text
                style={{
                  color: colors.accentForeground,
                  fontSize: 14,
                  fontWeight: '600',
                  textTransform: 'uppercase',
                  letterSpacing: 1,
                }}
              >
                Start Sleep Session
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
});
