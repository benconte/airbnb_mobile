import React from 'react';
import { View, ViewProps } from 'react-native';

interface CardProps extends ViewProps {
  elevated?: boolean;
  padded?: boolean;
}

export function Card({ elevated = false, padded = true, className, children, ...props }: CardProps) {
  return (
    <View
      {...props}
      className={`rounded-xl bg-white ${padded ? 'p-4' : ''} ${
        elevated
          ? 'shadow-md'
          : 'border border-border-light'
      } ${className ?? ''}`}
    >
      {children}
    </View>
  );
}
