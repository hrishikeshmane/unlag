import { Pressable, Text, View, ViewStyle, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import { useTheme } from '@/src/context/ThemeContext';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';
type ButtonSize = 'sm' | 'default' | 'lg';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'default',
  disabled = false,
  loading = false,
  fullWidth = false,
}: ButtonProps) {
  const { colors } = useTheme();
  const [pressed, setPressed] = useState(false);

  const sizeStyles: Record<ButtonSize, { paddingVertical: number; fontSize: number }> = {
    sm: { paddingVertical: 8, fontSize: 14 },
    default: { paddingVertical: 12, fontSize: 16 },
    lg: { paddingVertical: 16, fontSize: 18 },
  };

  const getBackgroundColor = (): string => {
    if (disabled) {
      return variant === 'primary' ? colors.muted : 'transparent';
    }
    return variant === 'primary' ? colors.accent : 'transparent';
  };

  const getTextColor = (): string => {
    if (disabled) {
      return colors.mutedForeground;
    }
    switch (variant) {
      case 'primary':
        return colors.accentForeground;
      case 'secondary':
        return colors.foreground;
      case 'ghost':
        return colors.mutedForeground;
    }
  };

  const getBorderStyle = (): ViewStyle => {
    if (variant === 'secondary') {
      return {
        borderWidth: 1,
        borderColor: disabled ? colors.border : colors.foreground,
      };
    }
    return {};
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      disabled={disabled || loading}
    >
      <View
        style={[
          {
            backgroundColor: getBackgroundColor(),
            paddingVertical: sizeStyles[size].paddingVertical,
            paddingHorizontal: variant === 'primary' ? 24 : variant === 'secondary' ? 24 : 16,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
            width: fullWidth ? '100%' : 'auto',
            transform: [{ translateY: pressed ? 1 : 0 }],
          },
          getBorderStyle(),
        ]}
      >
        {loading ? (
          <ActivityIndicator color={getTextColor()} />
        ) : (
          <View style={{ alignItems: 'center' }}>
            <Text
              style={{
                color: getTextColor(),
                fontSize: sizeStyles[size].fontSize,
                fontWeight: '600',
                textTransform: 'uppercase',
                letterSpacing: sizeStyles[size].fontSize * 0.1,
              }}
            >
              {title}
            </Text>
            {variant !== 'primary' && (
              <View
                style={{
                  height: 2,
                  backgroundColor: colors.accent,
                  marginTop: 4,
                  width: pressed ? '100%' : '0%',
                }}
              />
            )}
          </View>
        )}
      </View>
    </Pressable>
  );
}
