// Audio types for Sleep Sanctuary

export type SoundCategory = 'noise' | 'nature' | 'ambient';

export interface SoundDefinition {
  id: string;
  name: string;
  category: SoundCategory;
  icon: string;
  isPremium: boolean;
}

export interface AudioState {
  isPlaying: boolean;
  currentSound: SoundDefinition | null;
  volume: number; // 0.0 - 1.0
  fadeOutMinutes: number; // 0 = no timer
  remainingSeconds: number; // countdown
  isLoading: boolean;
}

export interface AudioPreferences {
  lastSoundId: string | null;
  lastVolume: number;
  lastFadeOutMinutes: number;
}

export const DEFAULT_AUDIO_PREFERENCES: AudioPreferences = {
  lastSoundId: null,
  lastVolume: 0.75,
  lastFadeOutMinutes: 45,
};

// Available sounds - single sound mode for simpler UX
export const AVAILABLE_SOUNDS: SoundDefinition[] = [
  {
    id: 'white-noise',
    name: 'White Noise',
    category: 'noise',
    icon: 'activity',
    isPremium: false,
  },
  {
    id: 'rain',
    name: 'Rain',
    category: 'nature',
    icon: 'cloud-rain',
    isPremium: false,
  },
  {
    id: 'ocean',
    name: 'Ocean Waves',
    category: 'nature',
    icon: 'waves',
    isPremium: false,
  },
  {
    id: 'ceiling-fan',
    name: 'Ceiling Fan',
    category: 'ambient',
    icon: 'fan',
    isPremium: false,
  },
  {
    id: 'fireplace',
    name: 'Fireplace',
    category: 'ambient',
    icon: 'flame',
    isPremium: false,
  },
];

// Timer presets in minutes
export const TIMER_PRESETS = [15, 30, 45, 60, 90] as const;
export type TimerPreset = (typeof TIMER_PRESETS)[number];
