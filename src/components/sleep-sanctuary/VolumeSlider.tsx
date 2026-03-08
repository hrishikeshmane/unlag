import { View, Text, Pressable, StyleSheet, PanResponder } from 'react-native';
import { useRef, useCallback } from 'react';
import { useTheme } from '@/src/context/ThemeContext';
import { Caption } from '@/src/components/ui/Typography';

interface VolumeSliderProps {
  value: number; // 0.0 - 1.0
  onValueChange: (value: number) => void;
  disabled?: boolean;
}

export function VolumeSlider({
  value,
  onValueChange,
  disabled = false,
}: VolumeSliderProps) {
  const { colors } = useTheme();
  const sliderRef = useRef<View>(null);
  const sliderWidth = useRef(0);

  const handleLayout = useCallback((event: any) => {
    sliderWidth.current = event.nativeEvent.layout.width;
  }, []);

  const handlePress = useCallback(
    (event: any) => {
      if (disabled) return;
      const { locationX } = event.nativeEvent;
      const newValue = Math.max(0, Math.min(1, locationX / sliderWidth.current));
      onValueChange(newValue);
    },
    [disabled, onValueChange]
  );

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !disabled,
      onMoveShouldSetPanResponder: () => !disabled,
      onPanResponderGrant: (evt) => {
        const locationX = evt.nativeEvent.locationX;
        const newValue = Math.max(0, Math.min(1, locationX / sliderWidth.current));
        onValueChange(newValue);
      },
      onPanResponderMove: (evt) => {
        const locationX = evt.nativeEvent.locationX;
        const newValue = Math.max(0, Math.min(1, locationX / sliderWidth.current));
        onValueChange(newValue);
      },
    })
  ).current;

  const percentage = Math.round(value * 100);

  // Quick volume presets
  const presets = [0.25, 0.5, 0.75, 1.0];

  return (
    <View style={[styles.container, { opacity: disabled ? 0.5 : 1 }]}>
      <View style={styles.header}>
        <Caption color="muted">Volume</Caption>
        <Text
          style={[
            styles.percentage,
            { color: colors.foreground },
          ]}
        >
          {percentage}%
        </Text>
      </View>

      {/* Slider Track */}
      <View
        ref={sliderRef}
        onLayout={handleLayout}
        style={[styles.track, { backgroundColor: colors.muted }]}
        {...panResponder.panHandlers}
      >
        {/* Filled Track */}
        <View
          style={[
            styles.filledTrack,
            {
              backgroundColor: colors.accent,
              width: `${percentage}%`,
            },
          ]}
        />
        {/* Thumb */}
        <View
          style={[
            styles.thumb,
            {
              left: `${percentage}%`,
              backgroundColor: colors.foreground,
            },
          ]}
        />
      </View>

      {/* Quick Presets */}
      <View style={styles.presets}>
        {presets.map((preset) => (
          <Pressable
            key={preset}
            onPress={() => !disabled && onValueChange(preset)}
            style={({ pressed }) => [
              styles.presetButton,
              {
                borderColor:
                  Math.abs(value - preset) < 0.05 ? colors.accent : colors.border,
                backgroundColor:
                  Math.abs(value - preset) < 0.05 ? colors.muted : 'transparent',
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.presetText,
                {
                  color:
                    Math.abs(value - preset) < 0.05
                      ? colors.foreground
                      : colors.mutedForeground,
                },
              ]}
            >
              {Math.round(preset * 100)}%
            </Text>
          </Pressable>
        ))}
      </View>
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
  percentage: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 8,
    width: '100%',
    position: 'relative',
  },
  filledTrack: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  thumb: {
    position: 'absolute',
    top: -4,
    width: 16,
    height: 16,
    marginLeft: -8,
  },
  presets: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    gap: 8,
  },
  presetButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
