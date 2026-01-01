import { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  SafeAreaView,
  Platform,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { format, addDays, parseISO } from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '@/src/context/ThemeContext';
import { useTrips } from '@/src/hooks/useTrips';
import { useAirports } from '@/src/hooks/useAirports';
import { Airport } from '@/src/types';
import { Button } from '@/src/components/ui/Button';
import { SelectInput } from '@/src/components/ui/Input';
import { AirportPicker } from '@/src/components/ui/AirportPicker';
import { Typography, H2, H3, Body, Caption } from '@/src/components/ui/Typography';

export default function NewTrip() {
  const { colors } = useTheme();
  const { createTrip } = useTrips();
  const { getTimezoneOffset, getTravelDirection } = useAirports();

  const [departureAirport, setDepartureAirport] = useState<Airport | null>(null);
  const [arrivalAirport, setArrivalAirport] = useState<Airport | null>(null);
  const [flightDate, setFlightDate] = useState<Date>(addDays(new Date(), 7));
  const [prepDays, setPrepDays] = useState(3);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Calculate timezone difference
  const timezoneShift = departureAirport && arrivalAirport
    ? getTimezoneOffset(departureAirport.code, arrivalAirport.code)
    : null;

  const travelDirection = departureAirport && arrivalAirport
    ? getTravelDirection(departureAirport.code, arrivalAirport.code)
    : null;

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setFlightDate(selectedDate);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!departureAirport) {
      newErrors.departure = 'Please select a departure airport';
    }
    if (!arrivalAirport) {
      newErrors.arrival = 'Please select an arrival airport';
    }
    if (departureAirport && arrivalAirport && departureAirport.code === arrivalAirport.code) {
      newErrors.arrival = 'Departure and arrival airports must be different';
    }
    if (timezoneShift === 0) {
      newErrors.arrival = 'Airports are in the same timezone - no jet lag to manage!';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreate = async () => {
    if (!validateForm()) return;
    if (!departureAirport || !arrivalAirport) return;

    setLoading(true);
    try {
      const result = await createTrip({
        departureAirportCode: departureAirport.code,
        arrivalAirportCode: arrivalAirport.code,
        flightDate: format(flightDate, 'yyyy-MM-dd'),
        prepDays,
      });

      if (result) {
        router.replace(`/schedule/${result.trip.id}`);
      } else {
        Alert.alert('Error', 'Failed to create trip. Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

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
            Cancel
          </Text>
        </Pressable>
        <H3>New Trip</H3>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 24 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Airport Selection */}
        <View style={{ marginBottom: 24 }}>
          <AirportPicker
            label="From"
            value={departureAirport}
            onSelect={(airport) => {
              setDepartureAirport(airport);
              setErrors((prev) => ({ ...prev, departure: '' }));
            }}
            placeholder="Select departure airport"
            error={errors.departure}
          />
        </View>

        <View style={{ marginBottom: 24 }}>
          <AirportPicker
            label="To"
            value={arrivalAirport}
            onSelect={(airport) => {
              setArrivalAirport(airport);
              setErrors((prev) => ({ ...prev, arrival: '' }));
            }}
            placeholder="Select arrival airport"
            error={errors.arrival}
          />
        </View>

        {/* Timezone Info */}
        {timezoneShift !== null && timezoneShift !== 0 && (
          <View
            style={{
              backgroundColor: colors.muted,
              padding: 16,
              marginBottom: 24,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <Caption color="muted">Timezone Change</Caption>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: colors.accent,
                }}
              >
                {timezoneShift > 0 ? '+' : ''}{timezoneShift}h
              </Text>
            </View>
            <View
              style={{ flexDirection: 'row', justifyContent: 'space-between' }}
            >
              <Caption color="muted">Direction</Caption>
              <Text
                style={{
                  fontSize: 14,
                  color: colors.foreground,
                  textTransform: 'capitalize',
                }}
              >
                {travelDirection}
              </Text>
            </View>
          </View>
        )}

        {/* Flight Date */}
        <View style={{ marginBottom: 24 }}>
          <SelectInput
            label="Flight Date"
            value={format(flightDate, 'EEEE, MMMM d, yyyy')}
            onPress={() => setShowDatePicker(true)}
          />
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={flightDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleDateChange}
            minimumDate={new Date()}
            themeVariant="dark"
          />
        )}

        {/* Prep Days */}
        <View style={{ marginBottom: 32 }}>
          <Caption color="muted" style={{ marginBottom: 12 }}>
            Days to Prepare
          </Caption>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[1, 2, 3, 4, 5, 6, 7].map((days) => (
              <Pressable
                key={days}
                onPress={() => setPrepDays(days)}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  alignItems: 'center',
                  borderWidth: prepDays === days ? 2 : 1,
                  borderColor: prepDays === days ? colors.accent : colors.border,
                  backgroundColor: prepDays === days ? colors.muted : 'transparent',
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: prepDays === days ? '600' : '400',
                    color: prepDays === days ? colors.accent : colors.foreground,
                  }}
                >
                  {days}
                </Text>
              </Pressable>
            ))}
          </View>
          <Caption color="muted" style={{ marginTop: 8 }}>
            Start adjusting {prepDays} day{prepDays > 1 ? 's' : ''} before your flight
          </Caption>
        </View>

        {/* What You'll Get */}
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingTop: 24,
            marginBottom: 32,
          }}
        >
          <Caption color="muted" style={{ marginBottom: 16 }}>
            Your Schedule Will Include
          </Caption>
          <View style={{ gap: 12 }}>
            <FeatureItem color="#FFB800" text="Light exposure timing" />
            <FeatureItem color="#6366F1" text="Sleep schedule adjustments" />
            <FeatureItem color="#8B4513" text="Caffeine cutoff reminders" />
            <FeatureItem color="#9333EA" text="Melatonin timing" />
          </View>
        </View>

        {/* Create Button */}
        <Button
          title={loading ? 'Creating...' : 'Generate Schedule'}
          onPress={handleCreate}
          disabled={loading}
          loading={loading}
          fullWidth
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function FeatureItem({ color, text }: { color: string; text: string }) {
  const { colors } = useTheme();

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View
        style={{
          width: 4,
          height: 16,
          backgroundColor: color,
          marginRight: 12,
        }}
      />
      <Body>{text}</Body>
    </View>
  );
}
