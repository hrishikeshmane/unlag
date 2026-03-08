import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { SoundDefinition, AVAILABLE_SOUNDS } from '@/src/types/audio';
import { Caption } from '@/src/components/ui/Typography';
import { SoundIcon } from '@/src/components/ui/SoundIcon';

interface SoundPickerProps {
  selectedSound: SoundDefinition | null;
  onSelectSound: (sound: SoundDefinition) => void;
  disabled?: boolean;
}

export function SoundPicker({
  selectedSound,
  onSelectSound,
  disabled = false,
}: SoundPickerProps) {
  const { colors } = useTheme();

  // Group sounds by category
  const noiseSounds = AVAILABLE_SOUNDS.filter((s) => s.category === 'noise');
  const natureSounds = AVAILABLE_SOUNDS.filter((s) => s.category === 'nature');

  return (
    <View>
      {/* Noise Sounds */}
      <Caption color="muted" style={{ marginBottom: 12 }}>
        Noise
      </Caption>
      <View style={styles.grid}>
        {noiseSounds.map((sound) => (
          <SoundCard
            key={sound.id}
            sound={sound}
            isSelected={selectedSound?.id === sound.id}
            onPress={() => onSelectSound(sound)}
            disabled={disabled}
            colors={colors}
          />
        ))}
      </View>

      {/* Nature Sounds */}
      <Caption color="muted" style={{ marginTop: 24, marginBottom: 12 }}>
        Nature
      </Caption>
      <View style={styles.grid}>
        {natureSounds.map((sound) => (
          <SoundCard
            key={sound.id}
            sound={sound}
            isSelected={selectedSound?.id === sound.id}
            onPress={() => onSelectSound(sound)}
            disabled={disabled}
            colors={colors}
          />
        ))}
      </View>
    </View>
  );
}

interface SoundCardProps {
  sound: SoundDefinition;
  isSelected: boolean;
  onPress: () => void;
  disabled: boolean;
  colors: any;
}

function SoundCard({ sound, isSelected, onPress, disabled, colors }: SoundCardProps) {
  const iconColor = isSelected ? colors.foreground : colors.mutedForeground;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.card,
        {
          borderColor: isSelected ? colors.accent : colors.border,
          borderWidth: isSelected ? 2 : 1,
          borderLeftWidth: isSelected ? 3 : 1,
          borderLeftColor: isSelected ? colors.accent : colors.border,
          backgroundColor: isSelected ? colors.muted : 'transparent',
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
      ]}
    >
      <View style={styles.iconContainer}>
        <SoundIcon name={sound.icon} size={28} color={iconColor} />
      </View>
      <Text
        style={[
          styles.name,
          {
            color: isSelected ? colors.foreground : colors.mutedForeground,
            fontWeight: isSelected ? '600' : '400',
          },
        ]}
      >
        {sound.name}
      </Text>
      {isSelected && (
        <View
          style={[
            styles.activeIndicator,
            { backgroundColor: colors.accent },
          ]}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    width: '30%',
    minWidth: 90,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    position: 'relative',
  },
  iconContainer: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  name: {
    fontSize: 12,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  activeIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
  },
});
