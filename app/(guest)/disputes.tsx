import React, { useState, useCallback } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl, Alert, Modal,
  TextInput,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Colors, FontFamily, Shadow, Radius } from '@/constants/theme'
import { useMyDisputes, useCreateDispute, useEscalateDispute } from '@/features/disputes/hooks'
import { useTrips } from '@/features/guest/listings/hooks/useTrips'
import { DisputeThread } from '@/features/disputes/DisputeThread'
import type { Dispute, DisputeReason } from '@/features/disputes/types'
import { useLocalSearchParams } from 'expo-router'
import { STATUS_CONFIG, REASON_LABELS } from '@/features/disputes/types'
import { useAuthStore } from '@/features/auth/store/authStore'

// ── Dispute list card ──────────────────────────────────────────────────────────

function DisputeListCard({ dispute, onPress, index }: {
  dispute: Dispute; onPress: () => void; index: number
}) {
  const cfg = STATUS_CONFIG[dispute.status]
  const msgCount = dispute.messages?.length ?? 0
  const date = new Date(dispute.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  return (
    <Animated.View entering={FadeInDown.delay(index * 55).springify()}>
      <TouchableOpacity style={s.card} onPress={onPress} activeOpacity={0.8}>
        <View style={s.cardLeft}>
          <View style={[s.statusDot, { backgroundColor: cfg.color }]} />
        </View>
        <View style={s.cardBody}>
          <View style={s.cardTitleRow}>
            <Text style={s.cardTitle} numberOfLines={1}>{dispute.title}</Text>
            <View style={[s.badge, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
              <Text style={[s.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
            </View>
          </View>
          <Text style={s.cardSub} numberOfLines={1}>
            {dispute.booking.listing.title} · {dispute.booking.listing.location}
          </Text>
          <View style={s.cardMeta}>
            <View style={s.reasonChipSmall}>
              <Text style={s.reasonChipSmallText}>{REASON_LABELS[dispute.reason]}</Text>
            </View>
            <Text style={s.metaDate}>{date}</Text>
            {msgCount > 0 && (
              <View style={s.msgCount}>
                <View style={s.msgDot} />
                <Text style={s.msgCountText}>{msgCount} msg{msgCount !== 1 ? 's' : ''}</Text>
              </View>
            )}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
      </TouchableOpacity>
    </Animated.View>
  )
}

// ── File Dispute Modal ─────────────────────────────────────────────────────────

const REASON_OPTIONS: { value: DisputeReason; label: string }[] = [
  { value: 'HOST_BEHAVIOUR', label: 'Host Behaviour' },
  { value: 'PROPERTY_CONDITION', label: 'Property Condition' },
  { value: 'PAYMENT_ISSUE', label: 'Payment Issue' },
  { value: 'CANCELLATION_POLICY', label: 'Cancellation Policy' },
  { value: 'OTHER', label: 'Other' },
]

function FileDisputeModal({ visible, onClose, onSubmit, isLoading, initialBookingId }: {
  visible: boolean; onClose: () => void;
  onSubmit: (d: { title: string; description: string; reason: DisputeReason; bookingId: string }) => void
  isLoading: boolean
  initialBookingId?: string
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [bookingId, setBookingId] = useState(initialBookingId || '')
  const [reason, setReason] = useState<DisputeReason>('PROPERTY_CONDITION')

  const { data: bookings = [] } = useTrips()

  function reset() { setTitle(''); setDescription(''); setBookingId(''); setReason('PROPERTY_CONDITION') }

  function handleSubmit() {
    if (!title.trim() || !description.trim() || !bookingId.trim()) {
      Alert.alert('Missing fields', 'Please fill in title, description, and booking ID.')
      return
    }
    onSubmit({ title: title.trim(), description: description.trim(), reason, bookingId: bookingId.trim() })
    reset()
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => { reset(); onClose() }}>
      <SafeAreaView style={s.modalRoot} edges={['top']}>
        <View style={s.modalHeader}>
          <TouchableOpacity onPress={() => { reset(); onClose() }} style={s.modalCloseBtn}>
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
          <Text style={s.modalTitle}>File a Dispute</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView style={s.modalBody} showsVerticalScrollIndicator={false}>
          <View style={s.infoBox}>
            <Ionicons name="information-circle-outline" size={16} color={Colors.info} />
            <Text style={s.infoText}>
              File a dispute against a host for property conditions, cancellation policy issues, or misconduct. Add evidence images in the thread after filing.
            </Text>
          </View>

          <Text style={s.fieldLabel}>Title *</Text>
          <TextInput style={s.fieldInput} value={title} onChangeText={setTitle}
            placeholder="e.g. Property damage after checkout" placeholderTextColor={Colors.textMuted} maxLength={100} />

          <Text style={s.fieldLabel}>Select Booking *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.bookingScroll}>
            {bookings.length === 0 && <Text style={s.infoText}>No confirmed bookings found.</Text>}
            {bookings.map(b => (
              <TouchableOpacity key={b.id}
                style={[s.bookingChip, bookingId === b.id && s.bookingChipActive]}
                onPress={() => setBookingId(b.id)} activeOpacity={0.8}>
                <Text style={[s.bookingChipTitle, bookingId === b.id && s.bookingChipTitleActive]} numberOfLines={1}>{b.listing.title}</Text>
                <Text style={[s.bookingChipSub, bookingId === b.id && s.bookingChipSubActive]} numberOfLines={1}>{b.listing.location}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={s.fieldLabel}>Reason *</Text>
          <View style={s.reasonGrid}>
            {REASON_OPTIONS.map(r => (
              <TouchableOpacity key={r.value}
                style={[s.reasonChip, reason === r.value && s.reasonChipActive]}
                onPress={() => setReason(r.value)} activeOpacity={0.75}>
                <Text style={[s.reasonChipText, reason === r.value && s.reasonChipTextActive]}>{r.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={s.fieldLabel}>Description *</Text>
          <TextInput style={[s.fieldInput, s.textarea]} value={description} onChangeText={setDescription}
            placeholder="Describe the issue in detail…" placeholderTextColor={Colors.textMuted}
            multiline numberOfLines={5} maxLength={1000} textAlignVertical="top" />
          <Text style={s.charCount}>{description.length}/1000</Text>

          <TouchableOpacity style={[s.submitBtn, isLoading && s.submitBtnDisabled]}
            onPress={handleSubmit} disabled={isLoading} activeOpacity={0.85}>
            {isLoading
              ? <ActivityIndicator size="small" color="#fff" />
              : <>
                <Ionicons name="shield-outline" size={18} color="#fff" />
                <Text style={s.submitBtnText}>Submit Dispute</Text>
              </>
            }
          </TouchableOpacity>
          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}

// ── Detail screen ─────────────────────────────────────────────────────────────

function DisputeDetailScreen({ dispute, onBack }: { dispute: Dispute; onBack: () => void }) {
  const { user } = useAuthStore()
  const escalate = useEscalateDispute()
  const cfg = STATUS_CONFIG[dispute.status]
  const canEscalate = dispute.status === 'OPEN' && dispute.reporterId === user?.id

  function handleEscalate() {
    Alert.alert('Escalate Dispute', 'This will flag the dispute for admin review.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Escalate', onPress: () => escalate.mutate(dispute.id, { onError: (e) => Alert.alert('Error', e.message) }) },
    ])
  }

  return (
    <View style={s.detailRoot}>
      {/* Header */}
      <View style={s.detailHeader}>
        <TouchableOpacity onPress={onBack} style={s.backBtn}>
          <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={s.detailHeaderInfo}>
          <Text style={s.detailTitle} numberOfLines={1}>{dispute.title}</Text>
          <Text style={s.detailSub} numberOfLines={1}>{dispute.booking.listing.title}</Text>
        </View>
        <View style={[s.badge, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
          <Text style={[s.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
      </View>

      {/* Meta pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.metaPillsWrap} contentContainerStyle={s.metaPills}>
        {[
          { label: 'Reason', value: REASON_LABELS[dispute.reason] },
          { label: 'Against', value: dispute.againstRole === 'GUEST' ? 'Guest' : 'Host' },
          { label: 'Listing', value: dispute.booking.listing.title },
        ].map(({ label, value }) => (
          <View key={label} style={s.pill}>
            <Text style={s.pillLabel}>{label}</Text>
            <Text style={s.pillValue}>{value}</Text>
          </View>
        ))}
      </ScrollView>

      {/* Escalate */}
      {canEscalate && (
        <TouchableOpacity style={s.escalateBar} onPress={handleEscalate} disabled={escalate.isPending} activeOpacity={0.8}>
          <Ionicons name="trending-up-outline" size={16} color={Colors.warning} />
          <Text style={s.escalateText}>{escalate.isPending ? 'Escalating…' : 'Escalate to Admin Review'}</Text>
        </TouchableOpacity>
      )}

      {/* Thread */}
      <DisputeThread dispute={dispute} currentUserId={user?.id ?? ''} />
    </View>
  )
}

// ── Tab bar ───────────────────────────────────────────────────────────────────

const TABS = [
  { key: 'ALL' as const, label: 'All' },
  { key: 'OPEN' as const, label: 'Open' },
  { key: 'UNDER_REVIEW' as const, label: 'In Review' },
  { key: 'RESOLVED' as const, label: 'Resolved' },
]

// ── Main screen ───────────────────────────────────────────────────────────────

export default function GuestDisputesScreen() {
  const params = useLocalSearchParams<{ bookingId?: string }>()
  const [activeTab, setActiveTab] = useState<'ALL' | 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED'>('ALL')
  const [showModal, setShowModal] = useState(!!params.bookingId)
  const [selected, setSelected] = useState<Dispute | null>(null)

  const { data, isLoading, refetch, isRefetching } = useMyDisputes(1, 10)
  const createDispute = useCreateDispute()

  const disputes = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : [])
  const filtered = activeTab === 'ALL' ? disputes : disputes.filter(d => d.status === activeTab)

  const handleCreate = useCallback(async (payload: Parameters<typeof createDispute.mutateAsync>[0]) => {
    try {
      await createDispute.mutateAsync(payload)
      setShowModal(false)
      Alert.alert('Dispute Filed', 'Your dispute has been submitted. You can now add evidence images in the thread.')
    } catch (err: any) {
      console.log(err)
      Alert.alert('Error', err?.response?.data?.message || 'Failed to file dispute.')
    }
  }, [createDispute])

  if (selected) {
    return <DisputeDetailScreen dispute={selected} onBack={() => setSelected(null)} />
  }

  return (
    <View style={s.root}>
      {/* Tab row */}
      <View style={s.tabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabScroll}>
          {TABS.map(t => {
            const count = t.key === 'ALL' ? disputes.length : disputes.filter(d => d.status === t.key).length
            return (
              <TouchableOpacity key={t.key}
                style={[s.tab, activeTab === t.key && s.tabActive]}
                onPress={() => setActiveTab(t.key)} activeOpacity={0.75}>
                <Text style={[s.tabText, activeTab === t.key && s.tabTextActive]}>{t.label}</Text>
                {count > 0 && (
                  <View style={[s.tabBadge, activeTab === t.key && s.tabBadgeActive]}>
                    <Text style={[s.tabBadgeText, activeTab === t.key && s.tabBadgeTextActive]}>{count}</Text>
                  </View>
                )}
              </TouchableOpacity>
            )
          })}
        </ScrollView>
        <TouchableOpacity style={s.addBtn} onPress={() => setShowModal(true)} activeOpacity={0.8}>
          <Ionicons name="add" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Content */}
      {isLoading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={s.scroll}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.primary} />}
        >
          {filtered.length === 0 ? (
            <View style={s.empty}>
              <View style={s.emptyIcon}>
                <Ionicons name="shield-checkmark-outline" size={36} color={Colors.textMuted} />
              </View>
              <Text style={s.emptyTitle}>{activeTab === 'ALL' ? 'No disputes yet' : `No ${activeTab.toLowerCase().replace('_', ' ')} disputes`}</Text>
              <Text style={s.emptySub}>
                {activeTab === 'ALL' ? 'File a dispute if you have issues with a host.' : 'Check another tab.'}
              </Text>
              {activeTab === 'ALL' && (
                <TouchableOpacity style={s.emptyAction} onPress={() => setShowModal(true)} activeOpacity={0.8}>
                  <Ionicons name="add-circle-outline" size={16} color={Colors.primary} />
                  <Text style={s.emptyActionText}>File a Dispute</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={s.list}>
              {filtered.map((d, i) => (
                <DisputeListCard key={d.id} dispute={d} index={i} onPress={() => setSelected(d)} />
              ))}
            </View>
          )}
        </ScrollView>
      )}

      <FileDisputeModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleCreate}
        isLoading={createDispute.isPending}
        initialBookingId={params.bookingId}
      />
    </View>
  )
}

// ── Styles ─────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.surface },

  // Tabs
  tabBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border, paddingRight: 12 },
  tabScroll: { paddingHorizontal: 12, gap: 4, paddingVertical: 8 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: Colors.surface },
  tabActive: { backgroundColor: Colors.primary },
  tabText: { fontSize: 13, fontFamily: FontFamily.medium, color: Colors.textSecondary },
  tabTextActive: { color: '#fff' },
  tabBadge: { minWidth: 18, height: 18, borderRadius: 9, backgroundColor: Colors.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  tabBadgeActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  tabBadgeText: { fontSize: 10, fontFamily: FontFamily.bold, color: Colors.textSecondary },
  tabBadgeTextActive: { color: '#fff' },
  addBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },

  // Content
  scroll: { padding: 16, paddingBottom: 32 },
  list: { gap: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Card
  card: { backgroundColor: Colors.background, borderRadius: Radius.lg, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10, ...Shadow.sm },
  cardLeft: { alignItems: 'center', paddingRight: 2 },
  statusDot: { width: 9, height: 9, borderRadius: 99 },
  cardBody: { flex: 1, gap: 4 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { flex: 1, fontSize: 14, fontFamily: FontFamily.bold, color: Colors.textPrimary },
  cardSub: { fontSize: 12, fontFamily: FontFamily.sans, color: Colors.textMuted },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 2 },
  metaDate: { fontSize: 11, fontFamily: FontFamily.sans, color: Colors.textMuted },
  msgCount: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  msgDot: { width: 5, height: 5, borderRadius: 99, backgroundColor: Colors.primary },
  msgCountText: { fontSize: 11, fontFamily: FontFamily.medium, color: Colors.primary },

  // Badge
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full, borderWidth: 1 },
  badgeText: { fontSize: 10, fontFamily: FontFamily.bold },

  // Reason chip (small, inside card)
  reasonChipSmall: { backgroundColor: Colors.surface, borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 7, paddingVertical: 2 },
  reasonChipSmallText: { fontSize: 10, fontFamily: FontFamily.medium, color: Colors.textSecondary },

  // Empty state
  empty: { paddingVertical: 60, alignItems: 'center', gap: 10 },
  emptyIcon: { width: 72, height: 72, borderRadius: 22, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border, marginBottom: 8 },
  emptyTitle: { fontSize: 16, fontFamily: FontFamily.bold, color: Colors.textPrimary },
  emptySub: { fontSize: 13, fontFamily: FontFamily.sans, color: Colors.textMuted, textAlign: 'center', paddingHorizontal: 24 },
  emptyAction: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, paddingVertical: 10, paddingHorizontal: 18, borderRadius: Radius.full, borderWidth: 1.5, borderColor: Colors.primary, backgroundColor: '#FFF1F2' },
  emptyActionText: { fontSize: 13, fontFamily: FontFamily.bold, color: Colors.primary },

  // Detail screen
  detailRoot: { flex: 1, backgroundColor: Colors.surface },
  detailHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 14, backgroundColor: Colors.background, borderBottomWidth: 1, borderBottomColor: Colors.border },
  backBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  detailHeaderInfo: { flex: 1 },
  detailTitle: { fontSize: 14, fontFamily: FontFamily.bold, color: Colors.textPrimary },
  detailSub: { fontSize: 11, fontFamily: FontFamily.sans, color: Colors.textMuted },
  metaPillsWrap: { flexGrow: 0, flexShrink: 0 },
  metaPills: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  pill: { backgroundColor: Colors.background, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 12, paddingVertical: 8 },
  pillLabel: { fontSize: 9, fontFamily: FontFamily.bold, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 1 },
  pillValue: { fontSize: 12, fontFamily: FontFamily.semibold, color: Colors.textPrimary },

  // Escalate
  escalateBar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginBottom: 8, paddingVertical: 10, paddingHorizontal: 14, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.warning, backgroundColor: '#FFFBEB' },
  escalateText: { fontSize: 13, fontFamily: FontFamily.bold, color: Colors.warning },

  // Modal
  modalRoot: { flex: 1, backgroundColor: Colors.background },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  modalCloseBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  modalTitle: { fontSize: 17, fontFamily: FontFamily.bold, color: Colors.textPrimary },
  modalBody: { flex: 1, paddingHorizontal: 20 },
  infoBox: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 16, marginBottom: 20, padding: 14, backgroundColor: '#EFF6FF', borderRadius: Radius.md, borderWidth: 1, borderColor: '#BFDBFE' },
  infoText: { flex: 1, fontSize: 12, fontFamily: FontFamily.sans, color: '#1E40AF', lineHeight: 18 },
  fieldLabel: { fontSize: 13, fontFamily: FontFamily.bold, color: Colors.textPrimary, marginBottom: 6, marginTop: 16 },
  fieldInput: { backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, fontFamily: FontFamily.sans, color: Colors.textPrimary },
  textarea: { minHeight: 110, paddingTop: 12 },
  charCount: { fontSize: 11, fontFamily: FontFamily.sans, color: Colors.textMuted, marginTop: 4, textAlign: 'right' },
  reasonGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reasonChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border },
  reasonChipActive: { backgroundColor: '#FFF1F2', borderColor: Colors.primary },
  reasonChipText: { fontSize: 12, fontFamily: FontFamily.medium, color: Colors.textSecondary },
  reasonChipTextActive: { color: Colors.primary },
  bookingScroll: { gap: 8, paddingVertical: 4 },
  bookingChip: { padding: 10, borderRadius: Radius.md, backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border, width: 140 },
  bookingChipActive: { borderColor: Colors.primary, backgroundColor: '#FFF1F2' },
  bookingChipTitle: { fontSize: 13, fontFamily: FontFamily.bold, color: Colors.textPrimary, marginBottom: 2 },
  bookingChipTitleActive: { color: Colors.primary },
  bookingChipSub: { fontSize: 11, fontFamily: FontFamily.sans, color: Colors.textMuted },
  bookingChipSubActive: { color: Colors.primary },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Colors.primary, paddingVertical: 15, borderRadius: Radius.lg, marginTop: 24, ...Shadow.md },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { fontSize: 15, fontFamily: FontFamily.bold, color: '#fff' },
})
