import { View, Text, Pressable, ScrollView, SafeAreaView } from 'react-native';
import { router } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { Archive } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { useTrips } from '@/src/hooks/useTrips';
import { H3, Body, Caption } from '@/src/components/ui/Typography';
import {
  getTripOrigin,
  getTripFinalDestination,
  getTripStartDate,
} from '@/src/types';

export default function ArchiveScreen() {
  const { colors } = useTheme();
  const { getPastTrips } = useTrips();
  const pastTrips = getPastTrips();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingHorizontal: 24,
          paddingVertical: 16,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        <Pressable onPress={() => router.back()} style={{ paddingVertical: 4 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 16 }}>
            Done
          </Text>
        </Pressable>
        <H3>Archive</H3>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {pastTrips.length > 0 ? (
          <View style={{ paddingHorizontal: 24, paddingTop: 24 }}>
            {pastTrips.map((trip) => {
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
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          marginBottom: 4,
                        }}
                      >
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
                        {format(parseISO(startDate), 'MMM d, yyyy')}
                      </Caption>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          /* Empty State */
          <View
            style={{
              flex: 1,
              justifyContent: 'center',
              alignItems: 'center',
              paddingVertical: 80,
            }}
          >
            <Archive size={48} color={colors.mutedForeground} strokeWidth={1.5} />
            <Text
              style={{
                fontSize: 16,
                color: colors.mutedForeground,
                marginTop: 16,
              }}
            >
              No archived trips yet
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
