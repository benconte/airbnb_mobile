import React from 'react';
import { View, Text } from 'react-native';

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info' | 'primary';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
}

const variantMap: Record<BadgeVariant, string> = {
  default: 'bg-divider text-text-secondary',
  primary: 'bg-primary/10 text-primary',
  success: 'bg-emerald-50 text-success',
  warning: 'bg-amber-50 text-warning',
  error: 'bg-red-50 text-error',
  info: 'bg-blue-50 text-info',
};

export function Badge({ label, variant = 'default', size = 'sm' }: BadgeProps) {
  return (
    <View
      className={`rounded-full ${size === 'sm' ? 'px-2 py-0.5' : 'px-3 py-1'} ${variantMap[variant]}`}
    >
      <Text className={`font-medium ${size === 'sm' ? 'text-xs' : 'text-sm'} ${variantMap[variant].split(' ')[1]}`}>
        {label}
      </Text>
    </View>
  );
}
