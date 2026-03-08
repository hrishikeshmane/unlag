import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Play, Pause } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { SoundDefinition } from '@/src/types/audio';
import { Body } from '@/src/components/ui/Typography';
import { SoundIcon } from '@/src/components/ui/SoundIcon';

interface PlaybackControlsProps {
  isPlaying: boolean;
  isLoading: boolean;
  currentSound: SoundDefinition | null;
  selectedSound: SoundDefinition | null;
  onPlay: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
}

export function PlaybackControls({
  isPlaying,
  isLoading,
  currentSound,
  selectedSound,
  onPlay,
  onPause,
  onResume,
  onStop,
}: PlaybackControlsProps) {
  const { colors } = useTheme();

  const handleMainAction = () => {
    if (isLoading) return;

    if (isPlaying) {
      onPause();
    } else if (currentSound && currentSound.id === selectedSound?.id) {
      onResume();
    } else if (selectedSound) {
      onPlay();
    }
  };

  const getButtonText = () => {
    if (isLoading) return 'Loading...';
    if (isPlaying) return `Pause ${currentSound?.name || ''}`;
    if (currentSound && currentSound.id === selectedSound?.id) {
      return `Resume ${currentSound.name}`;
    }
    return selectedSound ? `Play ${selectedSound.name}` : 'Select a Sound';
  };

  const canPlay = selectedSound !== null;

  return (
    <View style={styles.container}>
      {/* Now Playing Indicator */}
      {currentSound && (
        <View style={[styles.nowPlaying, { borderColor: colors.border }]}>
          <View style={styles.nowPlayingIconContainer}>
            <SoundIcon name={currentSound.icon} size={24} color={colors.foreground} />
          </View>
          <View style={styles.nowPlayingInfo}>
            <Text style={[styles.nowPlayingLabel, { color: colors.mutedForeground }]}>
              {isPlaying ? 'NOW PLAYING' : 'PAUSED'}
            </Text>
            <Body>{currentSound.name}</Body>
          </View>
          {isPlaying && (
            <View style={styles.playingIndicator}>
              <View style={[styles.bar, styles.bar1, { backgroundColor: colors.accent }]} />
              <View style={[styles.bar, styles.bar2, { backgroundColor: colors.accent }]} />
              <View style={[styles.bar, styles.bar3, { backgroundColor: colors.accent }]} />
            </View>
          )}
        </View>
      )}

      {/* Main Play/Pause Button */}
      <Pressable
        onPress={handleMainAction}
        disabled={!canPlay || isLoading}
        style={({ pressed }) => [
          styles.mainButton,
          {
            backgroundColor: canPlay ? colors.accent : colors.muted,
            opacity: !canPlay ? 0.5 : pressed ? 0.8 : 1,
            transform: [{ translateY: pressed ? 1 : 0 }],
          },
        ]}
      >
        {isLoading ? (
          <ActivityIndicator color={colors.accentForeground} />
        ) : (
          <View style={styles.buttonContent}>
            {isPlaying ? (
              <Pause size={16} color={colors.accentForeground} />
            ) : (
              <Play size={16} color={colors.accentForeground} />
            )}
            <Text
              style={[
                styles.buttonText,
                { color: colors.accentForeground },
              ]}
            >
              {getButtonText()}
            </Text>
          </View>
        )}
      </Pressable>

      {/* Stop Button */}
      {currentSound && (
        <Pressable
          onPress={onStop}
          style={({ pressed }) => [
            styles.stopButton,
            {
              borderColor: colors.border,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.stopButtonText,
              { color: colors.mutedForeground },
            ]}
          >
            Stop
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 12,
  },
  nowPlaying: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    gap: 12,
  },
  nowPlayingIconContainer: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nowPlayingInfo: {
    flex: 1,
  },
  nowPlayingLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 2,
  },
  playingIndicator: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    height: 16,
  },
  bar: {
    width: 3,
  },
  bar1: {
    height: 8,
  },
  bar2: {
    height: 16,
  },
  bar3: {
    height: 12,
  },
  mainButton: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  stopButton: {
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  stopButtonText: {
    fontSize: 14,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
