import { useEffect, useRef } from 'react';
import { View, Animated, ViewStyle } from 'react-native';
import { useTheme } from '@/src/context/ThemeContext';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function Skeleton({ width = '100%', height = 16, borderRadius = 0, style }: SkeletonProps) {
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.6,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.muted,
          opacity,
        },
        style,
      ]}
    />
  );
}

// Dashboard skeleton components
export function DashboardSkeleton() {
  const { colors } = useTheme();

  return (
    <View style={{ paddingHorizontal: 24, paddingTop: 32 }}>
      {/* Trip card skeleton */}
      <View
        style={{
          borderWidth: 1,
          borderColor: colors.border,
          padding: 24,
          marginBottom: 24,
        }}
      >
        {/* Route skeleton */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <Skeleton width={60} height={32} />
          <View style={{ flex: 1, marginHorizontal: 16 }}>
            <Skeleton height={1} />
          </View>
          <Skeleton width={60} height={32} />
        </View>

        {/* Cities skeleton */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: 20,
          }}
        >
          <Skeleton width={80} height={16} />
          <Skeleton width={80} height={16} />
        </View>

        {/* Date & countdown skeleton */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 16,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          <View>
            <Skeleton width={60} height={12} style={{ marginBottom: 6 }} />
            <Skeleton width={100} height={16} />
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Skeleton width={60} height={12} style={{ marginBottom: 6 }} />
            <Skeleton width={40} height={28} />
          </View>
        </View>
      </View>

      {/* Progress skeleton */}
      <View style={{ marginBottom: 24 }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: 8,
          }}
        >
          <Skeleton width={100} height={12} />
          <Skeleton width={40} height={12} />
        </View>
        <Skeleton height={4} />
      </View>

      {/* Upcoming activities skeleton */}
      <View style={{ marginBottom: 32 }}>
        <Skeleton width={80} height={12} style={{ marginBottom: 12 }} />
        {[1, 2].map((i) => (
          <View
            key={i}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <Skeleton width={4} height={32} style={{ marginRight: 16 }} />
            <View style={{ flex: 1 }}>
              <Skeleton width={150} height={16} style={{ marginBottom: 4 }} />
              <Skeleton width={60} height={12} />
            </View>
          </View>
        ))}
      </View>

      {/* Button skeleton */}
      <Skeleton height={48} />
    </View>
  );
}

// Settings skeleton
export function SettingsSkeleton() {
  const { colors } = useTheme();

  return (
    <View>
      {[1, 2, 3].map((section) => (
        <View key={section} style={{ paddingHorizontal: 24, paddingTop: 24 }}>
          <Skeleton width={80} height={12} style={{ marginBottom: 12 }} />
          <View style={{ gap: 8 }}>
            {[1, 2, 3].map((item) => (
              <View
                key={item}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Skeleton width={100} height={16} style={{ flex: 1 }} />
                <Skeleton width={20} height={20} />
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

// Schedule skeleton
export function ScheduleSkeleton() {
  const { colors } = useTheme();

  return (
    <View style={{ flex: 1 }}>
      {/* Day selector skeleton */}
      <View
        style={{
          flexDirection: 'row',
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        {[1, 2, 3, 4, 5].map((i) => (
          <View
            key={i}
            style={{
              width: 52,
              height: 70,
              marginRight: 8,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
              padding: 8,
            }}
          >
            <Skeleton width={24} height={12} style={{ marginBottom: 4 }} />
            <Skeleton width={20} height={18} />
          </View>
        ))}
      </View>

      {/* Day label skeleton */}
      <View style={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: 8 }}>
        <Skeleton width={80} height={24} style={{ marginBottom: 8 }} />
        <Skeleton width={160} height={14} />
      </View>

      {/* Activities skeleton */}
      <View style={{ paddingHorizontal: 24 }}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={{ flexDirection: 'row', marginTop: 16 }}>
            {/* Timeline */}
            <View style={{ width: 24, alignItems: 'center' }}>
              <Skeleton width={12} height={12} borderRadius={6} />
              <Skeleton width={2} height={80} style={{ marginTop: 4 }} />
            </View>

            {/* Content */}
            <View style={{ flex: 1, marginLeft: 16, paddingBottom: 16 }}>
              <View style={{ flexDirection: 'row', marginBottom: 6 }}>
                <Skeleton width={60} height={14} />
                <Skeleton width={40} height={14} style={{ marginLeft: 8 }} />
              </View>
              <View
                style={{
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderLeftWidth: 3,
                  padding: 16,
                }}
              >
                <View style={{ flexDirection: 'row', marginBottom: 8 }}>
                  <Skeleton width={24} height={24} style={{ marginRight: 8 }} />
                  <Skeleton width={120} height={18} />
                </View>
                <Skeleton width="90%" height={14} style={{ marginBottom: 4 }} />
                <Skeleton width="70%" height={14} />
              </View>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

// Airport search loading indicator
export function AirportSearchSkeleton() {
  const { colors } = useTheme();

  return (
    <View style={{ paddingHorizontal: 20 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 16,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            gap: 12,
          }}
        >
          <Skeleton width={50} height={24} />
          <View style={{ flex: 1 }}>
            <Skeleton width={100} height={16} style={{ marginBottom: 4 }} />
            <Skeleton width={180} height={13} />
          </View>
        </View>
      ))}
    </View>
  );
}
