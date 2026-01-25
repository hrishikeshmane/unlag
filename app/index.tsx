import { View, Text, Pressable, ScrollView, SafeAreaView } from 'react-native';
import { router } from 'expo-router';
import { format, parseISO, differenceInDays } from 'date-fns';
import { useTheme } from '@/src/context/ThemeContext';
import { useTrips } from '@/src/hooks/useTrips';
import { useSchedule } from '@/src/hooks/useSchedule';
import { useInAppReminders } from '@/src/hooks/useInAppReminders';
import { Button } from '@/src/components/ui/Button';
import {
  H1,
  H2,
  Body,
  Caption,
} from '@/src/components/ui/Typography';
import { DashboardSkeleton } from '@/src/components/ui/Skeleton';
import {
  getTripOrigin,
  getTripFinalDestination,
  getTripStartDate,
} from '@/src/types';

export default function Dashboard() {
  const { colors } = useTheme();
  const { trips, loading, getActiveTrip, getPastTrips, getTripSummary } = useTrips();
  const activeTrip = getActiveTrip();
  const pastTrips = getPastTrips();
  const { schedule, getProgress, getUpcomingActivities } = useSchedule(activeTrip?.id);

  // Enable in-app reminders (they only work when notifications are disabled)
  useInAppReminders(true);

  const progress = getProgress();
  const upcomingActivities = getUpcomingActivities(2);
  const activeTripSummary = activeTrip ? getTripSummary(activeTrip) : null;

  // Get first flight date for countdown
  const firstFlightDate = activeTrip ? getTripStartDate(activeTrip) : null;
  const daysUntilFlight = firstFlightDate
    ? differenceInDays(parseISO(firstFlightDate), new Date())
    : null;

  const origin = activeTrip ? getTripOrigin(activeTrip) : null;
  const destination = activeTrip ? getTripFinalDestination(activeTrip) : null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ paddingHorizontal: 24, paddingTop: 20 }}>
          <Caption color="muted" style={{ marginBottom: 4 }}>
            Jet Lag Solution
          </Caption>
          <H1>Unlag</H1>
        </View>

        {/* Main Content */}
        {loading ? (
          <DashboardSkeleton />
        ) : (
          <View style={{ paddingHorizontal: 24, paddingTop: 32 }}>
          {activeTrip && origin && destination ? (
            /* Active Trip Card */
            <View>
              <Pressable
                onPress={() => router.push(`/schedule/${activeTrip.id}`)}
                style={{ marginBottom: 24 }}
              >
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: 24,
                  }}
                >
                  {/* Route */}
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      marginBottom: 16,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 32,
                        fontWeight: '700',
                        color: colors.accent,
                        letterSpacing: -1,
                      }}
                    >
                      {origin.code}
                    </Text>
                    <View
                      style={{
                        flex: 1,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {activeTripSummary && activeTripSummary.legCount > 1 ? (
                        <View style={{ alignItems: 'center' }}>
                          <View
                            style={{
                              height: 1,
                              width: '100%',
                              backgroundColor: colors.border,
                            }}
                          />
                          <Text
                            style={{
                              fontSize: 12,
                              color: colors.mutedForeground,
                              marginTop: 4,
                            }}
                          >
                            {activeTripSummary.legCount} flights
                          </Text>
                        </View>
                      ) : (
                        <View
                          style={{
                            height: 1,
                            width: '100%',
                            backgroundColor: colors.border,
                          }}
                        />
                      )}
                    </View>
                    <Text
                      style={{
                        fontSize: 32,
                        fontWeight: '700',
                        color: colors.accent,
                        letterSpacing: -1,
                      }}
                    >
                      {destination.code}
                    </Text>
                  </View>

                  {/* Cities */}
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      marginBottom: 20,
                    }}
                  >
                    <Body color="muted">{origin.city}</Body>
                    <Body color="muted">{destination.city}</Body>
                  </View>

                  {/* Multi-leg route preview */}
                  {activeTripSummary && activeTripSummary.legCount > 1 && (
                    <View
                      style={{
                        paddingBottom: 16,
                        marginBottom: 16,
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          color: colors.mutedForeground,
                        }}
                      >
                        {activeTripSummary.route}
                      </Text>
                    </View>
                  )}

                  {/* Flight date & countdown */}
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: activeTripSummary && activeTripSummary.legCount > 1 ? 0 : 16,
                      borderTopWidth: activeTripSummary && activeTripSummary.legCount > 1 ? 0 : 1,
                      borderTopColor: colors.border,
                    }}
                  >
                    <View>
                      <Caption color="muted" style={{ marginBottom: 4 }}>
                        {activeTripSummary && activeTripSummary.legCount > 1 ? 'First Flight' : 'Flight Date'}
                      </Caption>
                      <Body>
                        {format(parseISO(firstFlightDate!), 'MMM d, yyyy')}
                      </Body>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Caption color="muted" style={{ marginBottom: 4 }}>
                        {daysUntilFlight !== null && daysUntilFlight >= 0
                          ? 'Days Until'
                          : 'Days Since'}
                      </Caption>
                      <Text
                        style={{
                          fontSize: 28,
                          fontWeight: '700',
                          color: colors.foreground,
                          letterSpacing: -1,
                        }}
                      >
                        {daysUntilFlight !== null
                          ? Math.abs(daysUntilFlight)
                          : '-'}
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>

              {/* Progress */}
              {schedule && (
                <View style={{ marginBottom: 24 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      marginBottom: 8,
                    }}
                  >
                    <Caption color="muted">Schedule Progress</Caption>
                    <Caption color="muted">
                      {progress.completed}/{progress.total}
                    </Caption>
                  </View>
                  <View
                    style={{
                      height: 4,
                      backgroundColor: colors.muted,
                      width: '100%',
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
                </View>
              )}

              {/* Upcoming Activities */}
              {upcomingActivities.length > 0 && (
                <View style={{ marginBottom: 32 }}>
                  <Caption color="muted" style={{ marginBottom: 12 }}>
                    Coming Up
                  </Caption>
                  {upcomingActivities.map((activity) => (
                    <Pressable
                      key={activity.id}
                      onPress={() => router.push(`/schedule/${activeTrip.id}`)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 12,
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      }}
                    >
                      <View
                        style={{
                          width: 4,
                          height: 32,
                          backgroundColor: getActivityColor(activity.type, colors),
                          marginRight: 16,
                        }}
                      />
                      <View style={{ flex: 1 }}>
                        <Body>{activity.title}</Body>
                        <Caption color="muted" style={{ marginTop: 2 }}>
                          {format(parseISO(activity.scheduledTime), 'h:mm a')}
                        </Caption>
                      </View>
                      {activity.isOptional && (
                        <View
                          style={{
                            paddingHorizontal: 6,
                            paddingVertical: 2,
                            backgroundColor: colors.muted,
                            borderRadius: 4,
                          }}
                        >
                          <Text style={{ fontSize: 10, color: colors.mutedForeground }}>
                            OPTIONAL
                          </Text>
                        </View>
                      )}
                    </Pressable>
                  ))}
                </View>
              )}

              {/* View Full Schedule Button */}
              <Button
                title="View Full Schedule"
                variant="secondary"
                onPress={() => router.push(`/schedule/${activeTrip.id}`)}
                fullWidth
              />
            </View>
          ) : (
            /* No Active Trip - Empty State */
            <View style={{ paddingVertical: 60, alignItems: 'center' }}>
              <H2 style={{ textAlign: 'center', marginBottom: 12 }}>
                No upcoming trips
              </H2>
              <Body
                color="muted"
                style={{ textAlign: 'center', marginBottom: 32, maxWidth: 280 }}
              >
                Create a trip to get your personalized jet lag adjustment schedule
              </Body>
              <Button
                title="Create Trip"
                onPress={() => router.push('/new-trip')}
              />
            </View>
          )}

          {/* Past Trips */}
          {pastTrips.length > 0 && (
            <View style={{ marginTop: 40 }}>
              <Caption color="muted" style={{ marginBottom: 16 }}>
                Past Trips
              </Caption>
              {pastTrips.slice(0, 3).map((trip) => {
                const tripOrigin = getTripOrigin(trip);
                const tripDestination = getTripFinalDestination(trip);
                const startDate = getTripStartDate(trip);
                const legCount = trip.legs?.length || 1;

                return (
                  <Pressable
                    key={trip.id}
                    onPress={() => router.push(`/schedule/${trip.id}`)}
                    style={{
                      paddingVertical: 16,
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    }}
                  >
                    <View
                      style={{ flexDirection: 'row', justifyContent: 'space-between' }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Body>
                          {tripOrigin.code} → {tripDestination.code}
                        </Body>
                        {legCount > 1 && (
                          <Text
                            style={{
                              fontSize: 11,
                              color: colors.mutedForeground,
                              marginLeft: 8,
                            }}
                          >
                            ({legCount} flights)
                          </Text>
                        )}
                      </View>
                      <Caption color="muted">
                        {format(parseISO(startDate), 'MMM d')}
                      </Caption>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
          </View>
        )}

        {/* Create Trip FAB (when there's an active trip) */}
        {activeTrip && (
          <View style={{ paddingHorizontal: 24, paddingTop: 32 }}>
            <Button
              title="+ New Trip"
              variant="ghost"
              onPress={() => router.push('/new-trip')}
            />
          </View>
        )}
      </ScrollView>

      {/* Settings Link */}
      <View
        style={{
          position: 'absolute',
          top: 52,
          right: 24,
        }}
      >
        <Pressable
          onPress={() => router.push('/settings')}
          style={{ padding: 8 }}
        >
          <Text style={{ color: colors.mutedForeground, fontSize: 14 }}>
            Settings
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function getActivityColor(type: string, colors: any): string {
  switch (type) {
    case 'light_seek':
      return '#FFB800';
    case 'light_avoid':
      return '#6B7280';
    case 'sleep_start':
    case 'sleep_end':
      return '#6366F1';
    case 'caffeine_cutoff':
      return '#8B4513';
    case 'melatonin':
      return '#9333EA';
    case 'flight':
      return '#3B82F6';
    default:
      return colors.accent;
  }
}
