import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import type { PhotoEntry } from './types';

interface Props {
  photos: PhotoEntry[];
  onChange: (photos: PhotoEntry[]) => void;
}

export function Step5Photos({ photos, onChange }: Props) {
  const pickImages = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Please allow photo library access.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.85,
    });
    if (!result.canceled) {
      const newPhotos: PhotoEntry[] = result.assets.map((a) => ({
        localId: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        uri: a.uri,
        status: 'pending',
      }));
      onChange([...photos, ...newPhotos]);
    }
  };

  const remove = (localId: string) =>
    onChange(photos.filter((p) => p.localId !== localId));

  return (
    <View style={styles.wrap}>
      <Text style={styles.hint}>
        Photos are uploaded when you publish. Add at least 1 photo.
      </Text>

      <View style={styles.grid}>
        {/* Existing photos */}
        {photos.map((p) => (
          <View key={p.localId} style={styles.thumb}>
            <Image source={{ uri: p.uri }} style={styles.thumbImg} contentFit="cover" />
            <TouchableOpacity style={styles.removeBtn} onPress={() => remove(p.localId)}>
              <Ionicons name="close-circle" size={20} color="#fff" />
            </TouchableOpacity>
            {p.status === 'done' && (
              <View style={styles.doneTag}>
                <Text style={styles.doneText}>✓</Text>
              </View>
            )}
          </View>
        ))}

        {/* Add button */}
        <TouchableOpacity style={styles.addThumb} onPress={pickImages} activeOpacity={0.75}>
          <Ionicons name="cloud-upload-outline" size={26} color={Colors.textMuted} />
          <Text style={styles.addText}>Add Photos</Text>
        </TouchableOpacity>
      </View>

      {photos.length === 0 && (
        <View style={styles.empty}>
          <Ionicons name="image-outline" size={40} color={Colors.textMuted} />
          <Text style={styles.emptyText}>No photos yet</Text>
          <Text style={styles.emptyHint}>Tap "Add Photos" above to get started</Text>
        </View>
      )}

      <Text style={styles.count}>{photos.length} photo{photos.length !== 1 ? 's' : ''} added</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  hint: { fontSize: 13, fontFamily: FontFamily.sans, color: Colors.textMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },

  thumb: {
    width: 90,
    height: 90,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  thumbImg: { width: '100%', height: '100%' },
  removeBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 10,
  },
  doneTag: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: Colors.success,
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  doneText: { fontSize: 9, fontFamily: FontFamily.bold, color: '#fff' },

  addThumb: {
    width: 90,
    height: 90,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
  },
  addText: { fontSize: 10, fontFamily: FontFamily.medium, color: Colors.textMuted },

  empty: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 6,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
  },
  emptyText: { fontSize: 14, fontFamily: FontFamily.medium, color: Colors.textSecondary },
  emptyHint: { fontSize: 12, fontFamily: FontFamily.sans, color: Colors.textMuted },
  count: { fontSize: 12, fontFamily: FontFamily.sans, color: Colors.textMuted },
});
