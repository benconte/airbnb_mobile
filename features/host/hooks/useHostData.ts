import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type {
  HostAnalytics,
  HostBooking,
  HostListing,
  PaginatedResponse,
  CreateListingData,
} from '../types/host';

// ── Analytics ─────────────────────────────────────────────────────────────────

export function useHostAnalytics() {
  return useQuery<HostAnalytics>({
    queryKey: ['host', 'analytics'],
    queryFn: async () => {
      const res = await api.get<HostAnalytics>('/host/analytics');
      return res.data;
    },
    staleTime: 1000 * 60 * 2, // 2 min
  });
}

// ── Listings ──────────────────────────────────────────────────────────────────

export function useHostListings(page = 1, limit = 20) {
  return useQuery<PaginatedResponse<HostListing>>({
    queryKey: ['host', 'listings', page, limit],
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<HostListing>>(
        `/host/listings?page=${page}&limit=${limit}`,
      );
      return res.data;
    },
    staleTime: 1000 * 30,
  });
}

export function useCreateListing() {
  const queryClient = useQueryClient();
  return useMutation<HostListing, Error, CreateListingData>({
    mutationFn: async (data) => {
      const res = await api.post<HostListing>('/listings', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host', 'listings'] });
      queryClient.invalidateQueries({ queryKey: ['host', 'analytics'] });
    },
  });
}

export function useUpdateListing() {
  const queryClient = useQueryClient();
  return useMutation<HostListing, Error, { id: string; data: Partial<CreateListingData> }>({
    mutationFn: async ({ id, data }) => {
      const res = await api.put<HostListing>(`/listings/${id}`, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host', 'listings'] });
      queryClient.invalidateQueries({ queryKey: ['host', 'analytics'] });
    },
  });
}

export function useDeleteListing() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: async (id) => {
      await api.delete<void>(`/listings/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host', 'listings'] });
      queryClient.invalidateQueries({ queryKey: ['host', 'analytics'] });
    },
  });
}

// ── Bookings ──────────────────────────────────────────────────────────────────

export function useHostBookings(page = 1, limit = 20, status?: string) {
  return useQuery<PaginatedResponse<HostBooking>>({
    queryKey: ['host', 'bookings', page, limit, status],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (status) params.set('status', status);
      const res = await api.get<PaginatedResponse<HostBooking>>(`/host/bookings?${params}`);
      return res.data;
    },
    staleTime: 1000 * 30,
  });
}

export function useUpdateBookingStatus() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, { id: string; status: string }>({
    mutationFn: async ({ id, status }) => {
      await api.patch<void>(`/bookings/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host', 'bookings'] });
      queryClient.invalidateQueries({ queryKey: ['host', 'analytics'] });
    },
  });
}
