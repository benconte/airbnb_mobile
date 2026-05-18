// ─── Listing Types ────────────────────────────────────────────────────────────

export type PricingBadge = 'NEW' | 'RECOMMENDED' | 'POPULAR' | 'BEST_VALUE';

export interface ListingPricing {
  id: string;
  name: string;
  description?: string | null;
  tags: string[];
  price: number;
  badge?: PricingBadge | null;
  sortOrder: number;
  isActive: boolean;
  listingId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  user: {
    name: string;
    avatar?: string | null;
  };
}

export interface ReviewsResponse {
  data: Review[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface Listing {
  id: string;
  title: string;
  location: string;
  description?: string;
  pricePerNight: number;
  rating: number | null;
  reviews: number;
  guests: number;
  beds?: number;
  baths?: number;
  type: string;
  amenities?: string[];
  host?: {
    id?: string;
    name: string;
    avatar?: string | null;
    email?: string;
    createdAt?: string;
  };
  photos?: {
    url: string;
  }[];
  pricings?: ListingPricing[];
  createdAt?: string;
}

export interface ListingsResponse {
  data: Listing[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateBookingPayload {
  listingId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  pricingId?: string;
  room?: string;
}

export interface Booking {
  id: string;
  listingId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalPrice: number;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED';
  createdAt: string;
}
