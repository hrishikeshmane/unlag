import { useEffect } from 'react';
import { View, Text, Pressable, ScrollView, SafeAreaView } from 'react-native';
import { Link, router } from 'expo-router';
import { format, parseISO, differenceInDays } from 'date-fns';
import { useTheme } from '@/src/context/ThemeContext';
import { useTrips } from '@/src/hooks/useTrips';
import { useSchedule } from '@/src/hooks/useSchedule';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Typography, H1, H2, Body, Caption } from '@/src/components/ui/Typography';

export default function Dashboard() {
  const { colors } = useTheme();
  const { trips, loading, getActiveTrip, getPastTrips } = useTrips();
  const activeTrip = getActiveTrip();
  const pastTrips = getPastTrips();
  const { schedule, getProgress, getUpcomingActivities } = useSchedule(activeTrip?.id);

  const progress = getProgress();
  const upcomingActivities = getUpcomingActivities(3);

  const daysUntilFlight = activeTrip
    ? differenceInDays(parseISO(activeTrip.flightDate), new Date())
    : null;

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
        <View style={{ paddingHorizontal: 24, paddingTop: 32 }}>
          {loading ? (
            <View style={{ paddingVertical: 80, alignItems: 'center' }}>
              <Body color="muted">Loading...</Body>
            </View>
          ) : activeTrip ? (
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
                      {activeTrip.departureAirport.code}
                    </Text>
                    <View
                      style={{
                        flex: 1,
                        height: 1,
                        backgroundColor: colors.border,
                        marginHorizontal: 16,
                      }}
                    />
                    <Text
                      style={{
                        fontSize: 32,
                        fontWeight: '700',
                        color: colors.accent,
                        letterSpacing: -1,
                      }}
                    >
                      {activeTrip.arrivalAirport.code}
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
                    <Body color="muted">{activeTrip.departureAirport.city}</Body>
                    <Body color="muted">{activeTrip.arrivalAirport.city}</Body>
                  </View>

                  {/* Flight date & countdown */}
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: 16,
                      borderTopWidth: 1,
                      borderTopColor: colors.border,
                    }}
                  >
                    <View>
                      <Caption color="muted" style={{ marginBottom: 4 }}>
                        Flight Date
                      </Caption>
                      <Body>
                        {format(parseISO(activeTrip.flightDate), 'MMM d, yyyy')}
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
              {pastTrips.slice(0, 3).map((trip) => (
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
                    <Body>
                      {trip.departureAirport.code} → {trip.arrivalAirport.code}
                    </Body>
                    <Caption color="muted">
                      {format(parseISO(trip.flightDate), 'MMM d')}
                    </Caption>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </View>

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
    case 'light_avoid':
      return '#FFB800';
    case 'sleep_start':
    case 'sleep_end':
      return '#6366F1';
    case 'caffeine_cutoff':
      return '#8B4513';
    case 'melatonin':
      return '#9333EA';
    default:
      return colors.accent;
  }
}
