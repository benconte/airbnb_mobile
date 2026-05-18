// Mobile-specific dispute types
export type DisputeStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED'
export type DisputeReason =
  | 'PROPERTY_CONDITION' | 'PAYMENT_ISSUE' | 'HOST_BEHAVIOUR'
  | 'GUEST_BEHAVIOUR' | 'CANCELLATION_POLICY' | 'OTHER'

export interface DisputeSender {
  id: string
  name: string
  email: string
  avatar: string | null
  role: string
}

export interface DisputeMsg {
  id: string
  body: string | null
  imageUrls: string[]
  createdAt: string
  sender: DisputeSender
}

export interface Dispute {
  id: string
  title: string
  description: string
  reason: DisputeReason
  status: DisputeStatus
  resolution: string | null
  againstRole: string
  createdAt: string
  updatedAt: string
  reporterId: string
  bookingId: string
  reporter: DisputeSender
  booking: {
    id: string
    listing: { id: string; title: string; location: string }
    guest: { id: string; name: string; email: string; avatar?: string | null }
  }
  messages?: DisputeMsg[]
}

export const STATUS_CONFIG = {
  OPEN:         { label: 'Open',         color: '#F59E0B', bg: '#FFFBEB', border: '#FDE68A' },
  UNDER_REVIEW: { label: 'Under Review', color: '#3B82F6', bg: '#EFF6FF', border: '#BFDBFE' },
  RESOLVED:     { label: 'Resolved',     color: '#10B981', bg: '#ECFDF5', border: '#A7F3D0' },
  DISMISSED:    { label: 'Dismissed',    color: '#9CA3AF', bg: '#F9FAFB', border: '#E5E7EB' },
} as const

export const REASON_LABELS: Record<DisputeReason, string> = {
  PROPERTY_CONDITION: 'Property Condition',
  PAYMENT_ISSUE: 'Payment Issue',
  HOST_BEHAVIOUR: 'Host Behaviour',
  GUEST_BEHAVIOUR: 'Guest Behaviour',
  CANCELLATION_POLICY: 'Cancellation Policy',
  OTHER: 'Other',
}
