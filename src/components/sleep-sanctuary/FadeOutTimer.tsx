import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { Caption } from '@/src/components/ui/Typography';
import { TIMER_PRESETS, TimerPreset } from '@/src/types/audio';

interface FadeOutTimerProps {
  value: number; // minutes, 0 = no timer
  onValueChange: (minutes: number) => void;
  remainingSeconds?: number;
  disabled?: boolean;
}

export function FadeOutTimer({
  value,
  onValueChange,
  remainingSeconds = 0,
  disabled = false,
}: FadeOutTimerProps) {
  const { colors } = useTheme();

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View style={[styles.container, { opacity: disabled ? 0.5 : 1 }]}>
      <View style={styles.header}>
        <Caption color="muted">Sleep Timer</Caption>
        {remainingSeconds > 0 && (
          <Text
            style={[
              styles.countdown,
              { color: colors.accent },
            ]}
          >
            {formatTime(remainingSeconds)}
          </Text>
        )}
      </View>

      <View style={styles.presets}>
        {/* No Timer Option */}
        <Pressable
          onPress={() => !disabled && onValueChange(0)}
          style={({ pressed }) => [
            styles.presetButton,
            {
              borderColor: value === 0 ? colors.accent : colors.border,
              backgroundColor: value === 0 ? colors.muted : 'transparent',
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.presetText,
              {
                color: value === 0 ? colors.foreground : colors.mutedForeground,
              },
            ]}
          >
            OFF
          </Text>
        </Pressable>

        {/* Timer Presets */}
        {TIMER_PRESETS.map((preset) => (
          <Pressable
            key={preset}
            onPress={() => !disabled && onValueChange(preset)}
            style={({ pressed }) => [
              styles.presetButton,
              {
                borderColor: value === preset ? colors.accent : colors.border,
                backgroundColor: value === preset ? colors.muted : 'transparent',
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.presetText,
                {
                  color:
                    value === preset ? colors.foreground : colors.mutedForeground,
                },
              ]}
            >
              {preset}m
            </Text>
          </Pressable>
        ))}
      </View>

      {value > 0 && (
        <Text style={[styles.description, { color: colors.mutedForeground }]}>
          Audio will fade out after {value} minutes
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  countdown: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    minWidth: 52,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  description: {
    fontSize: 12,
    marginTop: 12,
  },
});
