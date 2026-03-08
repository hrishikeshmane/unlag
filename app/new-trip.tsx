import { useState, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  SafeAreaView,
  Platform,
  Alert,
  KeyboardAvoidingView,
} from 'react-native';
import { router } from 'expo-router';
import { format, addDays, parseISO, addHours } from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '@/src/context/ThemeContext';
import { useTrips } from '@/src/hooks/useTrips';
import { useAirports } from '@/src/hooks/useAirports';
import { getSettings } from '@/src/services/storage';
import {
  Airport,
  TripType,
  AlgorithmMode,
  StopType,
  CreateLegInput,
  UserSettings,
  DEFAULT_SETTINGS,
} from '@/src/types';
import { Button } from '@/src/components/ui/Button';
import { SelectInput } from '@/src/components/ui/Input';
import { AirportPicker } from '@/src/components/ui/AirportPicker';
import { H3, Body, Caption } from '@/src/components/ui/Typography';

interface LegFormData {
  id: string;
  departureAirport: Airport | null;
  arrivalAirport: Airport | null;
  departureDate: Date;
  departureTime: Date;
  arrivalDate: Date;
  arrivalTime: Date;
  stopType: StopType;
  stayDuration: number;
}

const generateId = () => Math.random().toString(36).substring(2, 9);

const createEmptyLeg = (departureAirport?: Airport | null): LegFormData => {
  const baseDate = addDays(new Date(), 7);
  return {
    id: generateId(),
    departureAirport: departureAirport || null,
    arrivalAirport: null,
    departureDate: baseDate,
    departureTime: new Date(baseDate.setHours(10, 0, 0, 0)),
    arrivalDate: baseDate,
    arrivalTime: new Date(baseDate.setHours(18, 0, 0, 0)),
    stopType: 'stay',
    stayDuration: 3,
  };
};

export default function NewTrip() {
  const { colors } = useTheme();
  const { createTrip } = useTrips();
  const { getTimezoneOffset, getTravelDirection } = useAirports();

  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [tripType, setTripType] = useState<TripType>('one-way');
  const [legs, setLegs] = useState<LegFormData[]>([createEmptyLeg()]);
  const [prepDays, setPrepDays] = useState(3);
  const [algorithmMode, setAlgorithmMode] = useState<AlgorithmMode>('cumulative');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Active picker state
  const [activePicker, setActivePicker] = useState<{
    legIndex: number;
    field: 'departureDate' | 'departureTime' | 'arrivalDate' | 'arrivalTime';
  } | null>(null);

  // Load user settings
  useEffect(() => {
    const loadSettings = async () => {
      const s = await getSettings();
      setSettings(s);
      setPrepDays(s.defaultPrepDays);
      setAlgorithmMode(s.defaultAlgorithmMode);
    };
    loadSettings();
  }, []);

  // Handle trip type change
  const handleTripTypeChange = (type: TripType) => {
    setTripType(type);
    if (type === 'one-way') {
      setLegs([legs[0]]);
    } else if (type === 'round-trip') {
      // Keep first leg and add return leg
      const firstLeg = legs[0];
      const returnLeg = createEmptyLeg(firstLeg.arrivalAirport);
      returnLeg.arrivalAirport = firstLeg.departureAirport;
      returnLeg.departureDate = addDays(firstLeg.arrivalDate, 3);
      returnLeg.arrivalDate = returnLeg.departureDate;
      setLegs([firstLeg, returnLeg]);
    }
  };

  // Update a leg
  const updateLeg = (index: number, updates: Partial<LegFormData>) => {
    setLegs((prev) => {
      const newLegs = [...prev];
      newLegs[index] = { ...newLegs[index], ...updates };

      // Auto-chain airports: next leg departs from previous arrival
      if (updates.arrivalAirport && index < newLegs.length - 1) {
        newLegs[index + 1] = {
          ...newLegs[index + 1],
          departureAirport: updates.arrivalAirport,
        };
      }

      // Round-trip: keep return leg fully synced with first leg
      if (tripType === 'round-trip' && index === 0 && newLegs.length > 1) {
        if (updates.departureAirport) {
          newLegs[1] = { ...newLegs[1], arrivalAirport: updates.departureAirport };
        }
        if (updates.arrivalAirport) {
          newLegs[1] = { ...newLegs[1], departureAirport: updates.arrivalAirport };
        }
      }

      return newLegs;
    });
    setErrors((prev) => ({ ...prev, [`leg${index}`]: '' }));
  };

  // Add new leg
  const addLeg = () => {
    const lastLeg = legs[legs.length - 1];
    const newLeg = createEmptyLeg(lastLeg.arrivalAirport);
    newLeg.departureDate = addDays(lastLeg.arrivalDate, lastLeg.stayDuration || 1);
    newLeg.arrivalDate = newLeg.departureDate;
    setLegs([...legs, newLeg]);
  };

  // Remove leg
  const removeLeg = (index: number) => {
    if (legs.length <= 1) return;
    setLegs((prev) => prev.filter((_, i) => i !== index));
  };

  // Handle date/time picker
  const handlePickerChange = (event: any, selectedValue?: Date) => {
    if (Platform.OS === 'android') {
      setActivePicker(null);
    }
    if (!selectedValue || !activePicker) return;

    updateLeg(activePicker.legIndex, { [activePicker.field]: selectedValue });
  };

  const closePicker = () => setActivePicker(null);

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    legs.forEach((leg, index) => {
      if (!leg.departureAirport) {
        newErrors[`leg${index}_departure`] = 'Select departure airport';
      }
      if (!leg.arrivalAirport) {
        newErrors[`leg${index}_arrival`] = 'Select arrival airport';
      }
      if (leg.departureAirport && leg.arrivalAirport) {
        if (leg.departureAirport.code === leg.arrivalAirport.code) {
          newErrors[`leg${index}_arrival`] = 'Must be different from departure';
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Create trip
  const handleCreate = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const legInputs: CreateLegInput[] = legs.map((leg, index) => ({
        departureAirportCode: leg.departureAirport!.code,
        arrivalAirportCode: leg.arrivalAirport!.code,
        departureDate: format(leg.departureDate, 'yyyy-MM-dd'),
        departureTime: format(leg.departureTime, 'HH:mm'),
        arrivalDate: format(leg.arrivalDate, 'yyyy-MM-dd'),
        arrivalTime: format(leg.arrivalTime, 'HH:mm'),
        stopType: index === legs.length - 1 ? 'stay' : leg.stopType,
        stayDuration: leg.stayDuration,
      }));

      const result = await createTrip({
        type: tripType,
        legs: legInputs,
        prepDays,
        algorithmMode,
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

  // Calculate total timezone shift
  const getTotalTimezoneShift = () => {
    let total = 0;
    for (const leg of legs) {
      if (leg.departureAirport && leg.arrivalAirport) {
        total += getTimezoneOffset(leg.departureAirport.code, leg.arrivalAirport.code);
      }
    }
    return total;
  };

  const totalShift = getTotalTimezoneShift();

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

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 24, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Trip Type Selection */}
          <View style={{ marginBottom: 24 }}>
            <Caption color="muted" style={{ marginBottom: 12 }}>
              Trip Type
            </Caption>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['one-way', 'round-trip', 'multi-city'] as TripType[]).map((type) => (
                <Pressable
                  key={type}
                  onPress={() => handleTripTypeChange(type)}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    alignItems: 'center',
                    borderWidth: tripType === type ? 2 : 1,
                    borderColor: tripType === type ? colors.accent : colors.border,
                    backgroundColor: tripType === type ? colors.muted : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: tripType === type ? '600' : '400',
                      color: tripType === type ? colors.accent : colors.foreground,
                      textTransform: 'capitalize',
                    }}
                  >
                    {type.replace('-', ' ')}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Flight Legs */}
          {legs.map((leg, index) => (
            <LegCard
              key={leg.id}
              leg={leg}
              index={index}
              totalLegs={legs.length}
              tripType={tripType}
              colors={colors}
              errors={errors}
              onUpdate={(updates) => updateLeg(index, updates)}
              onRemove={() => removeLeg(index)}
              onOpenPicker={(field) => setActivePicker({ legIndex: index, field })}
              getTimezoneOffset={getTimezoneOffset}
              getTravelDirection={getTravelDirection}
            />
          ))}

          {/* Add Leg Button */}
          {tripType === 'multi-city' && (
            <Pressable
              onPress={addLeg}
              style={{
                paddingVertical: 16,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: colors.border,
                borderStyle: 'dashed',
                marginBottom: 24,
              }}
            >
              <Text style={{ color: colors.accent, fontSize: 16 }}>
                + Add Flight
              </Text>
            </Pressable>
          )}

          {/* Total Timezone Info */}
          {totalShift !== 0 && legs.length > 0 && (
            <View
              style={{
                backgroundColor: colors.muted,
                padding: 16,
                marginBottom: 24,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Caption color="muted">Total Timezone Change</Caption>
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: '700',
                    color: colors.accent,
                  }}
                >
                  {totalShift > 0 ? '+' : ''}{totalShift}h
                </Text>
              </View>
            </View>
          )}

          {/* Prep Days */}
          <View style={{ marginBottom: 24 }}>
            <Caption color="muted" style={{ marginBottom: 12 }}>
              Prep Days Before First Flight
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
          </View>

          {/* Algorithm Mode (for multi-leg trips) */}
          {legs.length > 1 && (
            <View style={{ marginBottom: 24 }}>
              <Caption color="muted" style={{ marginBottom: 12 }}>
                Adjustment Strategy
              </Caption>
              <View style={{ gap: 8 }}>
                {[
                  { value: 'cumulative' as const, label: 'Cumulative', desc: 'Gradual adjustment across all legs' },
                  { value: 'per-leg' as const, label: 'Per Leg', desc: 'Separate adjustment for each flight' },
                  { value: 'final-destination' as const, label: 'Final Destination', desc: 'Optimize for your longest stay' },
                ].map((option) => (
                  <Pressable
                    key={option.value}
                    onPress={() => setAlgorithmMode(option.value)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      borderWidth: algorithmMode === option.value ? 2 : 1,
                      borderColor: algorithmMode === option.value ? colors.accent : colors.border,
                      backgroundColor: algorithmMode === option.value ? colors.muted : 'transparent',
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Body style={{ fontWeight: algorithmMode === option.value ? '600' : '400' }}>
                        {option.label}
                      </Body>
                      <Caption color="muted">{option.desc}</Caption>
                    </View>
                    {algorithmMode === option.value && (
                      <View
                        style={{
                          width: 8,
                          height: 8,
                          backgroundColor: colors.accent,
                        }}
                      />
                    )}
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* Create Button */}
          <Button
            title={loading ? 'Creating...' : 'Generate Schedule'}
            onPress={handleCreate}
            disabled={loading}
            loading={loading}
            fullWidth
          />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Date/Time Picker Modal */}
      {activePicker && Platform.OS === 'ios' && (
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: colors.card,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingBottom: 34,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              padding: 16,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <Pressable onPress={closePicker}>
              <Text style={{ color: colors.mutedForeground, fontSize: 16 }}>Cancel</Text>
            </Pressable>
            <Pressable onPress={closePicker}>
              <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '600' }}>Done</Text>
            </Pressable>
          </View>
          <DateTimePicker
            value={
              activePicker.field.includes('Date')
                ? legs[activePicker.legIndex][activePicker.field]
                : legs[activePicker.legIndex][activePicker.field]
            }
            mode={activePicker.field.includes('Date') ? 'date' : 'time'}
            display="spinner"
            onChange={handlePickerChange}
            minimumDate={activePicker.field === 'departureDate' ? new Date() : undefined}
            themeVariant="dark"
          />
        </View>
      )}

      {activePicker && Platform.OS === 'android' && (
        <DateTimePicker
          value={legs[activePicker.legIndex][activePicker.field]}
          mode={activePicker.field.includes('Date') ? 'date' : 'time'}
          display="default"
          onChange={handlePickerChange}
          minimumDate={activePicker.field === 'departureDate' ? new Date() : undefined}
        />
      )}
    </SafeAreaView>
  );
}

interface LegCardProps {
  leg: LegFormData;
  index: number;
  totalLegs: number;
  tripType: TripType;
  colors: any;
  errors: Record<string, string>;
  onUpdate: (updates: Partial<LegFormData>) => void;
  onRemove: () => void;
  onOpenPicker: (field: 'departureDate' | 'departureTime' | 'arrivalDate' | 'arrivalTime') => void;
  getTimezoneOffset: (from: string, to: string) => number;
  getTravelDirection: (from: string, to: string) => 'eastward' | 'westward' | null;
}

function LegCard({
  leg,
  index,
  totalLegs,
  tripType,
  colors,
  errors,
  onUpdate,
  onRemove,
  onOpenPicker,
  getTimezoneOffset,
  getTravelDirection,
}: LegCardProps) {
  const timezoneShift = leg.departureAirport && leg.arrivalAirport
    ? getTimezoneOffset(leg.departureAirport.code, leg.arrivalAirport.code)
    : null;

  const direction = leg.departureAirport && leg.arrivalAirport
    ? getTravelDirection(leg.departureAirport.code, leg.arrivalAirport.code)
    : null;

  const isLastLeg = index === totalLegs - 1;
  const showStopType = !isLastLeg && tripType === 'multi-city';

  const getLegTitle = () => {
    if (tripType === 'round-trip') {
      return index === 0 ? 'Outbound Flight' : 'Return Flight';
    }
    return totalLegs > 1 ? `Flight ${index + 1}` : 'Flight Details';
  };

  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: 16,
        padding: 16,
      }}
    >
      {/* Leg Header */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <Body style={{ fontWeight: '600' }}>{getLegTitle()}</Body>
        {tripType === 'multi-city' && totalLegs > 1 && (
          <Pressable onPress={onRemove}>
            <Text style={{ color: '#EF4444', fontSize: 14 }}>Remove</Text>
          </Pressable>
        )}
      </View>

      {/* Airports */}
      <View style={{ marginBottom: 16 }}>
        <AirportPicker
          label="From"
          value={leg.departureAirport}
          onSelect={(airport) => onUpdate({ departureAirport: airport })}
          placeholder="Departure airport"
          error={errors[`leg${index}_departure`]}
          disabled={(index > 0 && tripType === 'multi-city') || (index === 1 && tripType === 'round-trip')}
        />
      </View>

      <View style={{ marginBottom: 16 }}>
        <AirportPicker
          label="To"
          value={leg.arrivalAirport}
          onSelect={(airport) => onUpdate({ arrivalAirport: airport })}
          placeholder="Arrival airport"
          error={errors[`leg${index}_arrival`]}
          disabled={index === 1 && tripType === 'round-trip'}
        />
      </View>

      {/* Timezone indicator */}
      {timezoneShift !== null && timezoneShift !== 0 && (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            backgroundColor: colors.muted,
            padding: 12,
            marginBottom: 16,
          }}
        >
          <Caption color="muted">
            {direction === 'eastward' ? '→ East' : '← West'} ({timezoneShift > 0 ? '+' : ''}{timezoneShift}h)
          </Caption>
        </View>
      )}

      {/* Departure Date/Time */}
      <View style={{ marginBottom: 16 }}>
        <Caption color="muted" style={{ marginBottom: 8 }}>
          Departure (Local Time at {leg.departureAirport?.code || 'Origin'})
        </Caption>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            {Platform.OS === 'web' ? (
              <input
                type="date"
                value={format(leg.departureDate, 'yyyy-MM-dd')}
                onChange={(e) => {
                  const newDate = new Date(e.target.value + 'T12:00:00');
                  if (!isNaN(newDate.getTime())) {
                    onUpdate({ departureDate: newDate });
                  }
                }}
                style={{
                  padding: 14,
                  paddingLeft: 16,
                  paddingRight: 16,
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.background,
                  color: colors.foreground,
                  fontSize: 15,
                  width: '100%',
                  boxSizing: 'border-box',
                }}
              />
            ) : (
              <Pressable
                onPress={() => onOpenPicker('departureDate')}
                style={{
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                }}
              >
                <Text style={{ color: colors.foreground, fontSize: 15 }}>
                  {format(leg.departureDate, 'MMM d, yyyy')}
                </Text>
              </Pressable>
            )}
          </View>
          <View style={{ width: 100 }}>
            {Platform.OS === 'web' ? (
              <input
                type="time"
                value={format(leg.departureTime, 'HH:mm')}
                onChange={(e) => {
                  const [hours, minutes] = e.target.value.split(':').map(Number);
                  const newTime = new Date(leg.departureTime);
                  newTime.setHours(hours, minutes, 0, 0);
                  onUpdate({ departureTime: newTime });
                }}
                style={{
                  padding: 14,
                  paddingLeft: 16,
                  paddingRight: 16,
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.background,
                  color: colors.foreground,
                  fontSize: 15,
                  width: '100%',
                  boxSizing: 'border-box',
                }}
              />
            ) : (
              <Pressable
                onPress={() => onOpenPicker('departureTime')}
                style={{
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                }}
              >
                <Text style={{ color: colors.foreground, fontSize: 15 }}>
                  {format(leg.departureTime, 'HH:mm')}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {/* Arrival Date/Time */}
      <View style={{ marginBottom: showStopType ? 16 : 0 }}>
        <Caption color="muted" style={{ marginBottom: 8 }}>
          Arrival (Local Time at {leg.arrivalAirport?.code || 'Destination'})
        </Caption>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            {Platform.OS === 'web' ? (
              <input
                type="date"
                value={format(leg.arrivalDate, 'yyyy-MM-dd')}
                onChange={(e) => {
                  const newDate = new Date(e.target.value + 'T12:00:00');
                  if (!isNaN(newDate.getTime())) {
                    onUpdate({ arrivalDate: newDate });
                  }
                }}
                style={{
                  padding: 14,
                  paddingLeft: 16,
                  paddingRight: 16,
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.background,
                  color: colors.foreground,
                  fontSize: 15,
                  width: '100%',
                  boxSizing: 'border-box',
                }}
              />
            ) : (
              <Pressable
                onPress={() => onOpenPicker('arrivalDate')}
                style={{
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                }}
              >
                <Text style={{ color: colors.foreground, fontSize: 15 }}>
                  {format(leg.arrivalDate, 'MMM d, yyyy')}
                </Text>
              </Pressable>
            )}
          </View>
          <View style={{ width: 100 }}>
            {Platform.OS === 'web' ? (
              <input
                type="time"
                value={format(leg.arrivalTime, 'HH:mm')}
                onChange={(e) => {
                  const [hours, minutes] = e.target.value.split(':').map(Number);
                  const newTime = new Date(leg.arrivalTime);
                  newTime.setHours(hours, minutes, 0, 0);
                  onUpdate({ arrivalTime: newTime });
                }}
                style={{
                  padding: 14,
                  paddingLeft: 16,
                  paddingRight: 16,
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.background,
                  color: colors.foreground,
                  fontSize: 15,
                  width: '100%',
                  boxSizing: 'border-box',
                }}
              />
            ) : (
              <Pressable
                onPress={() => onOpenPicker('arrivalTime')}
                style={{
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                }}
              >
                <Text style={{ color: colors.foreground, fontSize: 15 }}>
                  {format(leg.arrivalTime, 'HH:mm')}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {/* Stop Type (for multi-city intermediate legs) */}
      {showStopType && (
        <View>
          <Caption color="muted" style={{ marginBottom: 8 }}>
            At {leg.arrivalAirport?.city || 'Destination'}
          </Caption>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={() => onUpdate({ stopType: 'layover' })}
              style={{
                flex: 1,
                paddingVertical: 12,
                alignItems: 'center',
                borderWidth: leg.stopType === 'layover' ? 2 : 1,
                borderColor: leg.stopType === 'layover' ? colors.accent : colors.border,
                backgroundColor: leg.stopType === 'layover' ? colors.muted : 'transparent',
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: leg.stopType === 'layover' ? '600' : '400',
                  color: leg.stopType === 'layover' ? colors.accent : colors.foreground,
                }}
              >
                Layover
              </Text>
              <Caption color="muted" style={{ fontSize: 11 }}>Under 24h</Caption>
            </Pressable>
            <Pressable
              onPress={() => onUpdate({ stopType: 'stay' })}
              style={{
                flex: 1,
                paddingVertical: 12,
                alignItems: 'center',
                borderWidth: leg.stopType === 'stay' ? 2 : 1,
                borderColor: leg.stopType === 'stay' ? colors.accent : colors.border,
                backgroundColor: leg.stopType === 'stay' ? colors.muted : 'transparent',
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: leg.stopType === 'stay' ? '600' : '400',
                  color: leg.stopType === 'stay' ? colors.accent : colors.foreground,
                }}
              >
                Stay
              </Text>
              <Caption color="muted" style={{ fontSize: 11 }}>1+ days</Caption>
            </Pressable>
          </View>

          {/* Stay Duration */}
          {leg.stopType === 'stay' && (
            <View style={{ marginTop: 12 }}>
              <Caption color="muted" style={{ marginBottom: 8 }}>
                Stay Duration
              </Caption>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {[1, 2, 3, 4, 5, 7, 14].map((days) => (
                  <Pressable
                    key={days}
                    onPress={() => onUpdate({ stayDuration: days })}
                    style={{
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      borderWidth: leg.stayDuration === days ? 2 : 1,
                      borderColor: leg.stayDuration === days ? colors.accent : colors.border,
                      backgroundColor: leg.stayDuration === days ? colors.muted : 'transparent',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: leg.stayDuration === days ? '600' : '400',
                        color: leg.stayDuration === days ? colors.accent : colors.foreground,
                      }}
                    >
                      {days}d
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );
}
