import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { WizardState, PricingTierDraft } from './types';

// ── Upload helpers ────────────────────────────────────────────────────────────

async function uploadPhoto(uri: string, listingId: string): Promise<string> {
  const fd = new FormData();
  // @ts-ignore – RN FormData accepts { uri, name, type }
  fd.append('photos', { uri, name: 'photo.jpg', type: 'image/jpeg' });
  const res = await api.post(`/listings/${listingId}/photos`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  const data = res.data;
  return data.photos[data.photos.length - 1]?.url ?? '';
}

async function uploadPricingTier(tier: PricingTierDraft, listingId: string) {
  const tags = tier.tags.split(',').map((t) => t.trim()).filter(Boolean);
  await api.post(`/listings/${listingId}/pricings`, {
    name: tier.name.trim(),
    description: tier.description.trim() || undefined,
    tags,
    price: parseFloat(tier.price),
    badge: tier.badge || undefined,
  });
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useAddListing(wizard: WizardState) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();

  const submit = useCallback(async () => {
    if (!wizard.type) {
      Alert.alert('Missing info', 'Please select a property type.');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Create listing
      const res = await api.post<{ id: string }>('/listings', {
        type: wizard.type,
        location: wizard.location,
        guests: wizard.guests,
        amenities: wizard.amenities,
        title: wizard.title,
        description: wizard.description,
        pricePerNight: wizard.pricePerNight,
      });
      const listingId = res.data.id;

      // 2. Upload photos + pricing tiers concurrently
      const tasks: Promise<unknown>[] = [];

      wizard.photos.forEach((p) => {
        console.log('photos', p);
        if (p.status === 'pending') tasks.push(uploadPhoto(p.uri, listingId));
      });

      const validTiers = wizard.pricingTiers.filter((t) => t.name.trim() && t.price);
      validTiers.forEach((t) => tasks.push(uploadPricingTier(t, listingId)));

      await Promise.allSettled(tasks);

      queryClient.invalidateQueries({ queryKey: ['host', 'listings'] });
      queryClient.invalidateQueries({ queryKey: ['host', 'analytics'] });

      Alert.alert(
        '🎉 Listing Created!',
        'Your listing has been submitted and will be reviewed before going live.',
        [{ text: 'OK', onPress: () => router.replace('/(host)/listings' as never) }],
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong';
      Alert.alert('Error', msg);
    } finally {
      setIsSubmitting(false);
    }
  }, [wizard, router, queryClient]);

  return { isSubmitting, submit };
}
