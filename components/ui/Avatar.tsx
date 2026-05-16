import React from 'react';
import { View, Text, Image, ImageSourcePropType } from 'react-native';

interface AvatarProps {
  uri?: string | null;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeMap = {
  sm: { container: 'w-8 h-8 rounded-full', text: 'text-sm font-bold' },
  md: { container: 'w-10 h-10 rounded-full', text: 'text-base font-bold' },
  lg: { container: 'w-14 h-14 rounded-full', text: 'text-xl font-bold' },
  xl: { container: 'w-20 h-20 rounded-full', text: 'text-2xl font-bold' },
};

const sizePx = { sm: 32, md: 40, lg: 56, xl: 80 };

function getInitials(name?: string) {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Avatar({ uri, name, size = 'md' }: AvatarProps) {
  const s = sizeMap[size];
  const px = sizePx[size];

  if (uri) {
    return (
      <Image
        source={{ uri }}
        className={s.container}
        style={{ width: px, height: px, borderRadius: px / 2 }}
      />
    );
  }

  return (
    <View
      className={`${s.container} bg-primary/10 items-center justify-center`}
      style={{ width: px, height: px, borderRadius: px / 2 }}
    >
      <Text className={`${s.text} text-primary`}>{getInitials(name)}</Text>
    </View>
  );
}
