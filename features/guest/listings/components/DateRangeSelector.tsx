import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Pressable,
  Platform,
  StyleSheet,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, FontFamily, FontSize } from '@/constants/theme';

function formatDisplay(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

interface Props {
  checkIn: Date | null;
  checkOut: Date | null;
  onCheckInChange: (d: Date) => void;
  onCheckOutChange: (d: Date) => void;
  checkInError?: string;
  checkOutError?: string;
}

export function DateRangeSelector({
  checkIn,
  checkOut,
  onCheckInChange,
  onCheckOutChange,
  checkInError,
  checkOutError,
}: Props) {
  const [pickerTarget, setPickerTarget] = useState<'checkIn' | 'checkOut' | null>(null);
  const [tempDate, setTempDate] = useState<Date>(new Date());

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  function openPicker(target: 'checkIn' | 'checkOut') {
    const current = target === 'checkIn' ? checkIn : checkOut;
    setTempDate(current ?? today);
    setPickerTarget(target);
  }

  function applyDate(date: Date) {
    if (pickerTarget === 'checkIn') onCheckInChange(date);
    else if (pickerTarget === 'checkOut') onCheckOutChange(date);
  }

  function handlePickerChange(_: any, date?: Date) {
    if (Platform.OS === 'android') {
      setPickerTarget(null);
      if (date) applyDate(date);
    } else {
      if (date) setTempDate(date);
    }
  }

  function confirmIOS() {
    applyDate(tempDate);
    setPickerTarget(null);
  }

  const minForCheckout = checkIn
    ? new Date(checkIn.getTime() + 86_400_000) // +1 day
    : new Date(today.getTime() + 86_400_000);

  return (
    <>
      <View style={s.row}>
        {/* Check-in */}
        <TouchableOpacity
          style={[s.box, checkInError ? s.boxError : null]}
          onPress={() => openPicker('checkIn')}
          activeOpacity={0.7}
        >
          <View style={s.boxHeader}>
            <Ionicons name="calendar-outline" size={15} color={Colors.textSecondary} />
            <Text style={s.boxLabel}>Check-in</Text>
          </View>
          <Text style={checkIn ? s.boxValue : s.boxPlaceholder}>
            {checkIn ? formatDisplay(checkIn) : 'Select date'}
          </Text>
        </TouchableOpacity>

        <View style={s.arrow}>
          <Ionicons name="arrow-forward" size={16} color={Colors.textMuted} />
        </View>

        {/* Check-out */}
        <TouchableOpacity
          style={[s.box, checkOutError ? s.boxError : null]}
          onPress={() => openPicker('checkOut')}
          activeOpacity={0.7}
        >
          <View style={s.boxHeader}>
            <Ionicons name="calendar-outline" size={15} color={Colors.textSecondary} />
            <Text style={s.boxLabel}>Check-out</Text>
          </View>
          <Text style={checkOut ? s.boxValue : s.boxPlaceholder}>
            {checkOut ? formatDisplay(checkOut) : 'Select date'}
          </Text>
        </TouchableOpacity>
      </View>

      {(checkInError || checkOutError) && (
        <Text style={s.error}>{checkInError || checkOutError}</Text>
      )}

      {/* Android: renders as native dialog automatically */}
      {pickerTarget !== null && Platform.OS === 'android' && (
        <DateTimePicker
          value={tempDate}
          mode="date"
          display="default"
          onChange={handlePickerChange}
          minimumDate={pickerTarget === 'checkOut' ? minForCheckout : today}
        />
      )}

      {/* iOS: modal spinner */}
      {pickerTarget !== null && Platform.OS === 'ios' && (
        <Modal transparent animationType="fade" visible statusBarTranslucent>
          <Pressable style={s.overlay} onPress={() => setPickerTarget(null)}>
            <Pressable style={s.sheet}>
              <View style={s.sheetHeader}>
                <TouchableOpacity onPress={() => setPickerTarget(null)}>
                  <Text style={s.cancelBtn}>Cancel</Text>
                </TouchableOpacity>
                <Text style={s.sheetTitle}>
                  {pickerTarget === 'checkIn' ? 'Check-in Date' : 'Check-out Date'}
                </Text>
                <TouchableOpacity onPress={confirmIOS}>
                  <Text style={s.doneBtn}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={tempDate}
                mode="date"
                display="spinner"
                onChange={handlePickerChange}
                minimumDate={pickerTarget === 'checkOut' ? minForCheckout : today}
                style={s.picker}
                themeVariant="light"
              />
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  box: {
    flex: 1,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    padding: 12,
  },
  boxError: { borderColor: Colors.error },
  boxHeader: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 6 },
  boxLabel: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  boxValue: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.semibold,
    color: Colors.textPrimary,
  },
  boxPlaceholder: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
  },
  arrow: { padding: 4, marginTop: 8 },
  error: { fontSize: 12, color: Colors.error, marginTop: 6, fontFamily: FontFamily.sans },
  // iOS modal
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sheetTitle: { fontSize: 16, fontFamily: FontFamily.bold, color: Colors.textPrimary },
  cancelBtn: { fontSize: 15, fontFamily: FontFamily.sans, color: Colors.textSecondary },
  doneBtn: { fontSize: 15, fontFamily: FontFamily.bold, color: Colors.primary },
  picker: { width: '100%' },
});
