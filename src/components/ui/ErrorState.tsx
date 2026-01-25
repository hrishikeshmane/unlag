import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { H3, Body, Caption } from './Typography';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  compact?: boolean;
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'We couldn\'t load this content. Please try again.',
  onRetry,
  compact = false,
}: ErrorStateProps) {
  const { colors } = useTheme();

  if (compact) {
    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          padding: 12,
          backgroundColor: colors.muted,
          borderLeftWidth: 3,
          borderLeftColor: '#EF4444',
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, color: '#EF4444', fontWeight: '500' }}>
            {title}
          </Text>
          {message && (
            <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 2 }}>
              {message}
            </Text>
          )}
        </View>
        {onRetry && (
          <Pressable
            onPress={onRetry}
            style={{
              paddingVertical: 6,
              paddingHorizontal: 12,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Text style={{ fontSize: 12, color: colors.foreground }}>Retry</Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: '#FEE2E2',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <Text style={{ fontSize: 24 }}>!</Text>
      </View>
      <H3 style={{ textAlign: 'center', marginBottom: 8 }}>{title}</H3>
      <Body
        color="muted"
        style={{ textAlign: 'center', marginBottom: 24, maxWidth: 280 }}
      >
        {message}
      </Body>
      {onRetry && (
        <Pressable
          onPress={onRetry}
          style={{
            paddingVertical: 12,
            paddingHorizontal: 24,
            backgroundColor: colors.accent,
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: '600',
              color: colors.accentForeground,
            }}
          >
            Try Again
          </Text>
        </Pressable>
      )}
    </View>
  );
}
