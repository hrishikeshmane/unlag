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
import { UserSettings, DEFAULT_SETTINGS } from '@/src/types';
import { H3, Body, Caption } from '@/src/components/ui/Typography';
import { Button } from '@/src/components/ui/Button';

export default function Settings() {
  const { mode, setMode, colors } = useTheme();
  const {
    permissionGranted,
    pendingCount,
    requestPermission,
    cancelAllNotifications,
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

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Body color="muted">Loading...</Body>
        </View>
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
          <Caption color="muted" style={{ marginBottom: 12 }}>
            Set to 0 if you don't use melatonin supplements
          </Caption>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {melatoninOptions.map((dosage) => (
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
                  {dosage === 0 ? 'None' : `${dosage}mg`}
                </Text>
              </Pressable>
            ))}
          </View>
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
