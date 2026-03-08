import React from 'react';
import { Activity, Flower2, Circle, CloudRain, Waves, Music } from 'lucide-react-native';

const SOUND_ICON_MAP: Record<string, React.ComponentType<any>> = {
  'activity': Activity,
  'flower-2': Flower2,
  'circle': Circle,
  'cloud-rain': CloudRain,
  'waves': Waves,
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
