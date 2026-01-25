import { useState, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  SafeAreaView,
  Switch,
  Alert,
  Linking,
} from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import { useNotifications } from '@/src/hooks/useNotifications';
import { getSettings, saveSettings, clearAllData } from '@/src/services/storage';
import { UserSettings, DEFAULT_SETTINGS, AlgorithmMode } from '@/src/types';
import { H3, Body, Caption } from '@/src/components/ui/Typography';
import { Button } from '@/src/components/ui/Button';
import { SettingsSkeleton } from '@/src/components/ui/Skeleton';

export default function Settings() {
  const { mode, setMode, colors } = useTheme();
  const {
    permissionGranted,
    pendingCount,
    requestPermission,
    cancelAllNotifications,
    sendTestNotification,
  } = useNotifications();

  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const loaded = await getSettings();
    setSettings(loaded);
    setLoading(false);
  };

  const updateSetting = async <K extends keyof UserSettings>(
    key: K,
    value: UserSettings[K]
  ) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    await saveSettings({ [key]: value });
  };

  const handleNotificationToggle = async (enabled: boolean) => {
    if (enabled && !permissionGranted) {
      const granted = await requestPermission();
      if (!granted) {
        Alert.alert(
          'Notifications Disabled',
          'Please enable notifications in your device settings to receive schedule reminders.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ]
        );
        return;
      }
    }
    await updateSetting('notificationsEnabled', enabled);
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'This will delete all your trips, schedules, and settings. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await cancelAllNotifications();
            await clearAllData();
            router.replace('/');
          },
        },
      ]
    );
  };

  const themeOptions = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ] as const;

  const melatoninOptions = [0, 0.5, 1, 2, 3] as const;

  const prepDayOptions = [1, 2, 3, 4, 5, 6, 7] as const;

  const algorithmModeOptions: Array<{
    value: AlgorithmMode;
    label: string;
    description: string;
  }> = [
    {
      value: 'cumulative',
      label: 'Cumulative',
      description: 'Track timezone shifts across all legs for gradual adjustment',
    },
    {
      value: 'per-leg',
      label: 'Per Leg',
      description: 'Calculate adjustments separately for each flight segment',
    },
    {
      value: 'final-destination',
      label: 'Final Destination',
      description: 'Optimize only for your longest stay location',
    },
  ];

  if (loading) {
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
          <View style={{ width: 40 }} />
          <H3>Settings</H3>
          <View style={{ width: 40 }} />
        </View>
        <ScrollView style={{ flex: 1 }}>
          <SettingsSkeleton />
        </ScrollView>
      </SafeAreaView>
    );
  }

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
        <H3>Settings</H3>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Appearance */}
        <SettingsSection title="Appearance">
          <View style={{ gap: 8 }}>
            {themeOptions.map((option) => (
              <Pressable
                key={option.value}
                onPress={() => setMode(option.value)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  backgroundColor:
                    mode === option.value ? colors.muted : 'transparent',
                  borderWidth: 1,
                  borderColor:
                    mode === option.value ? colors.accent : colors.border,
                }}
              >
                <Body>{option.label}</Body>
                {mode === option.value && (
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
        </SettingsSection>

        {/* Notifications */}
        <SettingsSection title="Notifications">
          {/* Warning if notifications are disabled */}
          {permissionGranted === false && (
            <View
              style={{
                backgroundColor: colors.muted,
                borderWidth: 1,
                borderColor: colors.accent,
                padding: 12,
                marginBottom: 16,
              }}
            >
              <Text
                style={{
                  color: colors.accent,
                  fontSize: 14,
                  fontWeight: '600',
                  marginBottom: 4,
                }}
              >
                Notifications Disabled
              </Text>
              <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
                You won't receive schedule reminders. Enable notifications to get timely alerts for your jet lag activities.
              </Text>
            </View>
          )}

          <SettingsRow
            label="Enable Notifications"
            description={
              permissionGranted === false
                ? 'Permission required'
                : `${pendingCount} scheduled`
            }
          >
            <Switch
              value={settings.notificationsEnabled && permissionGranted !== false}
              onValueChange={handleNotificationToggle}
              trackColor={{ false: colors.border, true: colors.accent }}
              thumbColor={colors.foreground}
            />
          </SettingsRow>

          <SettingsRow label="Reminder Advance">
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[5, 15, 30].map((minutes) => (
                <Pressable
                  key={minutes}
                  onPress={() =>
                    updateSetting('notificationAdvanceMinutes', minutes)
                  }
                  style={{
                    paddingVertical: 8,
                    paddingHorizontal: 12,
                    borderWidth: 1,
                    borderColor:
                      settings.notificationAdvanceMinutes === minutes
                        ? colors.accent
                        : colors.border,
                    backgroundColor:
                      settings.notificationAdvanceMinutes === minutes
                        ? colors.muted
                        : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      color:
                        settings.notificationAdvanceMinutes === minutes
                          ? colors.accent
                          : colors.foreground,
                    }}
                  >
                    {minutes}m
                  </Text>
                </Pressable>
              ))}
            </View>
          </SettingsRow>

          {/* Test Notification Button */}
          {settings.notificationsEnabled && permissionGranted && (
            <View style={{ marginTop: 16 }}>
              <Pressable
                onPress={sendTestNotification}
                style={{
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.muted,
                }}
              >
                <Text
                  style={{
                    color: colors.foreground,
                    fontSize: 16,
                    textAlign: 'center',
                    fontWeight: '500',
                  }}
                >
                  Send Test Notification
                </Text>
              </Pressable>
              <Caption color="muted" style={{ marginTop: 8, textAlign: 'center' }}>
                Sends a test notification in 5 seconds
              </Caption>
            </View>
          )}
        </SettingsSection>

        {/* Sleep Schedule */}
        <SettingsSection title="Your Sleep Schedule">
          <Caption color="muted" style={{ marginBottom: 12 }}>
            Used to calculate your personalized jet lag schedule
          </Caption>

          <SettingsRow label="Usual Bedtime">
            <TimeSelector
              value={settings.usualSleepTime}
              onChange={(time) => updateSetting('usualSleepTime', time)}
              colors={colors}
            />
          </SettingsRow>

          <SettingsRow label="Usual Wake Time">
            <TimeSelector
              value={settings.usualWakeTime}
              onChange={(time) => updateSetting('usualWakeTime', time)}
              colors={colors}
            />
          </SettingsRow>
        </SettingsSection>

        {/* Melatonin */}
        <SettingsSection title="Melatonin">
          <SettingsRow
            label="Include Melatonin"
            description="Add melatonin reminders to your schedule"
          >
            <Switch
              value={settings.includeMelatonin}
              onValueChange={(value) => updateSetting('includeMelatonin', value)}
              trackColor={{ false: colors.border, true: colors.accent }}
              thumbColor={colors.foreground}
            />
          </SettingsRow>

          {settings.includeMelatonin && (
            <View style={{ marginTop: 16 }}>
              <Caption color="muted" style={{ marginBottom: 12 }}>
                Default dosage (can be overridden per trip)
              </Caption>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {melatoninOptions.filter(d => d > 0).map((dosage) => (
                  <Pressable
                    key={dosage}
                    onPress={() => updateSetting('melatoninDosage', dosage)}
                    style={{
                      flex: 1,
                      paddingVertical: 12,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor:
                        settings.melatoninDosage === dosage
                          ? colors.accent
                          : colors.border,
                      backgroundColor:
                        settings.melatoninDosage === dosage
                          ? colors.muted
                          : 'transparent',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: settings.melatoninDosage === dosage ? '600' : '400',
                        color:
                          settings.melatoninDosage === dosage
                            ? colors.accent
                            : colors.foreground,
                      }}
                    >
                      {`${dosage}mg`}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </SettingsSection>

        {/* Default Prep Days */}
        <SettingsSection title="Default Prep Days">
          <Caption color="muted" style={{ marginBottom: 12 }}>
            Default number of days to prepare before a flight
          </Caption>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {prepDayOptions.map((days) => (
              <Pressable
                key={days}
                onPress={() => updateSetting('defaultPrepDays', days)}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor:
                    settings.defaultPrepDays === days
                      ? colors.accent
                      : colors.border,
                  backgroundColor:
                    settings.defaultPrepDays === days
                      ? colors.muted
                      : 'transparent',
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: settings.defaultPrepDays === days ? '600' : '400',
                    color:
                      settings.defaultPrepDays === days
                        ? colors.accent
                        : colors.foreground,
                  }}
                >
                  {days}
                </Text>
              </Pressable>
            ))}
          </View>
        </SettingsSection>

        {/* Flight Buffers */}
        <SettingsSection title="Flight Buffers">
          <Caption color="muted" style={{ marginBottom: 12 }}>
            Rest periods around flights (activities marked optional)
          </Caption>

          <SettingsRow label="Before Departure">
            <BufferSelector
              value={settings.preFlightBuffer}
              onChange={(hours) => updateSetting('preFlightBuffer', hours)}
              colors={colors}
            />
          </SettingsRow>

          <SettingsRow label="After Landing">
            <BufferSelector
              value={settings.postFlightBuffer}
              onChange={(hours) => updateSetting('postFlightBuffer', hours)}
              colors={colors}
            />
          </SettingsRow>
        </SettingsSection>

        {/* Algorithm Mode */}
        <SettingsSection title="Multi-Leg Strategy">
          <Caption color="muted" style={{ marginBottom: 12 }}>
            How to calculate adjustments for trips with multiple flights
          </Caption>
          <View style={{ gap: 8 }}>
            {algorithmModeOptions.map((option) => (
              <Pressable
                key={option.value}
                onPress={() => updateSetting('defaultAlgorithmMode', option.value)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  backgroundColor:
                    settings.defaultAlgorithmMode === option.value
                      ? colors.muted
                      : 'transparent',
                  borderWidth: 1,
                  borderColor:
                    settings.defaultAlgorithmMode === option.value
                      ? colors.accent
                      : colors.border,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Body
                    style={{
                      fontWeight:
                        settings.defaultAlgorithmMode === option.value ? '600' : '400',
                    }}
                  >
                    {option.label}
                  </Body>
                  <Caption color="muted" style={{ marginTop: 4 }}>
                    {option.description}
                  </Caption>
                </View>
                {settings.defaultAlgorithmMode === option.value && (
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      backgroundColor: colors.accent,
                      marginTop: 6,
                    }}
                  />
                )}
              </Pressable>
            ))}
          </View>
        </SettingsSection>

        {/* Data */}
        <SettingsSection title="Data">
          <Pressable
            onPress={handleClearData}
            style={{
              paddingVertical: 14,
              paddingHorizontal: 16,
              borderWidth: 1,
              borderColor: '#EF4444',
            }}
          >
            <Text style={{ color: '#EF4444', fontSize: 16, textAlign: 'center' }}>
              Clear All Data
            </Text>
          </Pressable>
        </SettingsSection>

        {/* About */}
        <SettingsSection title="About">
          <View style={{ gap: 8 }}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: 8,
              }}
            >
              <Body color="muted">Version</Body>
              <Body>1.0.0</Body>
            </View>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: 8,
              }}
            >
              <Body color="muted">Built with</Body>
              <Body>Expo + React Native</Body>
            </View>
          </View>
        </SettingsSection>
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingsSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();

  return (
    <View style={{ paddingHorizontal: 24, paddingTop: 24 }}>
      <Caption color="muted" style={{ marginBottom: 12 }}>
        {title}
      </Caption>
      {children}
    </View>
  );
}

function SettingsRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}
    >
      <View style={{ flex: 1, marginRight: 16 }}>
        <Body>{label}</Body>
        {description && (
          <Caption color="muted" style={{ marginTop: 2 }}>
            {description}
          </Caption>
        )}
      </View>
      {children}
    </View>
  );
}

function TimeSelector({
  value,
  onChange,
  colors,
}: {
  value: string;
  onChange: (time: string) => void;
  colors: any;
}) {
  const [hours, minutes] = value.split(':').map(Number);

  const adjustHour = (delta: number) => {
    const newHour = (hours + delta + 24) % 24;
    onChange(`${String(newHour).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`);
  };

  const formatTime = (h: number, m: number) => {
    const period = h >= 12 ? 'PM' : 'AM';
    const displayHour = h % 12 || 12;
    return `${displayHour}:${String(m).padStart(2, '0')} ${period}`;
  };

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Pressable
        onPress={() => adjustHour(-1)}
        style={{
          width: 32,
          height: 32,
          justifyContent: 'center',
          alignItems: 'center',
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Text style={{ color: colors.foreground, fontSize: 18 }}>−</Text>
      </Pressable>
      <Text
        style={{
          fontSize: 16,
          fontWeight: '500',
          color: colors.foreground,
          minWidth: 80,
          textAlign: 'center',
        }}
      >
        {formatTime(hours, minutes)}
      </Text>
      <Pressable
        onPress={() => adjustHour(1)}
        style={{
          width: 32,
          height: 32,
          justifyContent: 'center',
          alignItems: 'center',
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Text style={{ color: colors.foreground, fontSize: 18 }}>+</Text>
      </Pressable>
    </View>
  );
}

function BufferSelector({
  value,
  onChange,
  colors,
}: {
  value: number;
  onChange: (hours: number) => void;
  colors: any;
}) {
  const bufferOptions = [2, 3, 4, 5, 6] as const;

  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {bufferOptions.map((hours) => (
        <Pressable
          key={hours}
          onPress={() => onChange(hours)}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: value === hours ? colors.accent : colors.border,
            backgroundColor: value === hours ? colors.muted : 'transparent',
          }}
        >
          <Text
            style={{
              fontSize: 14,
              fontWeight: value === hours ? '600' : '400',
              color: value === hours ? colors.accent : colors.foreground,
            }}
          >
            {hours}h
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
