import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Colors, FontFamily, Radius, Shadow } from '@/constants/theme';
import {
  useHostListings,
  useUpdateListing,
  useUploadListingPhoto,
  useDeleteListingPhoto,
} from '@/features/host/hooks/useHostData';
import type { HostListing, ListingPhoto } from '@/features/host/types/host';

// ── Validation schema (mirrors web) ──────────────────────────────────────────

const schema = z.object({
  title: z.string().min(10, 'At least 10 characters required'),
  description: z.string().min(30, 'At least 30 characters required'),
  location: z.string().min(1, 'Location is required'),
  pricePerNight: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid price')
    .refine((v) => parseFloat(v) >= 1, 'Min price is $1'),
  guests: z
    .string()
    .regex(/^\d+$/, 'Enter a valid number')
    .refine((v) => parseInt(v, 10) >= 1, 'Min 1 guest'),
});

type FormValues = z.infer<typeof schema>;

// ── Field wrapper ─────────────────────────────────────────────────────────────

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={f.field}>
      <Text style={f.label}>{label}</Text>
      {children}
      {error && <Text style={f.error}>{error}</Text>}
    </View>
  );
}

const f = StyleSheet.create({
  field: { gap: 6 },
  label: {
    fontSize: 13,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
  },
  error: { fontSize: 12, color: Colors.error },
});

// ── Photo strip ───────────────────────────────────────────────────────────────

function PhotoStrip({
  listing,
  uploading,
  deleting,
  onAdd,
  onDelete,
}: {
  listing: HostListing;
  uploading: boolean;
  deleting: boolean;
  onAdd: () => void;
  onDelete: (photo: ListingPhoto) => void;
}) {
  return (
    <View>
      <Text style={ps.heading}>Photos</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={ps.strip}
      >
        {listing.photos.map((photo) => (
          <Animated.View key={photo.id} entering={FadeIn} style={ps.thumb}>
            <Image
              source={{ uri: photo.url }}
              style={ps.img}
              contentFit="cover"
              transition={300}
            />
            <TouchableOpacity
              style={ps.del}
              onPress={() => onDelete(photo)}
              disabled={deleting}
              activeOpacity={0.8}
            >
              {deleting ? (
                <ActivityIndicator size={12} color="#fff" />
              ) : (
                <Ionicons name="close" size={14} color="#fff" />
              )}
            </TouchableOpacity>
          </Animated.View>
        ))}

        {/* Add button — hidden if at max */}
        {listing.photos.length < 5 && (
          <TouchableOpacity
            style={ps.add}
            onPress={onAdd}
            disabled={uploading}
            activeOpacity={0.8}
          >
            {uploading ? (
              <ActivityIndicator size={20} color={Colors.primary} />
            ) : (
              <>
                <Ionicons name="camera-outline" size={22} color={Colors.primary} />
                <Text style={ps.addLabel}>Add Photo</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </ScrollView>
      <Text style={ps.hint}>{listing.photos.length}/5 photos</Text>
    </View>
  );
}

const ps = StyleSheet.create({
  heading: {
    fontSize: 15,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    marginBottom: 10,
  },
  strip: { gap: 10, paddingBottom: 4 },
  thumb: {
    width: 88,
    height: 88,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  img: { width: '100%', height: '100%' },
  del: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(239,68,68,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  add: {
    width: 88,
    height: 88,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#fff8f8',
  },
  addLabel: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Colors.primary,
  },
  hint: {
    fontSize: 12,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
    marginTop: 6,
  },
});

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function EditListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  // Load all host listings and find the one to edit
  const { data, isLoading } = useHostListings(1, 100);
  const listing = data?.data.find((l) => l.id === id) ?? null;

  const updateMutation = useUpdateListing();
  const uploadMutation = useUploadListingPhoto();
  const deletePhotoMutation = useDeleteListingPhoto();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: listing
      ? {
        title: listing.title,
        description: listing.description,
        location: listing.location,
        pricePerNight: String(listing.pricePerNight),
        guests: String(listing.guests),
      }
      : undefined,
  });

  // ── Photo handlers ────────────────────────────────────────────────────────

  const handleAddPhoto = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please allow access to your photo library.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    uploadMutation.mutate(
      { id: id!, uri: asset.uri, name: asset.fileName ?? 'photo.jpg', type: asset.mimeType ?? 'image/jpeg' },
      {
        onError: (err) => Alert.alert('Upload Error', err.message || 'Failed to upload photo'),
      },
    );
  }, [id, uploadMutation]);

  const handleDeletePhoto = useCallback(
    (photo: ListingPhoto) => {
      Alert.alert('Delete Photo', 'Remove this photo from your listing?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            deletePhotoMutation.mutate(
              { id: id!, photoId: photo.id },
              {
                onError: (err) =>
                  Alert.alert('Error', err.message || 'Failed to delete photo'),
              },
            ),
        },
      ]);
    },
    [id, deletePhotoMutation],
  );

  // ── Form submit ───────────────────────────────────────────────────────────

  const onSubmit = (values: FormValues) => {
    updateMutation.mutate(
      {
        id: id!,
        data: {
          title: values.title,
          description: values.description,
          location: values.location,
          pricePerNight: parseFloat(values.pricePerNight),
          guests: parseInt(values.guests, 10),
        },
      },
      {
        onSuccess: () => {
          Alert.alert('Saved', 'Your listing has been updated.', [
            { text: 'OK', onPress: () => router.back() },
          ]);
        },
        onError: (err) => Alert.alert('Error', err.message || 'Failed to update listing'),
      },
    );
  };

  // ── Loading / not-found states ────────────────────────────────────────────

  if (isLoading) {
    return (
      <View style={s.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!listing) {
    return (
      <View style={s.centered}>
        <Ionicons name="alert-circle-outline" size={44} color={Colors.textMuted} />
        <Text style={s.notFoundText}>Listing not found</Text>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backBtnText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const busy = isSubmitting || updateMutation.isPending;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.surface }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={88}
    >
      {/* ── Header ── */}
      <View style={s.header}>
        <TouchableOpacity style={s.backIcon} onPress={() => router.back()} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={s.headerCenter}>
          <Text style={s.headerTitle}>Edit Listing</Text>
          <Text style={s.headerSub} numberOfLines={1}>{listing.title}</Text>
        </View>
        <TouchableOpacity
          style={[s.saveBtn, busy && s.saveBtnDisabled]}
          onPress={handleSubmit(onSubmit)}
          disabled={busy}
          activeOpacity={0.8}
        >
          {busy ? (
            <ActivityIndicator size={16} color="#fff" />
          ) : (
            <Text style={s.saveBtnText}>Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Photo strip ── */}
        <View style={s.section}>
          <PhotoStrip
            listing={listing}
            uploading={uploadMutation.isPending}
            deleting={deletePhotoMutation.isPending}
            onAdd={handleAddPhoto}
            onDelete={handleDeletePhoto}
          />
        </View>

        <View style={s.divider} />

        {/* ── Form ── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Listing Details</Text>

          <Field label="Title" error={errors.title?.message}>
            <Controller
              control={control}
              name="title"
              render={({ field }) => (
                <TextInput
                  style={[s.input, errors.title && s.inputError]}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Give your listing a catchy title…"
                  placeholderTextColor={Colors.textMuted}
                  returnKeyType="next"
                />
              )}
            />
          </Field>

          <Field label="Description" error={errors.description?.message}>
            <Controller
              control={control}
              name="description"
              render={({ field }) => (
                <TextInput
                  style={[s.input, s.inputMulti, errors.description && s.inputError]}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Describe what makes your place special…"
                  placeholderTextColor={Colors.textMuted}
                  multiline
                  numberOfLines={5}
                  textAlignVertical="top"
                />
              )}
            />
          </Field>

          <Field label="Location" error={errors.location?.message}>
            <Controller
              control={control}
              name="location"
              render={({ field }) => (
                <TextInput
                  style={[s.input, errors.location && s.inputError]}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="City, Country"
                  placeholderTextColor={Colors.textMuted}
                  returnKeyType="next"
                />
              )}
            />
          </Field>

          {/* Price + Guests side by side */}
          <View style={s.rowFields}>
            <View style={{ flex: 1 }}>
              <Field label="Price / Night (USD)" error={errors.pricePerNight?.message}>
                <Controller
                  control={control}
                  name="pricePerNight"
                  render={({ field }) => (
                    <View style={s.prefixWrap}>
                      <Text style={s.prefix}>$</Text>
                      <TextInput
                        style={[s.input, s.prefixInput, errors.pricePerNight && s.inputError]}
                        value={field.value}
                        onChangeText={field.onChange}
                        onBlur={field.onBlur}
                        placeholder="0.00"
                        placeholderTextColor={Colors.textMuted}
                        keyboardType="decimal-pad"
                        returnKeyType="next"
                      />
                    </View>
                  )}
                />
              </Field>
            </View>

            <View style={{ flex: 1 }}>
              <Field label="Max Guests" error={errors.guests?.message}>
                <Controller
                  control={control}
                  name="guests"
                  render={({ field }) => (
                    <TextInput
                      style={[s.input, errors.guests && s.inputError]}
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      placeholder="1"
                      placeholderTextColor={Colors.textMuted}
                      keyboardType="number-pad"
                      returnKeyType="done"
                    />
                  )}
                />
              </Field>
            </View>
          </View>
        </View>

        {/* ── Bottom save ── */}
        <View style={s.section}>
          <TouchableOpacity
            style={[s.bottomSave, busy && s.saveBtnDisabled]}
            onPress={handleSubmit(onSubmit)}
            disabled={busy}
            activeOpacity={0.85}
          >
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
                <Text style={s.bottomSaveText}>Save Changes</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
  },
  notFoundText: {
    fontSize: 16,
    fontFamily: FontFamily.medium,
    color: Colors.textSecondary,
  },
  backBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
  },
  backBtnText: { color: '#fff', fontFamily: FontFamily.bold, fontSize: 14 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: Platform.OS === 'ios' ? 52 : 26,
    paddingBottom: 12,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 10,
    ...Shadow.sm,
  },
  backIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: { flex: 1 },
  headerTitle: {
    fontSize: 17,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
    marginTop: 1,
  },
  saveBtn: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    minWidth: 60,
    alignItems: 'center',
    ...Shadow.sm,
  },
  saveBtnDisabled: { opacity: 0.55 },
  saveBtnText: { color: '#fff', fontFamily: FontFamily.bold, fontSize: 14 },

  // Content
  scroll: { paddingBottom: 40 },
  section: { paddingHorizontal: 16, paddingVertical: 20, gap: 16 },
  divider: { height: 8, backgroundColor: Colors.surface },
  sectionTitle: {
    fontSize: 17,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    letterSpacing: -0.3,
    marginBottom: 2,
  },

  // Inputs
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: FontFamily.sans,
    color: Colors.textPrimary,
  },
  inputMulti: { minHeight: 110 },
  inputError: { borderColor: Colors.error },
  rowFields: { flexDirection: 'row', gap: 12 },
  prefixWrap: { flexDirection: 'row', alignItems: 'center' },
  prefix: {
    position: 'absolute',
    left: 14,
    zIndex: 1,
    fontSize: 15,
    fontFamily: FontFamily.medium,
    color: Colors.textSecondary,
  },
  prefixInput: { flex: 1, paddingLeft: 26 },

  // Bottom save
  bottomSave: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 15,
    borderRadius: Radius.lg,
    ...Shadow.md,
  },
  bottomSaveText: { color: '#fff', fontFamily: FontFamily.bold, fontSize: 16 },
});
