import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  ReactNode,
} from 'react';
import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { audioService } from '@/src/services/audioService';
import {
  SoundDefinition,
  AudioPreferences,
  DEFAULT_AUDIO_PREFERENCES,
} from '@/src/types/audio';

const AUDIO_PREFS_KEY = '@unlag/audio_preferences';

interface AudioContextType {
  // State
  isPlaying: boolean;
  isLoading: boolean;
  currentSound: SoundDefinition | null;
  volume: number;
  fadeOutMinutes: number;
  remainingSeconds: number;

  // Actions
  playSound: (sound: SoundDefinition) => Promise<void>;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  setVolume: (volume: number) => void;
  setFadeOutTimer: (minutes: number) => void;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

export function AudioProvider({ children }: { children: ReactNode }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentSound, setCurrentSound] = useState<SoundDefinition | null>(null);
  const [volume, setVolumeState] = useState(DEFAULT_AUDIO_PREFERENCES.lastVolume);
  const [fadeOutMinutes, setFadeOutMinutesState] = useState(
    DEFAULT_AUDIO_PREFERENCES.lastFadeOutMinutes
  );
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fadeStartedRef = useRef(false);

  // Load saved preferences on mount
  useEffect(() => {
    loadPreferences();
  }, []);

  // Handle timer countdown
  useEffect(() => {
    if (remainingSeconds > 0 && isPlaying) {
      timerIntervalRef.current = setInterval(() => {
        setRemainingSeconds((prev) => {
          if (prev <= 1) {
            // Start fade out when timer reaches 0
            if (!fadeStartedRef.current) {
              fadeStartedRef.current = true;
              // Fade out over 30 seconds
              audioService.fadeOut(30000, () => {
                setIsPlaying(false);
                setRemainingSeconds(0);
                fadeStartedRef.current = false;
              });
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
        }
      };
    }
  }, [remainingSeconds, isPlaying]);

  // Clean up audio when app goes to background (optional - we want background play)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, []);

  const handleAppStateChange = (nextAppState: AppStateStatus) => {
    // Audio continues playing in background - no cleanup needed
  };

  const loadPreferences = async () => {
    try {
      const data = await AsyncStorage.getItem(AUDIO_PREFS_KEY);
      if (data) {
        const prefs: AudioPreferences = JSON.parse(data);
        setVolumeState(prefs.lastVolume);
        setFadeOutMinutesState(prefs.lastFadeOutMinutes);
      }
    } catch (error) {
      console.warn('Failed to load audio preferences:', error);
    }
  };

  const savePreferences = async (prefs: Partial<AudioPreferences>) => {
    try {
      const data = await AsyncStorage.getItem(AUDIO_PREFS_KEY);
      const current: AudioPreferences = data
        ? JSON.parse(data)
        : DEFAULT_AUDIO_PREFERENCES;
      const updated = { ...current, ...prefs };
      await AsyncStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(updated));
    } catch (error) {
      console.warn('Failed to save audio preferences:', error);
    }
  };

  const playSound = useCallback(
    async (sound: SoundDefinition) => {
      setIsLoading(true);
      fadeStartedRef.current = false;

      try {
        // loadSound skips reload if same sound is already loaded
        await audioService.loadSound(sound);
        await audioService.setVolume(volume);
        await audioService.play();

        setCurrentSound(sound);
        setIsPlaying(true);

        // Start timer if fadeOutMinutes is set
        if (fadeOutMinutes > 0) {
          setRemainingSeconds(fadeOutMinutes * 60);
        }

        // Save last used sound
        savePreferences({ lastSoundId: sound.id });
      } catch (error) {
        console.error('Failed to play sound:', error);
        // Only clear state if nothing was playing before
        if (!currentSound || currentSound.id !== sound.id) {
          setCurrentSound(null);
          setIsPlaying(false);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [volume, fadeOutMinutes, currentSound]
  );

  const pause = useCallback(() => {
    audioService.pause();
    setIsPlaying(false);
    // Pause timer by clearing interval (state preserved)
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
  }, []);

  const resume = useCallback(() => {
    audioService.resume();
    setIsPlaying(true);
  }, []);

  const stop = useCallback(() => {
    audioService.stop();
    setIsPlaying(false);
    setCurrentSound(null);
    setRemainingSeconds(0);
    fadeStartedRef.current = false;
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
  }, []);

  const setVolume = useCallback((newVolume: number) => {
    const clampedVolume = Math.max(0, Math.min(1, newVolume));
    setVolumeState(clampedVolume);
    audioService.setVolume(clampedVolume);
    savePreferences({ lastVolume: clampedVolume });
  }, []);

  const setFadeOutTimer = useCallback(
    (minutes: number) => {
      setFadeOutMinutesState(minutes);
      savePreferences({ lastFadeOutMinutes: minutes });

      // If already playing, update the timer
      if (isPlaying && minutes > 0) {
        setRemainingSeconds(minutes * 60);
        fadeStartedRef.current = false;
      } else if (minutes === 0) {
        setRemainingSeconds(0);
      }
    },
    [isPlaying]
  );

  return (
    <AudioContext.Provider
      value={{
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
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  const context = useContext(AudioContext);
  if (context === undefined) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
}
