import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import type { Dispute, DisputeMsg } from './types'

export function useMyDisputes(page: number = 1, limit: number = 10) {
  return useQuery<{
    data: Dispute[];
    meta: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }>({
    queryKey: ['disputes', 'me', page, limit],
    queryFn: async () => ((await api.get(`/disputes/me?page=${page}&limit=${limit}`)).data),
  })
}

export function useDisputeDetail(id: string) {
  return useQuery<Dispute>({
    queryKey: ['dispute', id],
    queryFn: async () => (await api.get(`/disputes/${id}`)).data,
    enabled: !!id,
  })
}

export function useDisputeMessages(disputeId: string) {
  return useQuery<{ data: DisputeMsg[] }>({
    queryKey: ['dispute-messages', disputeId],
    queryFn: async () => (await api.get(`/disputes/${disputeId}/messages`)).data,
    enabled: !!disputeId,
    refetchInterval: 12_000,
  })
}

export function useSendDisputeMessage(disputeId: string) {
  const qc = useQueryClient()
  return useMutation<DisputeMsg, Error, FormData>({
    mutationFn: async (form) =>
      (await api.post(`/disputes/${disputeId}/messages`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dispute-messages', disputeId] })
      qc.invalidateQueries({ queryKey: ['dispute', disputeId] })
      qc.invalidateQueries({ queryKey: ['disputes', 'me'] })
    },
  })
}

export function useEscalateDispute() {
  const qc = useQueryClient()
  return useMutation<Dispute, Error, string>({
    mutationFn: async (id) => (await api.patch(`/disputes/${id}/escalate`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['disputes', 'me'] })
      qc.invalidateQueries({ queryKey: ['dispute'] })
    },
  })
}

export function useCreateDispute() {
  const qc = useQueryClient()
  return useMutation<Dispute, Error, { title: string; description: string; reason: string; bookingId: string }>({
    mutationFn: async (payload) => (await api.post('/disputes', payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['disputes', 'me'] }),
  })
}
