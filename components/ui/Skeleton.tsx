import React from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useEffect } from 'react';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  rounded?: boolean;
  className?: string;
}

export function Skeleton({
  width,
  height = 16,
  rounded = false,
  className,
}: SkeletonProps) {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.4, { duration: 800, easing: Easing.ease }),
      -1,
      true,
    );
  }, [opacity]);

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        animStyle,
        {
          width: width as number,
          height,
          borderRadius: rounded ? 9999 : 8,
          backgroundColor: '#E5E7EB',
        },
      ]}
      className={className}
    />
  );
}

/** Pre-built skeleton for a listing card */
export function ListingCardSkeleton() {
  return (
    <View className="mb-5">
      <Skeleton height={220} rounded={false} className="rounded-xl w-full mb-3" />
      <Skeleton width={180} height={14} className="mb-2" />
      <Skeleton width={120} height={12} className="mb-2" />
      <Skeleton width={80} height={14} />
    </View>
  );
}
