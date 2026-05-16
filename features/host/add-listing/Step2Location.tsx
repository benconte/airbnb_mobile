import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import { locationSchema, type LocationForm } from './types';

interface Props {
  defaultValues: LocationForm;
  onChange: (data: LocationForm) => void;
  /** Pass ref so the orchestrator can trigger validation */
  onFormReady: (validate: () => Promise<boolean>) => void;
}

export function Step2Location({ defaultValues, onChange, onFormReady }: Props) {
  const {
    control,
    trigger,
    getValues,
    formState: { errors },
  } = useForm<LocationForm>({
    resolver: zodResolver(locationSchema),
    defaultValues,
    mode: 'onChange',
  });

  React.useEffect(() => {
    onFormReady(async () => {
      const ok = await trigger();
      if (ok) onChange(getValues());
      return ok;
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.wrap}>
      {/* Location */}
      <View style={styles.field}>
        <Text style={styles.label}>Location *</Text>
        <Controller
          control={control}
          name="location"
          render={({ field }) => (
            <View style={[styles.inputRow, errors.location && styles.inputError]}>
              <Ionicons name="location-outline" size={18} color={Colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="e.g. Cape Town, South Africa"
                placeholderTextColor={Colors.textMuted}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                returnKeyType="next"
              />
            </View>
          )}
        />
        {errors.location && <Text style={styles.errorMsg}>{errors.location.message}</Text>}
      </View>

      {/* Guests */}
      <View style={styles.field}>
        <Text style={styles.label}>Max Guests *</Text>
        <Controller
          control={control}
          name="guests"
          render={({ field }) => (
            <View style={[styles.inputRow, errors.guests && styles.inputError]}>
              <Ionicons name="people-outline" size={18} color={Colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="4"
                placeholderTextColor={Colors.textMuted}
                keyboardType="number-pad"
                value={field.value ? String(field.value) : ''}
                onChangeText={(v) => field.onChange(parseInt(v, 10) || 0)}
                onBlur={field.onBlur}
              />
            </View>
          )}
        />
        {errors.guests && <Text style={styles.errorMsg}>{errors.guests.message}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 18 },
  field: { gap: 6 },
  label: {
    fontSize: 13,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  inputError: { borderColor: Colors.error },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: FontFamily.sans,
    color: Colors.textPrimary,
    padding: 0,
  },
  errorMsg: {
    fontSize: 11,
    fontFamily: FontFamily.sans,
    color: Colors.error,
  },
});
