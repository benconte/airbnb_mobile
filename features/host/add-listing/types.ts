import { z } from 'zod';

// ── Listing types ─────────────────────────────────────────────────────────────

export const LISTING_TYPES = [
  { value: 'APARTMENT', label: 'Apartment', emoji: '🏢', desc: 'A unit in a multi-unit building' },
  { value: 'HOUSE',     label: 'House',     emoji: '🏠', desc: 'A standalone residential property' },
  { value: 'VILLA',     label: 'Villa',     emoji: '🏡', desc: 'A luxury or vacation villa' },
  { value: 'CABIN',     label: 'Cabin',     emoji: '🪵', desc: 'A rustic cabin in nature' },
] as const;

export type ListingTypeValue = typeof LISTING_TYPES[number]['value'];

// ── Amenities ─────────────────────────────────────────────────────────────────

export const AMENITY_OPTIONS = [
  'WiFi', 'Kitchen', 'Air conditioning', 'Heating', 'Free parking',
  'Pool', 'Hot tub', 'Washer', 'Dryer', 'TV', 'Work space',
  'Pet-friendly', 'BBQ grill', 'Balcony', 'Ocean view', 'Beach access',
  'Gym', 'Elevator', 'Fireplace', 'EV charger',
];

// ── Pricing tier ──────────────────────────────────────────────────────────────

export interface PricingTierDraft {
  draftId: string;
  name: string;
  description: string;
  tags: string;
  price: string;
  badge: '' | 'NEW' | 'RECOMMENDED' | 'POPULAR' | 'BEST_VALUE';
}

export const BADGE_OPTIONS = [
  { value: '' as const,            label: 'No badge' },
  { value: 'NEW' as const,         label: '🆕 New' },
  { value: 'RECOMMENDED' as const, label: '⭐ Recommended' },
  { value: 'POPULAR' as const,     label: '🔥 Popular' },
  { value: 'BEST_VALUE' as const,  label: '💎 Best Value' },
];

// ── Photo entry ───────────────────────────────────────────────────────────────

export interface PhotoEntry {
  localId: string;
  uri: string;           // local file URI
  status: 'pending' | 'uploading' | 'done' | 'error';
  cloudUrl?: string;
}

// ── Step 2 & 4 Zod schemas ────────────────────────────────────────────────────

export const locationSchema = z.object({
  location: z.string().min(3, 'At least 3 characters'),
  guests:   z.number({ invalid_type_error: 'Required' }).min(1, 'Min 1 guest').max(50, 'Max 50 guests'),
});

export const detailsSchema = z.object({
  title:         z.string().min(10, 'At least 10 characters'),
  description:   z.string().min(30, 'At least 30 characters'),
  pricePerNight: z.number({ invalid_type_error: 'Required' }).min(1, 'Min $1'),
});

export type LocationForm = z.infer<typeof locationSchema>;
export type DetailsForm  = z.infer<typeof detailsSchema>;

// ── Wizard state ──────────────────────────────────────────────────────────────

export interface WizardState {
  type:          ListingTypeValue | '';
  location:      string;
  guests:        number;
  amenities:     string[];
  title:         string;
  description:   string;
  pricePerNight: number;
  pricingTiers:  PricingTierDraft[];
  photos:        PhotoEntry[];
}

export const TOTAL_STEPS = 6;

export const STEP_META = [
  { id: 1, title: 'Property Type',       subtitle: 'What kind of place?',              emoji: '🏠' },
  { id: 2, title: 'Location & Capacity', subtitle: 'Where is it & who can stay?',      emoji: '📍' },
  { id: 3, title: 'Amenities',           subtitle: 'What do you offer?',               emoji: '✨' },
  { id: 4, title: 'Details & Pricing',   subtitle: 'Title, description & base price',  emoji: '💰' },
  { id: 5, title: 'Photos',              subtitle: 'Show guests your place',            emoji: '📸' },
  { id: 6, title: 'Review & Publish',    subtitle: 'Almost done!',                     emoji: '🚀' },
] as const;
