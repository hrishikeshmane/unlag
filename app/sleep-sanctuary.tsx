import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  SafeAreaView,
  Pressable,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { useAudio } from '@/src/context/AudioContext';
import { H2, Caption, Body } from '@/src/components/ui/Typography';
import { SoundPicker } from '@/src/components/sleep-sanctuary/SoundPicker';
import { VolumeSlider } from '@/src/components/sleep-sanctuary/VolumeSlider';
import { FadeOutTimer } from '@/src/components/sleep-sanctuary/FadeOutTimer';
import { PlaybackControls } from '@/src/components/sleep-sanctuary/PlaybackControls';
import { SoundDefinition, AVAILABLE_SOUNDS } from '@/src/types/audio';

export default function SleepSanctuary() {
  const { colors } = useTheme();
  const {
    isPlaying,
    isLoading,
    currentSound,
    volume,
    fadeOutMinutes,
    remainingSeconds,
    playSound,
    pause,
    resume,
    stop,
    setVolume,
    setFadeOutTimer,
  } = useAudio();

  // Local selected sound state (may differ from currently playing)
  const [selectedSound, setSelectedSound] = useState<SoundDefinition | null>(
    currentSound || AVAILABLE_SOUNDS[0]
  );
  const [error, setError] = useState<string | null>(null);

  // Sync selected sound with current playing sound when modal opens
  useEffect(() => {
    if (currentSound) {
      setSelectedSound(currentSound);
    }
  }, []);

  const handleSelectSound = async (sound: SoundDefinition) => {
    setSelectedSound(sound);
    setError(null);
    // If already playing, switch to the new sound immediately
    if (isPlaying) {
      try {
        await playSound(sound);
      } catch (err: any) {
        setError(err.message || 'Failed to play sound');
      }
    }
  };

  const handlePlay = async () => {
    if (selectedSound) {
      setError(null);
      try {
        await playSound(selectedSound);
      } catch (err: any) {
        const errorMessage = err.message || 'Failed to play sound';
        setError(errorMessage);
        if (Platform.OS !== 'web') {
          Alert.alert('Audio Error', errorMessage);
        }
      }
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={{ color: colors.mutedForeground, fontSize: 16 }}>
            ← Back
          </Text>
        </Pressable>
        <View style={styles.headerContent}>
          <Caption color="muted" style={{ marginBottom: 4 }}>
            Sleep Sanctuary
          </Caption>
        </View>
      </View>

      {/* Error Banner */}
      {error && (
        <View style={[styles.errorBanner, { backgroundColor: colors.muted, borderColor: '#EF4444' }]}>
          <Text style={[styles.errorText, { color: '#EF4444' }]}>{error}</Text>
          <Pressable onPress={() => setError(null)}>
            <X size={16} color={colors.mutedForeground} />
          </Pressable>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Sound Picker */}
        <View style={styles.section}>
          <SoundPicker
            selectedSound={selectedSound}
            onSelectSound={handleSelectSound}
            disabled={isLoading}
          />
        </View>

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Volume Control */}
        <View style={styles.section}>
          <VolumeSlider
            value={volume}
            onValueChange={setVolume}
            disabled={isLoading}
          />
        </View>

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Timer */}
        <View style={styles.section}>
          <FadeOutTimer
            value={fadeOutMinutes}
            onValueChange={setFadeOutTimer}
            remainingSeconds={remainingSeconds}
            disabled={isLoading}
          />
        </View>
      </ScrollView>

      {/* Fixed Playback Controls */}
      <View style={[styles.controlsContainer, { borderTopColor: colors.border }]}>
        <PlaybackControls
          isPlaying={isPlaying}
          isLoading={isLoading}
          currentSound={currentSound}
          selectedSound={selectedSound}
          onPlay={handlePlay}
          onPause={pause}
          onResume={resume}
          onStop={stop}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 20,
    borderBottomWidth: 1,
  },
  backButton: {
    paddingVertical: 4,
    marginBottom: 16,
  },
  headerContent: {},
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderLeftWidth: 3,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    marginRight: 12,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  section: {
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  divider: {
    height: 1,
    marginHorizontal: 24,
  },
  controlsContainer: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderTopWidth: 1,
  },
});
