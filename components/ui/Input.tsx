import React, { useState } from 'react';
import {
  TextInput,
  TextInputProps,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightIconPress?: () => void;
}

export function Input({
  label,
  error,
  hint,
  leftIcon,
  rightIcon,
  onRightIconPress,
  secureTextEntry,
  ...props
}: InputProps) {
  const [passwordVisible, setPasswordVisible] = useState(false);

  const isPassword = secureTextEntry;
  const showSecure = isPassword ? !passwordVisible : false;

  return (
    <View className="mb-4">
      {label && (
        <Text className="mb-1.5 text-sm font-medium text-text-primary">
          {label}
        </Text>
      )}
      <View
        className={`flex-row items-center rounded-lg border bg-white px-3 ${
          error ? 'border-error' : 'border-border-light'
        }`}
      >
        {leftIcon && (
          <Ionicons
            name={leftIcon}
            size={18}
            color="#9CA3AF"
            style={{ marginRight: 8 }}
          />
        )}
        <TextInput
          {...props}
          secureTextEntry={isPassword ? !passwordVisible : false}
          className="flex-1 py-3.5 text-base text-text-primary"
          placeholderTextColor="#9CA3AF"
          autoCapitalize={props.autoCapitalize ?? 'none'}
        />
        {isPassword && (
          <TouchableOpacity onPress={() => setPasswordVisible((v) => !v)}>
            <Ionicons
              name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color="#9CA3AF"
            />
          </TouchableOpacity>
        )}
        {rightIcon && !isPassword && (
          <TouchableOpacity onPress={onRightIconPress}>
            <Ionicons name={rightIcon} size={18} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>
      {error && (
        <Text className="mt-1 text-xs text-error">{error}</Text>
      )}
      {hint && !error && (
        <Text className="mt-1 text-xs text-text-muted">{hint}</Text>
      )}
    </View>
  );
}
