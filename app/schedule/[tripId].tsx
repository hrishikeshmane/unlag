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
import { format, parseISO, isToday, isPast, isFuture } from 'date-fns';
import { useTheme } from '@/src/context/ThemeContext';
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

const ACTIVITY_COLORS: Record<ActivityType, string> = {
  light_seek: '#FFB800',
  light_avoid: '#6B7280',
  sleep_start: '#6366F1',
  sleep_end: '#6366F1',
  caffeine_cutoff: '#8B4513',
  melatonin: '#9333EA',
  flight: '#3B82F6',
};

const ACTIVITY_ICONS: Record<ActivityType, string> = {
  light_seek: '☀️',
  light_avoid: '🌙',
  sleep_start: '😴',
  sleep_end: '⏰',
  caffeine_cutoff: '☕',
  melatonin: '💊',
  flight: '✈️',
};

export default function ScheduleView() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { colors } = useTheme();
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

  // Filter days to only show relevant dates (up to a few days after final landing)
  const relevantDays = useMemo(() => {
    if (!schedule) return [];

    const days = schedule.days;
    // Find the index of the last day with a flight arrival
    let lastLandingIndex = -1;
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].flightInfo?.arrivalTime) {
        lastLandingIndex = i;
        break;
      }
    }

    // If no landing found, show all days
    if (lastLandingIndex === -1) return days;

    // Show days up to 3 days after landing (for adjustment), but not more
    const maxIndex = Math.min(lastLandingIndex + 3, days.length - 1);
    return days.slice(0, maxIndex + 1);
  }, [schedule]);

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
            <Text style={{ color: '#EF4444', fontSize: 14 }}>Delete</Text>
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

            // Determine flight emoji: ✈️ for same-day, 🛫 for departure only, 🛬 for arrival only
            const flightEmoji = isSameDayFlight ? '✈️' : isDeparture ? '🛫' : isArrival ? '🛬' : null;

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
                {flightEmoji && (
                  <Text style={{ fontSize: 12, marginTop: 2 }}>{flightEmoji}</Text>
                )}
                {isTodayDate && !flightEmoji && (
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
        <View style={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: 8 }}>
          <H3>{selectedDay.dayLabel}</H3>
          <Caption color="muted" style={{ marginTop: 4 }}>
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
                <Text style={{ fontSize: 16 }}>✈️</Text>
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
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {activitiesWithStatus.length === 0 ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <Body color="muted">No activities for this day</Body>
          </View>
        ) : (
          activitiesWithStatus.map((activity, index) => (
            <ActivityItem
              key={activity.id}
              activity={activity}
              isCompleted={activity.isCompleted}
              isLast={index === activitiesWithStatus.length - 1}
              colors={colors}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

interface ActivityItemProps {
  activity: ScheduledActivity & { isCompleted: boolean };
  isCompleted: boolean;
  isLast: boolean;
  colors: any;
}

// Memoized ActivityItem to prevent unnecessary re-renders
const ActivityItem = memo(function ActivityItem({
  activity,
  isCompleted,
  isLast,
  colors,
}: ActivityItemProps) {
  const activityColor = ACTIVITY_COLORS[activity.type];
  const activityIcon = ACTIVITY_ICONS[activity.type];
  const activityTime = parseISO(activity.scheduledTime);
  const isOptional = activity.isOptional;

  return (
    <View style={{ flexDirection: 'row', marginTop: 16 }}>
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
      <View style={{ flex: 1, marginLeft: 16, paddingBottom: isLast ? 0 : 16 }}>
        {/* Time */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          <Text
            style={{
              fontSize: 14,
              fontWeight: '600',
              color: activityColor,
            }}
          >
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
            padding: 16,
            opacity: isCompleted ? 0.6 : isOptional ? 0.8 : 1,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ fontSize: 20, marginRight: 8 }}>{activityIcon}</Text>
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
              <Text style={{ fontSize: 14, color: colors.mutedForeground }}>✓</Text>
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
        </View>
      </View>
    </View>
  );
});
