import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Music } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { useAudio } from '@/src/context/AudioContext';
import { SoundIcon } from '@/src/components/ui/SoundIcon';

interface FloatingPlayButtonProps {
  style?: any;
}

export function FloatingPlayButton({ style }: FloatingPlayButtonProps) {
  const { colors } = useTheme();
  const { isPlaying, currentSound } = useAudio();

  const iconColor = isPlaying ? colors.accentForeground : colors.mutedForeground;

  return (
    <Pressable
      onPress={() => router.push('/sleep-sanctuary')}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: isPlaying ? colors.accent : colors.muted,
          borderColor: isPlaying ? colors.accent : colors.border,
          opacity: pressed ? 0.8 : 1,
          transform: [{ scale: pressed ? 0.95 : 1 }],
        },
        style,
      ]}
      accessibilityLabel="Open sleep sounds"
      accessibilityRole="button"
    >
      {isPlaying && currentSound ? (
        <SoundIcon name={currentSound.icon} size={24} color={iconColor} />
      ) : (
        <Music size={24} color={iconColor} />
      )}
      {isPlaying && (
        <View style={[styles.playingDot, { backgroundColor: colors.accentForeground }]} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    position: 'relative',
  },
  playingDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
