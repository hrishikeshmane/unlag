import { Audio, AVPlaybackStatus } from 'expo-av';
import { SoundDefinition } from '@/src/types/audio';

const CROSSFADE_MS = 3000; // 3-second crossfade overlap
const CROSSFADE_STEPS = 20;

// Local sound files bundled with the app
const LOCAL_SOUND_FILES: Record<string, any> = {
  'white-noise': require('@/assets/audio/white-noise.mp3'),
  'rain': require('@/assets/audio/rain.mp3'),
  'ocean': require('@/assets/audio/ocean.mp3'),
  'ceiling-fan': require('@/assets/audio/ceiling-fan.mp3'),
  'fireplace': require('@/assets/audio/fireplace.mp3'),
};

class AudioService {
  private sounds: [Audio.Sound | null, Audio.Sound | null] = [null, null];
  private activeSoundIndex: 0 | 1 = 0;
  private crossfading = false;
  private soundSource: any = null;
  private currentSoundId: string | null = null;
  private targetVolume = 0.75;
  private isInitialized = false;
  private shouldBePlaying = false;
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

  /** Returns true if this sound is already loaded and ready */
  isLoaded(soundId: string): boolean {
    return this.currentSoundId === soundId && this.sounds[this.activeSoundIndex] !== null;
  }

  async loadSound(soundDef: SoundDefinition): Promise<void> {
    await this.initialize();

    // Skip reload if same sound is already loaded
    if (this.currentSoundId === soundDef.id && this.sounds[this.activeSoundIndex]) {
      return;
    }

    await this.unloadSound();

    const localSource = LOCAL_SOUND_FILES[soundDef.id];
    if (!localSource) {
      throw new Error(`Sound source not found for: ${soundDef.id}`);
    }

    this.soundSource = localSource;
    this.currentSoundId = soundDef.id;

    try {
      const { sound } = await Audio.Sound.createAsync(localSource, {
        isLooping: false,
        shouldPlay: false,
        volume: this.targetVolume,
      });

      this.sounds[0] = sound;
      this.activeSoundIndex = 0;

      // Monitor playback position for crossfade trigger
      sound.setOnPlaybackStatusUpdate((status) =>
        this.onPlaybackStatus(0, status)
      );
    } catch (error) {
      console.error('Failed to load sound:', error);
      this.currentSoundId = null;
      this.soundSource = null;
      throw new Error(`Unable to load ${soundDef.name}.`);
    }
  }

  private onPlaybackStatus(index: number, status: AVPlaybackStatus): void {
    if (!status.isLoaded) return;
    if (index !== this.activeSoundIndex) return;
    if (!status.isPlaying || this.crossfading) return;

    const durationMs = status.durationMillis || 0;
    const positionMs = status.positionMillis || 0;
    const remainingMs = durationMs - positionMs;

    // Trigger crossfade when nearing end of track
    if (durationMs > 0 && remainingMs > 0 && remainingMs <= CROSSFADE_MS) {
      this.startCrossfade();
    }
  }

  private async startCrossfade(): Promise<void> {
    if (this.crossfading || !this.soundSource || !this.shouldBePlaying) return;
    this.crossfading = true;

    const fromIndex = this.activeSoundIndex;
    const toIndex: 0 | 1 = fromIndex === 0 ? 1 : 0;

    try {
      // Unload the target slot if it has a previous instance
      if (this.sounds[toIndex]) {
        try { await this.sounds[toIndex]!.unloadAsync(); } catch {}
        this.sounds[toIndex] = null;
      }

      // Create new instance, start playing at volume 0
      const { sound: nextSound } = await Audio.Sound.createAsync(
        this.soundSource,
        { isLooping: false, shouldPlay: true, volume: 0 }
      );

      this.sounds[toIndex] = nextSound;
      nextSound.setOnPlaybackStatusUpdate((status) =>
        this.onPlaybackStatus(toIndex, status)
      );

      const fromSound = this.sounds[fromIndex];
      const stepMs = CROSSFADE_MS / CROSSFADE_STEPS;
      let step = 0;

      // Animate volume crossfade
      await new Promise<void>((resolve) => {
        const interval = setInterval(async () => {
          step++;
          const progress = step / CROSSFADE_STEPS;

          try {
            if (fromSound) {
              await fromSound.setVolumeAsync(this.targetVolume * (1 - progress));
            }
            await nextSound.setVolumeAsync(this.targetVolume * progress);
          } catch {}

          if (step >= CROSSFADE_STEPS) {
            clearInterval(interval);

            // Clean up the old sound
            if (fromSound) {
              try { await fromSound.stopAsync(); } catch {}
            }

            this.activeSoundIndex = toIndex;
            this.crossfading = false;
            resolve();
          }
        }, stepMs);
      });
    } catch (error) {
      console.error('Crossfade failed:', error);
      this.crossfading = false;
    }
  }

  async play(): Promise<void> {
    const sound = this.sounds[this.activeSoundIndex];
    if (!sound) throw new Error('No sound loaded');

    this.shouldBePlaying = true;

    try {
      await sound.playAsync();
    } catch (error) {
      console.error('Failed to play sound:', error);
      throw error;
    }
  }

  async pause(): Promise<void> {
    this.shouldBePlaying = false;

    // Pause both slots (in case crossfade is in progress)
    for (const s of this.sounds) {
      if (s) {
        try { await s.pauseAsync(); } catch {}
      }
    }
  }

  async resume(): Promise<void> {
    this.shouldBePlaying = true;

    const sound = this.sounds[this.activeSoundIndex];
    if (!sound) return;

    try {
      await sound.playAsync();
    } catch (error) {
      console.error('Failed to resume sound:', error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    this.shouldBePlaying = false;
    this.crossfading = false;
    this.clearFadeInterval();

    for (const s of this.sounds) {
      if (s) {
        try {
          await s.stopAsync();
          await s.setPositionAsync(0);
        } catch {}
      }
    }
  }

  async unloadSound(): Promise<void> {
    this.shouldBePlaying = false;
    this.crossfading = false;
    this.clearFadeInterval();

    for (let i = 0; i < 2; i++) {
      if (this.sounds[i]) {
        try { await this.sounds[i]!.unloadAsync(); } catch {}
        this.sounds[i] = null;
      }
    }

    this.soundSource = null;
    this.currentSoundId = null;
  }

  async setVolume(volume: number): Promise<void> {
    this.targetVolume = Math.max(0, Math.min(1, volume));

    // Only set volume directly if not mid-crossfade (crossfade uses targetVolume)
    if (!this.crossfading) {
      const sound = this.sounds[this.activeSoundIndex];
      if (sound) {
        try { await sound.setVolumeAsync(this.targetVolume); } catch {}
      }
    }
  }

  async getStatus(): Promise<AVPlaybackStatus | null> {
    const sound = this.sounds[this.activeSoundIndex];
    if (!sound) return null;

    try {
      return await sound.getStatusAsync();
    } catch (error) {
      console.error('Failed to get status:', error);
      return null;
    }
  }

  // Fade out over the specified duration then call onComplete
  async fadeOut(durationMs: number, onComplete: () => void): Promise<void> {
    const sound = this.sounds[this.activeSoundIndex];
    if (!sound) {
      onComplete();
      return;
    }

    this.clearFadeInterval();

    const startVolume = this.targetVolume;
    const steps = 20;
    const stepDuration = durationMs / steps;
    const volumeStep = startVolume / steps;
    let currentStep = 0;

    this.fadeInterval = setInterval(async () => {
      currentStep++;
      const newVolume = Math.max(0, startVolume - volumeStep * currentStep);

      try {
        // Fade both slots
        for (const s of this.sounds) {
          if (s) await s.setVolumeAsync(newVolume);
        }
      } catch {}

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

  async cleanup(): Promise<void> {
    await this.unloadSound();
  }
}

// Export singleton instance
export const audioService = new AudioService();
