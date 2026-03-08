import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Play, Pause, X } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { useAudio } from '@/src/context/AudioContext';
import { SoundIcon } from '@/src/components/ui/SoundIcon';

interface MiniPlayerProps {
  style?: any;
}

export function MiniPlayer({ style }: MiniPlayerProps) {
  const { colors } = useTheme();
  const { isPlaying, currentSound, remainingSeconds, pause, resume, stop } = useAudio();

  // Don't render if nothing is playing and no current sound
  if (!currentSound) {
    return null;
  }

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Pressable
      onPress={() => router.push('/sleep-sanctuary')}
      style={[
        styles.container,
        {
          backgroundColor: colors.muted,
          borderColor: colors.border,
        },
        style,
      ]}
      accessibilityLabel={`${currentSound.name} ${isPlaying ? 'playing' : 'paused'}`}
      accessibilityRole="button"
    >
      {/* Sound Info */}
      <View style={styles.info}>
        <View style={styles.iconContainer}>
          <SoundIcon name={currentSound.icon} size={20} color={colors.foreground} />
        </View>
        <View style={styles.textContainer}>
          <Text style={[styles.name, { color: colors.foreground }]}>
            {currentSound.name}
          </Text>
          <Text style={[styles.status, { color: colors.mutedForeground }]}>
            {isPlaying ? 'Playing' : 'Paused'}
          </Text>
        </View>
      </View>

      {/* Timer Countdown */}
      {remainingSeconds > 0 && (
        <Text style={[styles.timer, { color: colors.accent }]}>
          {formatTime(remainingSeconds)}
        </Text>
      )}

      {/* Controls */}
      <View style={styles.controls}>
        {/* Play/Pause */}
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            isPlaying ? pause() : resume();
          }}
          style={[styles.controlButton, { borderColor: colors.border }]}
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <Pause size={16} color={colors.foreground} />
          ) : (
            <Play size={16} color={colors.foreground} />
          )}
        </Pressable>

        {/* Stop */}
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            stop();
          }}
          style={[styles.controlButton, { borderColor: colors.border }]}
          accessibilityLabel="Stop"
        >
          <X size={16} color={colors.mutedForeground} />
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    gap: 12,
  },
  info: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconContainer: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
  },
  status: {
    fontSize: 12,
    marginTop: 2,
  },
  timer: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  controls: {
    flexDirection: 'row',
    gap: 8,
  },
  controlButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
