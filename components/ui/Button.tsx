import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  TouchableOpacityProps,
  View,
} from 'react-native';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<Variant, { container: string; text: string }> = {
  primary: {
    container: 'bg-primary active:bg-primary-dark',
    text: 'text-white font-bold',
  },
  secondary: {
    container: 'bg-surface border border-border-light active:bg-divider',
    text: 'text-text-primary font-medium',
  },
  outline: {
    container: 'border border-primary active:bg-primary/10',
    text: 'text-primary font-medium',
  },
  ghost: {
    container: 'active:bg-divider',
    text: 'text-text-primary font-medium',
  },
  destructive: {
    container: 'bg-error active:bg-red-700',
    text: 'text-white font-bold',
  },
};

const sizeClasses: Record<Size, { container: string; text: string }> = {
  sm: { container: 'h-9 px-3 rounded-md', text: 'text-sm' },
  md: { container: 'h-12 px-5 rounded-lg', text: 'text-base' },
  lg: { container: 'h-14 px-6 rounded-xl', text: 'text-lg' },
};

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  fullWidth = false,
  disabled,
  className,
  ...props
}: ButtonProps) {
  const v = variantClasses[variant];
  const s = sizeClasses[size];
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      {...props}
      disabled={isDisabled}
      activeOpacity={0.8}
      className={`flex-row items-center justify-center ${v.container} ${s.container} ${fullWidth ? 'w-full' : ''} ${isDisabled ? 'opacity-50' : ''} ${className ?? ''}`}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' || variant === 'destructive' ? '#fff' : '#FF385C'}
        />
      ) : (
        <>
          {icon && <View className="mr-2">{icon}</View>}
          <Text className={`${v.text} ${s.text}`}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}
