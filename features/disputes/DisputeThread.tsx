import React, { useRef, useState, useEffect, useCallback } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  Image, StyleSheet, ActivityIndicator, Modal, Pressable, Platform,
  KeyboardAvoidingView,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import Animated, { FadeInUp } from 'react-native-reanimated'
import { Colors, FontFamily, Radius, Shadow } from '@/constants/theme'
import { useDisputeMessages, useSendDisputeMessage } from './hooks'
import type { DisputeMsg, Dispute } from './types'

// ── Avatar ─────────────────────────────────────────────────────────────────────

function SenderAvatar({ sender, size = 32 }: {
  sender: { name: string; avatar: string | null; role: string }
  size?: number
}) {
  const isAdmin = sender.role === 'ADMIN'
  const bg = isAdmin ? '#8B5CF6' : Colors.primary
  if (sender.avatar) {
    return <Image source={{ uri: sender.avatar }} style={{ width: size, height: size, borderRadius: size / 2 }} />
  }
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontSize: size * 0.38, fontFamily: FontFamily.bold }}>
        {sender.name[0].toUpperCase()}
      </Text>
    </View>
  )
}

// ── Message bubble ─────────────────────────────────────────────────────────────

function MsgBubble({ msg, currentUserId }: { msg: DisputeMsg; currentUserId: string }) {
  const isMine = msg.sender.id === currentUserId
  const isAdmin = msg.sender.role === 'ADMIN'
  const [lightbox, setLightbox] = useState<string | null>(null)

  const time = new Date(msg.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })

  return (
    <Animated.View entering={FadeInUp.springify()}
      style={[s.row, isMine ? s.rowReverse : s.rowForward]}>
      {!isMine && <View style={s.avatarWrap}><SenderAvatar sender={msg.sender} /></View>}

      <View style={[s.bubbleWrap, isMine ? s.bubbleWrapMine : s.bubbleWrapOther]}>
        {!isMine && (
          <View style={s.senderRow}>
            <Text style={s.senderName}>{msg.sender.name}</Text>
            {isAdmin && <View style={s.adminBadge}><Text style={s.adminBadgeText}>Admin</Text></View>}
          </View>
        )}

        {msg.body ? (
          <View style={[s.bubble, isMine ? s.bubbleMine : isAdmin ? s.bubbleAdmin : s.bubbleOther]}>
            <Text style={[s.bubbleText, isMine ? s.bubbleTextMine : s.bubbleTextOther]}>{msg.body}</Text>
          </View>
        ) : null}

        {msg.imageUrls.length > 0 && (
          <View style={s.imagesRow}>
            {msg.imageUrls.map((url, i) => (
              <TouchableOpacity key={i} onPress={() => setLightbox(url)} activeOpacity={0.85}>
                <Image source={{ uri: url }} style={s.evidenceThumb} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text style={[s.timestamp, isMine ? s.timestampMine : s.timestampOther]}>{time}</Text>
      </View>

      {isMine && <View style={s.avatarWrap}><SenderAvatar sender={msg.sender} /></View>}

      {/* Lightbox */}
      <Modal visible={!!lightbox} transparent animationType="fade" onRequestClose={() => setLightbox(null)}>
        <Pressable style={s.lightboxBg} onPress={() => setLightbox(null)}>
          {lightbox && <Image source={{ uri: lightbox }} style={s.lightboxImg} resizeMode="contain" />}
          <TouchableOpacity style={s.lightboxClose} onPress={() => setLightbox(null)}>
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
        </Pressable>
      </Modal>
    </Animated.View>
  )
}

// ── Compose bar ────────────────────────────────────────────────────────────────

export function DisputeComposeBar({ disputeId, closed }: { disputeId: string; closed: boolean }) {
  const [text, setText] = useState('')
  const [images, setImages] = useState<{ uri: string; name: string; type: string }[]>([])
  const send = useSendDisputeMessage(disputeId)

  async function pickImages() {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    })
    if (!res.canceled) {
      const picked = res.assets.slice(0, 5 - images.length).map(a => ({
        uri: a.uri,
        name: a.fileName ?? `photo_${Date.now()}.jpg`,
        type: a.mimeType ?? 'image/jpeg',
      }))
      setImages(prev => [...prev, ...picked].slice(0, 5))
    }
  }

  function removeImage(idx: number) {
    setImages(prev => prev.filter((_, i) => i !== idx))
  }

  async function handleSend() {
    if (!text.trim() && images.length === 0) return
    const form = new FormData() as any
    if (text.trim()) form.append('body', text.trim())
    images.forEach(img => form.append('images', { uri: img.uri, name: img.name, type: img.type } as any))
    try {
      await send.mutateAsync(form)
      setText('')
      setImages([])
    } catch { /* mutation handles error */ }
  }

  if (closed) {
    return (
      <View style={s.closedBar}>
        <Ionicons name="lock-closed-outline" size={14} color={Colors.textMuted} />
        <Text style={s.closedText}>Dispute closed — no further messages</Text>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.compose}>
        {/* Image previews */}
        {images.length > 0 && (
          <View style={s.previewRow}>
            {images.map((img, i) => (
              <View key={i} style={s.previewWrap}>
                <Image source={{ uri: img.uri }} style={s.previewImg} />
                <TouchableOpacity onPress={() => removeImage(i)} style={s.previewRemove}>
                  <Ionicons name="close" size={10} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        <View style={s.inputRow}>
          <TouchableOpacity onPress={pickImages} disabled={images.length >= 5} style={s.attachBtn}>
            <Ionicons name="image-outline" size={20} color={images.length >= 5 ? Colors.textMuted : Colors.textSecondary} />
          </TouchableOpacity>

          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Message or attach evidence…"
            placeholderTextColor={Colors.textMuted}
            multiline
            style={s.input}
          />

          <TouchableOpacity
            onPress={handleSend}
            disabled={send.isPending || (!text.trim() && images.length === 0)}
            style={[s.sendBtn, (send.isPending || (!text.trim() && images.length === 0)) && s.sendBtnDisabled]}
          >
            {send.isPending
              ? <ActivityIndicator size="small" color="#fff" />
              : <Ionicons name="send" size={16} color="#fff" />
            }
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}

// ── Full thread panel ─────────────────────────────────────────────────────────

export function DisputeThread({ dispute, currentUserId }: { dispute: Dispute; currentUserId: string }) {
  const { data, isLoading } = useDisputeMessages(dispute.id)
  const messages = data?.data ?? []
  const listRef = useRef<FlatList>(null)
  const isClosed = dispute.status === 'RESOLVED' || dispute.status === 'DISMISSED'

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 150)
    }
  }, [messages.length])

  return (
    <View style={s.thread}>
      {/* Opening description */}
      <View style={s.origDesc}>
        <Text style={s.origDescLabel}>Original Description</Text>
        <Text style={s.origDescText}>{dispute.description}</Text>
      </View>

      {/* Messages */}
      {isLoading ? (
        <View style={s.loadingCenter}>
          <ActivityIndicator size="small" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={m => m.id}
          renderItem={({ item }) => <MsgBubble msg={item} currentUserId={currentUserId} />}
          contentContainerStyle={s.msgList}
          ListEmptyComponent={
            <Text style={s.emptyThread}>No messages yet. Start the conversation.</Text>
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Resolution */}
      {dispute.resolution && (
        <View style={s.resolution}>
          <Ionicons name="shield-checkmark-outline" size={14} color={Colors.success} />
          <View style={{ flex: 1 }}>
            <Text style={s.resolutionLabel}>Admin Resolution</Text>
            <Text style={s.resolutionText}>{dispute.resolution}</Text>
          </View>
        </View>
      )}

      <DisputeComposeBar disputeId={dispute.id} closed={isClosed} />
    </View>
  )
}

// ── Styles ─────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  thread: { flex: 1 },
  msgList: { padding: 12, gap: 14 },
  loadingCenter: { padding: 32, alignItems: 'center' },
  emptyThread: { textAlign: 'center', color: Colors.textMuted, fontSize: 12, fontFamily: FontFamily.sans, paddingVertical: 24 },

  // Rows
  row: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  rowForward: {},
  rowReverse: { flexDirection: 'row-reverse' },
  avatarWrap: { marginBottom: 14 },

  // Bubble
  bubbleWrap: { maxWidth: '75%', gap: 4 },
  bubbleWrapMine: { alignItems: 'flex-end' },
  bubbleWrapOther: { alignItems: 'flex-start' },
  senderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  senderName: { fontSize: 11, fontFamily: FontFamily.bold, color: Colors.textSecondary },
  adminBadge: { backgroundColor: '#F3E8FF', borderRadius: 99, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1, borderColor: '#E9D5FF' },
  adminBadgeText: { fontSize: 9, fontFamily: FontFamily.bold, color: '#7C3AED' },
  bubble: { borderRadius: Radius.lg, paddingHorizontal: 12, paddingVertical: 8, ...Shadow.sm },
  bubbleMine: { backgroundColor: Colors.primary, borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderBottomLeftRadius: 4 },
  bubbleAdmin: { backgroundColor: '#F3E8FF', borderWidth: 1, borderColor: '#E9D5FF', borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 13, fontFamily: FontFamily.sans, lineHeight: 19 },
  bubbleTextMine: { color: '#fff' },
  bubbleTextOther: { color: Colors.textPrimary },
  timestamp: { fontSize: 10, fontFamily: FontFamily.sans, marginTop: 2 },
  timestampMine: { color: Colors.textMuted, textAlign: 'right' },
  timestampOther: { color: Colors.textMuted },

  // Evidence images
  imagesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  evidenceThumb: { width: 90, height: 90, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border },

  // Lightbox
  lightboxBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.88)', alignItems: 'center', justifyContent: 'center' },
  lightboxImg: { width: '90%', height: '75%' },
  lightboxClose: { position: 'absolute', top: 48, right: 20, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },

  // Original description
  origDesc: { margin: 12, padding: 12, backgroundColor: Colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border },
  origDescLabel: { fontSize: 10, fontFamily: FontFamily.bold, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  origDescText: { fontSize: 13, fontFamily: FontFamily.sans, color: Colors.textSecondary, lineHeight: 19 },

  // Resolution
  resolution: { flexDirection: 'row', gap: 8, margin: 12, padding: 12, backgroundColor: '#ECFDF5', borderRadius: Radius.md, borderWidth: 1, borderColor: '#A7F3D0', alignItems: 'flex-start' },
  resolutionLabel: { fontSize: 10, fontFamily: FontFamily.bold, color: Colors.success, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 },
  resolutionText: { fontSize: 13, fontFamily: FontFamily.sans, color: '#065F46', lineHeight: 19 },

  // Compose
  compose: { borderTopWidth: 1, borderTopColor: Colors.divider, backgroundColor: Colors.background, padding: 10 },
  closedBar: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 14, borderTopWidth: 1, borderTopColor: Colors.divider, backgroundColor: Colors.surface },
  closedText: { fontSize: 12, fontFamily: FontFamily.sans, color: Colors.textMuted },
  previewRow: { flexDirection: 'row', gap: 8, marginBottom: 8, flexWrap: 'wrap' },
  previewWrap: { position: 'relative' },
  previewImg: { width: 56, height: 56, borderRadius: Radius.sm },
  previewRemove: { position: 'absolute', top: -4, right: -4, width: 18, height: 18, borderRadius: 9, backgroundColor: '#374151', alignItems: 'center', justifyContent: 'center' },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  attachBtn: { width: 38, height: 38, borderRadius: Radius.md, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, fontFamily: FontFamily.sans, color: Colors.textPrimary, maxHeight: 100 },
  sendBtn: { width: 38, height: 38, borderRadius: Radius.md, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  sendBtnDisabled: { opacity: 0.5 },
})
