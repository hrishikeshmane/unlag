import { useState } from 'react';
import {
  View,
  TextInput,
  TextInputProps,
  Text,
  Pressable,
} from 'react-native';
import { useTheme } from '@/src/context/ThemeContext';

interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  helperText?: string;
}

export function Input({
  label,
  error,
  helperText,
  onFocus,
  onBlur,
  ...props
}: InputProps) {
  const { colors } = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  const handleFocus = (e: any) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  return (
    <View style={{ width: '100%' }}>
      {label && (
        <Text
          style={{
            color: colors.mutedForeground,
            fontSize: 12,
            fontWeight: '500',
            textTransform: 'uppercase',
            letterSpacing: 0.6,
            marginBottom: 8,
          }}
        >
          {label}
        </Text>
      )}
      <View
        style={{
          backgroundColor: colors.input,
          borderWidth: 1,
          borderColor: error
            ? '#EF4444'
            : isFocused
            ? colors.accent
            : colors.border,
        }}
      >
        <TextInput
          style={{
            color: colors.foreground,
            fontSize: 16,
            paddingHorizontal: 16,
            paddingVertical: 14,
            height: 52,
          }}
          placeholderTextColor={colors.mutedForeground}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...props}
        />
      </View>
      {(error || helperText) && (
        <Text
          style={{
            color: error ? '#EF4444' : colors.mutedForeground,
            fontSize: 12,
            marginTop: 6,
          }}
        >
          {error || helperText}
        </Text>
      )}
    </View>
  );
}

interface SelectInputProps {
  label?: string;
  value: string;
  placeholder?: string;
  onPress: () => void;
  error?: string;
}

export function SelectInput({
  label,
  value,
  placeholder,
  onPress,
  error,
}: SelectInputProps) {
  const { colors } = useTheme();

  return (
    <View style={{ width: '100%' }}>
      {label && (
        <Text
          style={{
            color: colors.mutedForeground,
            fontSize: 12,
            fontWeight: '500',
            textTransform: 'uppercase',
            letterSpacing: 0.6,
            marginBottom: 8,
          }}
        >
          {label}
        </Text>
      )}
      <Pressable
        onPress={onPress}
        style={{
          backgroundColor: colors.input,
          borderWidth: 1,
          borderColor: error ? '#EF4444' : colors.border,
          paddingHorizontal: 16,
          paddingVertical: 14,
          height: 52,
          justifyContent: 'center',
        }}
      >
        <Text
          style={{
            color: value ? colors.foreground : colors.mutedForeground,
            fontSize: 16,
          }}
        >
          {value || placeholder}
        </Text>
      </Pressable>
      {error && (
        <Text
          style={{
            color: '#EF4444',
            fontSize: 12,
            marginTop: 6,
          }}
        >
          {error}
        </Text>
      )}
    </View>
  );
}
