import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  SafeAreaView,
  FlatList,
  Dimensions,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { format, parseISO, isToday, isPast, isFuture } from 'date-fns';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { useTheme } from '@/src/context/ThemeContext';
import { useSchedule } from '@/src/hooks/useSchedule';
import { useTrips } from '@/src/hooks/useTrips';
import { ScheduledActivity, ActivityType, DaySchedule } from '@/src/types';
import { Button } from '@/src/components/ui/Button';
import { Typography, H1, H2, H3, Body, Caption } from '@/src/components/ui/Typography';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const ACTIVITY_COLORS: Record<ActivityType, string> = {
  light_seek: '#FFB800',
  light_avoid: '#6B7280',
  sleep_start: '#6366F1',
  sleep_end: '#6366F1',
  caffeine_cutoff: '#8B4513',
  melatonin: '#9333EA',
};

const ACTIVITY_ICONS: Record<ActivityType, string> = {
  light_seek: '☀️',
  light_avoid: '🌙',
  sleep_start: '😴',
  sleep_end: '⏰',
  caffeine_cutoff: '☕',
  melatonin: '💊',
};

export default function ScheduleView() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { colors } = useTheme();
  const { trips, deleteTrip } = useTrips();
  const {
    schedule,
    loading,
    markActivityComplete,
    isActivityCompleted,
    getActivitiesWithStatus,
    getProgress,
  } = useSchedule(tripId);

  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

  const trip = trips.find((t) => t.id === tripId);
  const progress = getProgress();

  // Find today's index or first upcoming day
  useEffect(() => {
    if (schedule) {
      const todayIndex = schedule.days.findIndex((day) =>
        isToday(parseISO(day.date))
      );
      if (todayIndex !== -1) {
        setSelectedDayIndex(todayIndex);
      } else {
        // Find first future day
        const futureIndex = schedule.days.findIndex((day) =>
          isFuture(parseISO(day.date))
        );
        if (futureIndex !== -1) {
          setSelectedDayIndex(futureIndex);
        }
      }
    }
  }, [schedule]);

  const selectedDay = schedule?.days[selectedDayIndex] || null;
  const activitiesWithStatus = getActivitiesWithStatus(selectedDay);

  const handleMarkComplete = useCallback(
    async (activityId: string) => {
      await markActivityComplete(activityId);
    },
    [markActivityComplete]
  );

  const handleDeleteTrip = useCallback(() => {
    Alert.alert(
      'Delete Trip',
      'Are you sure you want to delete this trip and its schedule?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteTrip(tripId!);
            router.replace('/');
          },
        },
      ]
    );
  }, [tripId, deleteTrip]);

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Body color="muted">Loading schedule...</Body>
        </View>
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
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <Text
            style={{
              fontSize: 24,
              fontWeight: '700',
              color: colors.accent,
              letterSpacing: -0.5,
            }}
          >
            {trip.departureAirport.code}
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: colors.mutedForeground,
              marginHorizontal: 12,
            }}
          >
            →
          </Text>
          <Text
            style={{
              fontSize: 24,
              fontWeight: '700',
              color: colors.accent,
              letterSpacing: -0.5,
            }}
          >
            {trip.arrivalAirport.code}
          </Text>
        </View>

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
          {schedule.days.map((day, index) => {
            const isSelected = index === selectedDayIndex;
            const dayDate = parseISO(day.date);
            const isTodayDate = isToday(dayDate);
            const isPastDate = isPast(dayDate) && !isTodayDate;

            return (
              <Pressable
                key={day.date}
                onPress={() => setSelectedDayIndex(index)}
                style={{
                  paddingHorizontal: 16,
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
                    marginBottom: 2,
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
                {isTodayDate && (
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: colors.accent,
                      alignSelf: 'center',
                      marginTop: 4,
                    }}
                  />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Day Label */}
      {selectedDay && (
        <View style={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: 8 }}>
          <H3>{selectedDay.dayLabel}</H3>
          <Caption color="muted" style={{ marginTop: 4 }}>
            {format(parseISO(selectedDay.date), 'EEEE, MMMM d, yyyy')}
          </Caption>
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
              onMarkComplete={handleMarkComplete}
              colors={colors}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

interface ActivityItemProps {
  activity: ScheduledActivity;
  isCompleted: boolean;
  isLast: boolean;
  onMarkComplete: (id: string) => void;
  colors: any;
}

function ActivityItem({
  activity,
  isCompleted,
  isLast,
  onMarkComplete,
  colors,
}: ActivityItemProps) {
  const activityColor = ACTIVITY_COLORS[activity.type];
  const activityIcon = ACTIVITY_ICONS[activity.type];
  const activityTime = parseISO(activity.scheduledTime);
  const isPastActivity = isPast(activityTime);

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
        <Text
          style={{
            fontSize: 14,
            fontWeight: '600',
            color: activityColor,
            marginBottom: 6,
          }}
        >
          {format(activityTime, 'h:mm a')}
          {activity.duration > 0 && (
            <Text style={{ fontWeight: '400', color: colors.mutedForeground }}>
              {' '}
              · {activity.duration} min
            </Text>
          )}
        </Text>

        {/* Card */}
        <Pressable
          onPress={() => !isCompleted && onMarkComplete(activity.id)}
          disabled={isCompleted}
          style={({ pressed }) => [
            {
              borderWidth: 1,
              borderColor: isCompleted ? colors.border : activityColor,
              borderLeftWidth: 3,
              borderLeftColor: activityColor,
              padding: 16,
              backgroundColor: pressed && !isCompleted ? colors.muted : 'transparent',
              opacity: isCompleted ? 0.6 : 1,
            },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ fontSize: 20, marginRight: 8 }}>{activityIcon}</Text>
            <Text
              style={{
                fontSize: 16,
                fontWeight: '600',
                color: colors.foreground,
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
          {!isCompleted && isPastActivity && (
            <Text
              style={{
                fontSize: 12,
                color: colors.accent,
                marginTop: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              Tap to mark complete
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}
