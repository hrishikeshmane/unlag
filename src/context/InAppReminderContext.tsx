import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { View, Text, Pressable, Animated } from 'react-native';
import { useTrips } from '@/src/hooks/useTrips';
import { useSchedule } from '@/src/hooks/useSchedule';
import { useTheme } from './ThemeContext';
import { ScheduledActivity, getTripOrigin, getTripFinalDestination } from '@/src/types';

interface InAppReminder {
  id: string;
  activity: ScheduledActivity;
  tripName: string;
  showTime: number;
}

interface InAppReminderContextType {
  currentReminder: InAppReminder | null;
  dismissReminder: () => void;
  snoozeReminder: (minutes: number) => void;
}

const InAppReminderContext = createContext<InAppReminderContextType | undefined>(undefined);

export function useInAppReminders() {
  const context = useContext(InAppReminderContext);
  if (!context) {
    throw new Error('useInAppReminders must be used within InAppReminderProvider');
  }
  return context;
}

interface InAppReminderProviderProps {
  children: ReactNode;
  enabled?: boolean;
}

export function InAppReminderProvider({ children, enabled = true }: InAppReminderProviderProps) {
  const [currentReminder, setCurrentReminder] = useState<InAppReminder | null>(null);
  const [dismissedReminders, setDismissedReminders] = useState<Set<string>>(new Set());
  const [snoozedReminders, setSnoozedReminders] = useState<Map<string, number>>(new Map());
  const { trips } = useTrips();
  const { colors } = useTheme();
  const fadeAnim = new Animated.Value(0);

  // Check for upcoming activities every minute
  useEffect(() => {
    if (!enabled) return;

    const checkForReminders = async () => {
      const now = Date.now();
      const reminderWindow = 15 * 60 * 1000; // 15 minutes

      for (const trip of trips) {
        const schedule = await useSchedule(trip.id).schedule;
        if (!schedule) continue;

        for (const day of schedule.days) {
          for (const activity of day.activities) {
            const activityTime = new Date(activity.scheduledTime).getTime();
            const timeDiff = activityTime - now;

            // Check if activity is within reminder window
            if (timeDiff > 0 && timeDiff <= reminderWindow) {
              const activityId = activity.id;

              // Skip if already dismissed
              if (dismissedReminders.has(activityId)) continue;

              // Check if snoozed
              const snoozeUntil = snoozedReminders.get(activityId);
              if (snoozeUntil && now < snoozeUntil) continue;

              // Show reminder
              const origin = getTripOrigin(trip);
              const destination = getTripFinalDestination(trip);
              const tripName = `${origin.code} → ${destination.code}`;

              setCurrentReminder({
                id: activityId,
                activity,
                tripName,
                showTime: now,
              });

              // Animate in
              Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
              }).start();

              return; // Only show one reminder at a time
            }
          }
        }
      }
    };

    checkForReminders();
    const interval = setInterval(checkForReminders, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [enabled, trips, dismissedReminders, snoozedReminders]);

  const dismissReminder = useCallback(() => {
    if (currentReminder) {
      // Animate out
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        setDismissedReminders((prev) => new Set(prev).add(currentReminder.id));
        setCurrentReminder(null);
      });
    }
  }, [currentReminder, fadeAnim]);

  const snoozeReminder = useCallback((minutes: number) => {
    if (currentReminder) {
      const snoozeUntil = Date.now() + minutes * 60 * 1000;

      // Animate out
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        setSnoozedReminders((prev) => new Map(prev).set(currentReminder.id, snoozeUntil));
        setCurrentReminder(null);
      });
    }
  }, [currentReminder, fadeAnim]);

  return (
    <InAppReminderContext.Provider value={{ currentReminder, dismissReminder, snoozeReminder }}>
      {children}
      {currentReminder && (
        <Animated.View
          style={{
            position: 'absolute',
            top: 100,
            left: 20,
            right: 20,
            backgroundColor: colors.background,
            borderWidth: 2,
            borderColor: colors.accent,
            padding: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 4,
            elevation: 5,
            opacity: fadeAnim,
            transform: [
              {
                translateY: fadeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-20, 0],
                }),
              },
            ],
          }}
        >
          <Text
            style={{
              fontSize: 12,
              color: colors.mutedForeground,
              marginBottom: 4,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            {currentReminder.tripName}
          </Text>
          <Text
            style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.foreground,
              marginBottom: 8,
            }}
          >
            {currentReminder.activity.title}
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: colors.mutedForeground,
              marginBottom: 16,
            }}
          >
            {currentReminder.activity.description}
          </Text>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Pressable
              onPress={() => snoozeReminder(5)}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: colors.foreground, fontSize: 14 }}>
                Snooze 5m
              </Text>
            </Pressable>
            <Pressable
              onPress={() => snoozeReminder(15)}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: colors.foreground, fontSize: 14 }}>
                Snooze 15m
              </Text>
            </Pressable>
            <Pressable
              onPress={dismissReminder}
              style={{
                flex: 1,
                paddingVertical: 10,
                backgroundColor: colors.accent,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: colors.background, fontSize: 14, fontWeight: '600' }}>
                Dismiss
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      )}
    </InAppReminderContext.Provider>
  );
}