import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
  Pressable,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Colors, FontFamily, Shadow, Radius } from '@/constants/theme';

// ── Types ──────────────────────────────────────────────────────────────────────

type DisputeStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';
type DisputeReason =
  | 'PROPERTY_CONDITION'
  | 'PAYMENT_ISSUE'
  | 'HOST_BEHAVIOUR'
  | 'GUEST_BEHAVIOUR'
  | 'CANCELLATION_POLICY'
  | 'OTHER';

interface Dispute {
  id: string;
  title: string;
  description: string;
  reason: DisputeReason;
  status: DisputeStatus;
  resolution?: string;
  againstRole: 'HOST' | 'GUEST';
  createdAt: string;
  reporter: { id: string; name: string; email: string; role: string };
  booking: {
    id: string;
    listing: { id: string; title: string; location: string };
    guest: { id: string; name: string; email: string };
  };
}

// ── Data hooks ─────────────────────────────────────────────────────────────────

function useMyDisputes() {
  return useQuery<{ data: Dispute[]; meta: object }>({
    queryKey: ['disputes', 'me'],
    queryFn: async () => {
      const res = await api.get('/disputes/me');
      return res.data;
    },
  });
}

function useCreateDispute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      title: string;
      description: string;
      reason: DisputeReason;
      bookingId: string;
    }) => {
      const res = await api.post('/disputes', payload);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['disputes'] });
    },
  });
}

function useEscalateDispute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.patch(`/disputes/${id}/escalate`);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['disputes'] });
    },
  });
}

// ── Status config ──────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  DisputeStatus,
  { label: string; color: string; bg: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  OPEN: { label: 'Open', color: Colors.warning, bg: '#FFFBEB', icon: 'alert-circle-outline' },
  UNDER_REVIEW: { label: 'Under Review', color: Colors.info, bg: '#EFF6FF', icon: 'time-outline' },
  RESOLVED: { label: 'Resolved', color: Colors.success, bg: '#ECFDF5', icon: 'checkmark-circle-outline' },
  DISMISSED: { label: 'Dismissed', color: Colors.textMuted, bg: Colors.surface, icon: 'close-circle-outline' },
};

const REASON_LABELS: Record<DisputeReason, string> = {
  PROPERTY_CONDITION: 'Property Condition',
  PAYMENT_ISSUE: 'Payment Issue',
  HOST_BEHAVIOUR: 'Host Behaviour',
  GUEST_BEHAVIOUR: 'Guest Behaviour',
  CANCELLATION_POLICY: 'Cancellation Policy',
  OTHER: 'Other',
};

// ── Dispute card ───────────────────────────────────────────────────────────────

function DisputeCard({
  dispute,
  onEscalate,
  index,
}: {
  dispute: Dispute;
  onEscalate: (id: string) => void;
  index: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const cfg = STATUS_CONFIG[dispute.status];
  const isReporter = true; // from host's view they always see their own + those against them

  const date = new Date(dispute.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()} style={styles.card}>
      {/* Header row */}
      <TouchableOpacity
        style={styles.cardHeader}
        onPress={() => setExpanded((v) => !v)}
        activeOpacity={0.8}
      >
        <View style={[styles.statusDot, { backgroundColor: cfg.color }]} />
        <View style={styles.cardHeaderMain}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {dispute.title}
          </Text>
          <Text style={styles.cardSub} numberOfLines={1}>
            {dispute.booking.listing.title} · {date}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
          <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={Colors.textMuted}
          style={{ marginLeft: 4 }}
        />
      </TouchableOpacity>

      {/* Expanded body */}
      {expanded && (
        <View style={styles.cardBody}>
          <View style={styles.cardDivider} />

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Reason</Text>
              <Text style={styles.metaValue}>{REASON_LABELS[dispute.reason]}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Against</Text>
              <Text style={styles.metaValue}>{dispute.againstRole === 'GUEST' ? 'Guest' : 'Host'}</Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Guest</Text>
              <Text style={styles.metaValue}>{dispute.booking.guest.name}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Listing</Text>
              <Text style={styles.metaValue} numberOfLines={1}>
                {dispute.booking.listing.location}
              </Text>
            </View>
          </View>

          <View style={styles.descriptionWrap}>
            <Text style={styles.metaLabel}>Description</Text>
            <Text style={styles.descriptionText}>{dispute.description}</Text>
          </View>

          {dispute.resolution && (
            <View style={styles.resolutionWrap}>
              <View style={styles.resolutionHeader}>
                <Ionicons name="shield-checkmark-outline" size={14} color={Colors.success} />
                <Text style={styles.resolutionLabel}>Admin Resolution</Text>
              </View>
              <Text style={styles.resolutionText}>{dispute.resolution}</Text>
            </View>
          )}

          {/* Escalate button — only for OPEN disputes that I reported */}
          {dispute.status === 'OPEN' && (
            <TouchableOpacity
              style={styles.escalateBtn}
              onPress={() => onEscalate(dispute.id)}
              activeOpacity={0.8}
            >
              <Ionicons name="trending-up-outline" size={16} color={Colors.warning} />
              <Text style={styles.escalateBtnText}>Escalate to Admin Review</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </Animated.View>
  );
}

// ── File Dispute Modal ─────────────────────────────────────────────────────────

const REASON_OPTIONS: { value: DisputeReason; label: string }[] = [
  { value: 'GUEST_BEHAVIOUR', label: 'Guest Behaviour' },
  { value: 'PROPERTY_CONDITION', label: 'Property Condition' },
  { value: 'PAYMENT_ISSUE', label: 'Payment Issue' },
  { value: 'CANCELLATION_POLICY', label: 'Cancellation Policy' },
  { value: 'OTHER', label: 'Other' },
];

function FileDisputeModal({
  visible,
  onClose,
  onSubmit,
  isLoading,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: { title: string; description: string; reason: DisputeReason; bookingId: string }) => void;
  isLoading: boolean;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [reason, setReason] = useState<DisputeReason>('GUEST_BEHAVIOUR');

  const reset = () => {
    setTitle('');
    setDescription('');
    setBookingId('');
    setReason('GUEST_BEHAVIOUR');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = () => {
    if (!title.trim() || !description.trim() || !bookingId.trim()) {
      Alert.alert('Missing fields', 'Please fill in title, description, and booking ID.');
      return;
    }
    onSubmit({ title: title.trim(), description: description.trim(), reason, bookingId: bookingId.trim() });
    reset();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <SafeAreaView style={styles.modalRoot} edges={['top']}>
        {/* Modal Header */}
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={handleClose} style={styles.modalClose}>
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>File a Dispute</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
          <Text style={styles.modalInfo}>
            As a host, you can file a dispute against a guest for issues like property damage, rule violations, or misconduct.
          </Text>

          {/* Title */}
          <Text style={styles.fieldLabel}>Title *</Text>
          <TextInput
            style={styles.fieldInput}
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Property damage after checkout"
            placeholderTextColor={Colors.textMuted}
            maxLength={100}
          />

          {/* Booking ID */}
          <Text style={styles.fieldLabel}>Booking ID *</Text>
          <TextInput
            style={styles.fieldInput}
            value={bookingId}
            onChangeText={setBookingId}
            placeholder="Paste the booking ID"
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="none"
          />
          <Text style={styles.fieldHint}>Find the booking ID in your Bookings tab</Text>

          {/* Reason */}
          <Text style={styles.fieldLabel}>Reason *</Text>
          <View style={styles.reasonGrid}>
            {REASON_OPTIONS.map((r) => (
              <TouchableOpacity
                key={r.value}
                style={[styles.reasonChip, reason === r.value && styles.reasonChipActive]}
                onPress={() => setReason(r.value)}
                activeOpacity={0.75}
              >
                <Text style={[styles.reasonChipText, reason === r.value && styles.reasonChipTextActive]}>
                  {r.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Description */}
          <Text style={styles.fieldLabel}>Description *</Text>
          <TextInput
            style={[styles.fieldInput, styles.fieldTextArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Describe the issue in detail..."
            placeholderTextColor={Colors.textMuted}
            multiline
            numberOfLines={5}
            maxLength={1000}
            textAlignVertical="top"
          />
          <Text style={styles.fieldHint}>{description.length}/1000</Text>

          {/* Submit */}
          <TouchableOpacity
            style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="shield-outline" size={18} color="#fff" />
                <Text style={styles.submitBtnText}>Submit Dispute</Text>
              </>
            )}
          </TouchableOpacity>
          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// ── Tab filter ─────────────────────────────────────────────────────────────────

const TABS: { key: DisputeStatus | 'ALL'; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'OPEN', label: 'Open' },
  { key: 'UNDER_REVIEW', label: 'In Review' },
  { key: 'RESOLVED', label: 'Resolved' },
];

// ── Main Screen ────────────────────────────────────────────────────────────────

export default function HostDisputesScreen() {
  const [activeTab, setActiveTab] = useState<DisputeStatus | 'ALL'>('ALL');
  const [showModal, setShowModal] = useState(false);

  const { data, isLoading, refetch, isRefetching } = useMyDisputes();
  const createDispute = useCreateDispute();
  const escalateDispute = useEscalateDispute();

  const disputes = data?.data ?? [];

  const filtered =
    activeTab === 'ALL' ? disputes : disputes.filter((d) => d.status === activeTab);

  const handleCreate = useCallback(
    async (payload: Parameters<typeof createDispute.mutateAsync>[0]) => {
      try {
        await createDispute.mutateAsync(payload);
        setShowModal(false);
        Alert.alert('Dispute Filed', 'Your dispute has been submitted and will be reviewed by our team.');
      } catch {
        Alert.alert('Error', 'Failed to file dispute. Please try again.');
      }
    },
    [createDispute]
  );

  const handleEscalate = useCallback(
    (id: string) => {
      Alert.alert(
        'Escalate Dispute',
        'This will move the dispute to Under Review status, flagging it for admin attention.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Escalate',
            style: 'default',
            onPress: () => escalateDispute.mutate(id),
          },
        ]
      );
    },
    [escalateDispute]
  );

  return (
    <View style={styles.root}>
      {/* ── Tab bar ── */}
      <View style={styles.tabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabContent}>
          {TABS.map((t) => {
            const count =
              t.key === 'ALL' ? disputes.length : disputes.filter((d) => d.status === t.key).length;
            return (
              <TouchableOpacity
                key={t.key}
                style={[styles.tab, activeTab === t.key && styles.tabActive]}
                onPress={() => setActiveTab(t.key)}
                activeOpacity={0.75}
              >
                <Text style={[styles.tabText, activeTab === t.key && styles.tabTextActive]}>
                  {t.label}
                </Text>
                {count > 0 && (
                  <View style={[styles.tabBadge, activeTab === t.key && styles.tabBadgeActive]}>
                    <Text style={[styles.tabBadgeText, activeTab === t.key && styles.tabBadgeTextActive]}>
                      {count}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* File dispute button */}
        <TouchableOpacity style={styles.fileBtn} onPress={() => setShowModal(true)} activeOpacity={0.8}>
          <Ionicons name="add" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* ── Content ── */}
      {isLoading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading disputes…</Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.primary} />
          }
        >
          {filtered.length === 0 ? (
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIconWrap}>
                <Ionicons name="shield-checkmark-outline" size={40} color={Colors.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>
                {activeTab === 'ALL' ? 'No disputes yet' : `No ${activeTab.toLowerCase().replace('_', ' ')} disputes`}
              </Text>
              <Text style={styles.emptySub}>
                {activeTab === 'ALL'
                  ? 'File a dispute if you have issues with a guest booking.'
                  : 'Check another tab for disputes.'}
              </Text>
              {activeTab === 'ALL' && (
                <TouchableOpacity style={styles.emptyAction} onPress={() => setShowModal(true)} activeOpacity={0.8}>
                  <Ionicons name="add-circle-outline" size={16} color={Colors.primary} />
                  <Text style={styles.emptyActionText}>File a Dispute</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.list}>
              {filtered.map((d, i) => (
                <DisputeCard key={d.id} dispute={d} onEscalate={handleEscalate} index={i} />
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {/* ── File dispute modal ── */}
      <FileDisputeModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleCreate}
        isLoading={createDispute.isPending}
      />
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.surface },

  // Tab bar
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingRight: 12,
  },
  tabContent: { paddingHorizontal: 16, gap: 4, paddingVertical: 8 },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
  },
  tabActive: { backgroundColor: Colors.primary },
  tabText: {
    fontSize: 13,
    fontFamily: FontFamily.medium,
    color: Colors.textSecondary,
  },
  tabTextActive: { color: '#fff' },
  tabBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabBadgeActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  tabBadgeText: { fontSize: 10, fontFamily: FontFamily.bold, color: Colors.textSecondary },
  tabBadgeTextActive: { color: '#fff' },

  fileBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 'auto',
    flexShrink: 0,
    ...Shadow.sm,
  },

  // Content
  scroll: { padding: 16, paddingBottom: 32 },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 12 },
  loadingText: { fontSize: 14, fontFamily: FontFamily.medium, color: Colors.textMuted },
  list: { gap: 10 },

  // Dispute card
  card: {
    backgroundColor: Colors.background,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    ...Shadow.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  cardHeaderMain: { flex: 1, gap: 2 },
  cardTitle: { fontSize: 14, fontFamily: FontFamily.bold, color: Colors.textPrimary },
  cardSub: { fontSize: 12, fontFamily: FontFamily.sans, color: Colors.textMuted },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
    flexShrink: 0,
  },
  statusText: { fontSize: 11, fontFamily: FontFamily.bold },
  cardBody: { paddingHorizontal: 14, paddingBottom: 14 },
  cardDivider: { height: 1, backgroundColor: Colors.divider, marginBottom: 12 },
  metaRow: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  metaItem: { flex: 1, gap: 2 },
  metaLabel: { fontSize: 10, fontFamily: FontFamily.bold, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  metaValue: { fontSize: 13, fontFamily: FontFamily.medium, color: Colors.textPrimary },
  descriptionWrap: { gap: 4, marginBottom: 10 },
  descriptionText: { fontSize: 13, fontFamily: FontFamily.sans, color: Colors.textSecondary, lineHeight: 20 },
  resolutionWrap: {
    backgroundColor: '#ECFDF5',
    borderRadius: Radius.md,
    padding: 12,
    gap: 6,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },
  resolutionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  resolutionLabel: { fontSize: 11, fontFamily: FontFamily.bold, color: Colors.success },
  resolutionText: { fontSize: 13, fontFamily: FontFamily.sans, color: Colors.textSecondary, lineHeight: 19 },
  escalateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.warning,
    backgroundColor: '#FFFBEB',
    justifyContent: 'center',
  },
  escalateBtnText: { fontSize: 13, fontFamily: FontFamily.bold, color: Colors.warning },

  // Empty state
  emptyWrap: { paddingVertical: 60, alignItems: 'center', gap: 10 },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: { fontSize: 16, fontFamily: FontFamily.bold, color: Colors.textPrimary },
  emptySub: { fontSize: 13, fontFamily: FontFamily.sans, color: Colors.textMuted, textAlign: 'center', paddingHorizontal: 24 },
  emptyAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    backgroundColor: '#FFF1F2',
  },
  emptyActionText: { fontSize: 13, fontFamily: FontFamily.bold, color: Colors.primary },

  // Modal
  modalRoot: { flex: 1, backgroundColor: Colors.background },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  modalClose: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: { fontSize: 17, fontFamily: FontFamily.bold, color: Colors.textPrimary },
  modalBody: { flex: 1, paddingHorizontal: 20 },
  modalInfo: {
    fontSize: 13,
    fontFamily: FontFamily.sans,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginTop: 16,
    marginBottom: 20,
    padding: 14,
    backgroundColor: '#EFF6FF',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  fieldLabel: {
    fontSize: 13,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    marginBottom: 6,
    marginTop: 16,
  },
  fieldInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    fontFamily: FontFamily.sans,
    color: Colors.textPrimary,
  },
  fieldTextArea: { minHeight: 110, paddingTop: 12 },
  fieldHint: { fontSize: 11, fontFamily: FontFamily.sans, color: Colors.textMuted, marginTop: 4 },
  reasonGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reasonChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  reasonChipActive: { backgroundColor: '#FFF1F2', borderColor: Colors.primary },
  reasonChipText: { fontSize: 12, fontFamily: FontFamily.medium, color: Colors.textSecondary },
  reasonChipTextActive: { color: Colors.primary },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 15,
    borderRadius: Radius.lg,
    marginTop: 24,
    ...Shadow.md,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { fontSize: 15, fontFamily: FontFamily.bold, color: '#fff' },
});
