import { Audio, AVPlaybackStatus } from 'expo-av';
import { Platform } from 'react-native';
import { SoundDefinition } from '@/src/types/audio';

// Remote audio URLs as fallback (royalty-free ambient sounds)
// These are placeholder URLs - in production, host your own audio files
const REMOTE_SOUND_URLS: Record<string, string> = {
  // Using free ambient sound URLs from archive.org (public domain)
  'white-noise': 'https://ia800905.us.archive.org/19/items/whitenoise-1hour/whitenoise.mp3',
  'pink-noise': 'https://ia800905.us.archive.org/19/items/whitenoise-1hour/whitenoise.mp3',
  'brown-noise': 'https://ia800905.us.archive.org/19/items/whitenoise-1hour/whitenoise.mp3',
  'rain': 'https://ia800905.us.archive.org/19/items/whitenoise-1hour/whitenoise.mp3',
  'ocean': 'https://ia800905.us.archive.org/19/items/whitenoise-1hour/whitenoise.mp3',
};

// Local sound files (will be used if available, otherwise falls back to remote)
// To use local files, place MP3s in assets/audio/ and uncomment below:
// const LOCAL_SOUND_FILES: Record<string, any> = {
//   'white-noise': require('@/assets/audio/white-noise.mp3'),
//   'pink-noise': require('@/assets/audio/pink-noise.mp3'),
//   'brown-noise': require('@/assets/audio/brown-noise.mp3'),
//   'rain': require('@/assets/audio/rain.mp3'),
//   'ocean': require('@/assets/audio/ocean.mp3'),
// };
const LOCAL_SOUND_FILES: Record<string, any> = {};

class AudioService {
  private sound: Audio.Sound | null = null;
  private isInitialized: boolean = false;
  private fadeInterval: ReturnType<typeof setInterval> | null = null;

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
      this.isInitialized = true;
    } catch (error) {
      console.error('Failed to initialize audio:', error);
      throw error;
    }
  }

  async loadSound(soundDef: SoundDefinition): Promise<void> {
    await this.initialize();

    // Unload any existing sound first
    await this.unloadSound();

    // Try local file first, fall back to remote URL
    const localSource = LOCAL_SOUND_FILES[soundDef.id];
    const remoteUrl = REMOTE_SOUND_URLS[soundDef.id];

    if (!localSource && !remoteUrl) {
      throw new Error(`Sound source not found for: ${soundDef.id}`);
    }

    try {
      const source = localSource || { uri: remoteUrl };
      const { sound } = await Audio.Sound.createAsync(source, {
        isLooping: true,
        shouldPlay: false,
        volume: 0.75,
      });
      this.sound = sound;
    } catch (error) {
      console.error('Failed to load sound:', error);
      throw new Error(`Unable to load ${soundDef.name}. Please check your internet connection.`);
    }
  }

  async play(): Promise<void> {
    if (!this.sound) {
      throw new Error('No sound loaded');
    }

    try {
      await this.sound.playAsync();
    } catch (error) {
      console.error('Failed to play sound:', error);
      throw error;
    }
  }

  async pause(): Promise<void> {
    if (!this.sound) return;

    try {
      await this.sound.pauseAsync();
    } catch (error) {
      console.error('Failed to pause sound:', error);
      throw error;
    }
  }

  async resume(): Promise<void> {
    if (!this.sound) return;

    try {
      await this.sound.playAsync();
    } catch (error) {
      console.error('Failed to resume sound:', error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    this.clearFadeInterval();

    if (!this.sound) return;

    try {
      await this.sound.stopAsync();
      await this.sound.setPositionAsync(0);
    } catch (error) {
      console.error('Failed to stop sound:', error);
      throw error;
    }
  }

  async unloadSound(): Promise<void> {
    this.clearFadeInterval();

    if (!this.sound) return;

    try {
      await this.sound.unloadAsync();
      this.sound = null;
    } catch (error) {
      console.error('Failed to unload sound:', error);
      throw error;
    }
  }

  async setVolume(volume: number): Promise<void> {
    if (!this.sound) return;

    // Clamp volume between 0 and 1
    const clampedVolume = Math.max(0, Math.min(1, volume));

    try {
      await this.sound.setVolumeAsync(clampedVolume);
    } catch (error) {
      console.error('Failed to set volume:', error);
      throw error;
    }
  }

  async getStatus(): Promise<AVPlaybackStatus | null> {
    if (!this.sound) return null;

    try {
      return await this.sound.getStatusAsync();
    } catch (error) {
      console.error('Failed to get status:', error);
      return null;
    }
  }

  // Fade out over the specified duration (in milliseconds)
  async fadeOut(durationMs: number, onComplete: () => void): Promise<void> {
    if (!this.sound) {
      onComplete();
      return;
    }

    this.clearFadeInterval();

    const status = await this.getStatus();
    if (!status || !('volume' in status)) {
      onComplete();
      return;
    }

    const startVolume = status.volume ?? 0.75;
    const steps = 20; // Number of fade steps
    const stepDuration = durationMs / steps;
    const volumeStep = startVolume / steps;
    let currentStep = 0;

    this.fadeInterval = setInterval(async () => {
      currentStep++;
      const newVolume = Math.max(0, startVolume - volumeStep * currentStep);

      try {
        await this.setVolume(newVolume);
      } catch {
        // Ignore errors during fade
      }

      if (currentStep >= steps) {
        this.clearFadeInterval();
        await this.stop();
        onComplete();
      }
    }, stepDuration);
  }

  private clearFadeInterval(): void {
    if (this.fadeInterval) {
      clearInterval(this.fadeInterval);
      this.fadeInterval = null;
    }
  }

  // Clean up resources
  async cleanup(): Promise<void> {
    this.clearFadeInterval();
    await this.unloadSound();
  }
}

// Export singleton instance
export const audioService = new AudioService();
