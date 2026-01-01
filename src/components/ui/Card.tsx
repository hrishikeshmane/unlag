import { View, ViewProps, Pressable } from 'react-native';
import { useTheme } from '@/src/context/ThemeContext';

interface CardProps extends ViewProps {
  bordered?: boolean;
  highlighted?: boolean;
  onPress?: () => void;
  children: React.ReactNode;
}

export function Card({
  bordered = true,
  highlighted = false,
  onPress,
  children,
  style,
  ...props
}: CardProps) {
  const { colors } = useTheme();

  const cardStyle = {
    backgroundColor: 'transparent',
    borderWidth: bordered ? (highlighted ? 2 : 1) : 0,
    borderColor: highlighted ? colors.accent : colors.border,
    padding: 24,
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          cardStyle,
          pressed && { borderColor: colors.borderHover },
          style,
        ]}
        {...props}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[cardStyle, style]} {...props}>
      {children}
    </View>
  );
}

interface ActivityCardProps {
  type: 'light' | 'sleep' | 'caffeine' | 'melatonin';
  children: React.ReactNode;
  onPress?: () => void;
}

export function ActivityCard({ type, children, onPress }: ActivityCardProps) {
  const { colors, isDark } = useTheme();

  const activityColors = {
    light: isDark ? '#FFB800' : '#F59E0B',
    sleep: isDark ? '#6366F1' : '#4F46E5',
    caffeine: isDark ? '#8B4513' : '#92400E',
    melatonin: isDark ? '#9333EA' : '#7C3AED',
  };

  const accentColor = activityColors[type];

  const content = (
    <View
      style={{
        borderWidth: 1,
        borderColor: colors.border,
        borderLeftWidth: 3,
        borderLeftColor: accentColor,
        padding: 16,
      }}
    >
      {children}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          pressed && { opacity: 0.8 },
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return content;
}
