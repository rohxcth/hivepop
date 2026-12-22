import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, FlatList, TextInput, StyleSheet, SafeAreaView,
  TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import { Avatar } from '@/components/ui/Avatar';

interface Message {
  id: string;
  sender_id: string;
  text: string;
  created_at: string;
  profiles: { name: string; username: string; photo_url: string | null } | null;
}

export default function TeamChatScreen() {
  const router = useRouter();
  const { team_id } = useLocalSearchParams<{ team_id: string }>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [userId, setUserId] = useState('');
  const [teamName, setTeamName] = useState('Team Chat');
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) setUserId(data.user.id);
    });
    loadMessages();
    loadTeamName();

    // Realtime subscription
    const channel = supabase
      .channel(`team-chat:${team_id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `team_id=eq.${team_id}`,
      }, async (payload) => {
        // Fetch the sender profile for the new message
        const { data: msg } = await supabase
          .from('messages')
          .select('*, profiles(name, username, photo_url)')
          .eq('id', payload.new.id)
          .single();
        if (msg) {
          setMessages((prev) => [...prev, msg]);
          setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [team_id]);

  async function loadTeamName() {
    const { data } = await supabase.from('teams').select('name').eq('id', team_id).single();
    if (data) setTeamName(data.name);
  }

  async function loadMessages() {
    setLoading(true);
    const { data } = await supabase
      .from('messages')
      .select('*, profiles(name, username, photo_url)')
      .eq('team_id', team_id)
      .order('created_at', { ascending: true })
      .limit(100);
    setMessages(data ?? []);
    setLoading(false);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: false }), 100);
  }

  async function send() {
    if (!text.trim() || sending) return;
    setSending(true);
    const msgText = text.trim();
    setText('');
    await supabase.from('messages').insert({
      team_id,
      sender_id: userId,
      text: msgText,
    });
    setSending(false);
  }

  function formatTime(iso: string) {
    return new Date(iso).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{teamName}</Text>
          <View style={{ width: 60 }} />
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messageList}
            renderItem={({ item }) => {
              const isMe = item.sender_id === userId;
              return (
                <View style={[styles.msgRow, isMe && styles.msgRowMe]}>
                  {!isMe && (
                    <Avatar
                      uri={item.profiles?.photo_url ?? null}
                      name={item.profiles?.name ?? '?'}
                      size="sm"
                    />
                  )}
                  <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
                    {!isMe && (
                      <Text style={styles.senderName}>{item.profiles?.name?.split(' ')[0]}</Text>
                    )}
                    <Text style={[styles.msgText, isMe && styles.msgTextMe]}>{item.text}</Text>
                    <Text style={[styles.msgTime, isMe && styles.msgTimeMe]}>{formatTime(item.created_at)}</Text>
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={
              <Text style={styles.empty}>No messages yet. Say hello!</Text>
            }
          />
        )}

        {/* Input bar */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Message your team…"
            placeholderTextColor={colors.textDisabled}
            value={text}
            onChangeText={setText}
            multiline
            maxLength={1000}
            onSubmitEditing={send}
            returnKeyType="send"
          />
          <TouchableOpacity
            onPress={send}
            style={[styles.sendBtn, (!text.trim() || sending) && styles.sendBtnDisabled]}
            disabled={!text.trim() || sending}
          >
            <Text style={styles.sendBtnText}>↑</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { padding: spacing[1] },
  backText: { fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.sm, color: colors.primary },
  title: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.base, color: colors.textPrimary },
  messageList: { padding: spacing[4], gap: spacing[3] },
  empty: { textAlign: 'center', color: colors.textDisabled, fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, marginTop: 40 },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing[2] },
  msgRowMe: { flexDirection: 'row-reverse' },
  bubble: {
    maxWidth: '75%',
    borderRadius: radius.lg,
    padding: spacing[3],
    gap: 2,
  },
  bubbleThem: { backgroundColor: colors.surface },
  bubbleMe: { backgroundColor: colors.primary },
  senderName: { fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.xs, color: colors.primary, marginBottom: 2 },
  msgText: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.base, color: colors.textPrimary },
  msgTextMe: { color: colors.white },
  msgTime: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.xs, color: colors.textDisabled, marginTop: 2 },
  msgTimeMe: { color: 'rgba(255,255,255,0.6)', textAlign: 'right' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendBtnText: { color: colors.white, fontSize: 20, fontWeight: '700', marginBottom: 2 },
});
