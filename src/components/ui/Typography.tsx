import { Text, TextProps, TextStyle } from 'react-native';
import { useTheme } from '@/src/context/ThemeContext';

type TypographyVariant = 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'bodyLg' | 'small' | 'caption';
type TypographyColor = 'default' | 'muted' | 'accent' | 'inverse';

interface TypographyProps extends Omit<TextProps, 'style'> {
  variant?: TypographyVariant;
  color?: TypographyColor;
  style?: TextStyle;
  className?: string;
}

const variantStyles: Record<TypographyVariant, TextStyle> = {
  display: {
    fontSize: 48,
    lineHeight: 52,
    fontWeight: '700',
    letterSpacing: -0.02 * 48,
  },
  h1: {
    fontSize: 36,
    lineHeight: 40,
    fontWeight: '700',
    letterSpacing: -0.02 * 36,
  },
  h2: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '600',
    letterSpacing: -0.01 * 28,
  },
  h3: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
    letterSpacing: -0.01 * 22,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
  },
  bodyLg: {
    fontSize: 18,
    lineHeight: 28,
    fontWeight: '400',
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    letterSpacing: 0.05 * 12,
    textTransform: 'uppercase',
  },
};

export function Typography({
  variant = 'body',
  color = 'default',
  style,
  children,
  ...props
}: TypographyProps) {
  const { colors } = useTheme();

  const colorValue = {
    default: colors.foreground,
    muted: colors.mutedForeground,
    accent: colors.accent,
    inverse: colors.background,
  }[color];

  return (
    <Text
      style={[
        variantStyles[variant],
        { color: colorValue },
        style,
      ]}
      {...props}
    >
      {children}
    </Text>
  );
}

// Convenience components
export function H1(props: Omit<TypographyProps, 'variant'>) {
  return <Typography variant="h1" {...props} />;
}

export function H2(props: Omit<TypographyProps, 'variant'>) {
  return <Typography variant="h2" {...props} />;
}

export function H3(props: Omit<TypographyProps, 'variant'>) {
  return <Typography variant="h3" {...props} />;
}

export function Body(props: Omit<TypographyProps, 'variant'>) {
  return <Typography variant="body" {...props} />;
}

export function Caption(props: Omit<TypographyProps, 'variant'>) {
  return <Typography variant="caption" {...props} />;
}
