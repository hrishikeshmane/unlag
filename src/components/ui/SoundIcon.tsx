import React from 'react';
import { Activity, CloudRain, Waves, Fan, Flame, Music } from 'lucide-react-native';

const SOUND_ICON_MAP: Record<string, React.ComponentType<any>> = {
  'activity': Activity,
  'cloud-rain': CloudRain,
  'waves': Waves,
  'fan': Fan,
  'flame': Flame,
};

interface SoundIconProps {
  name: string;
  size?: number;
  color?: string;
}

export function SoundIcon({ name, size = 24, color }: SoundIconProps) {
  const IconComponent = SOUND_ICON_MAP[name] || Music;
  return <IconComponent size={size} color={color} />;
}
