import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TextInput, StyleSheet,
  SafeAreaView, TouchableOpacity, ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';

type Tab = 'requests' | 'suggestions' | 'following' | 'followers';

type FollowState = 'none' | 'pending' | 'approved';

export default function FriendsScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('suggestions');
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [followStates, setFollowStates] = useState<Record<string, FollowState>>({});
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) setUserId(data.user.id);
    });
  }, []);

  useEffect(() => {
    if (userId) loadTab();
  }, [tab, userId]);

  async function loadFollowStates(profiles: any[]) {
    if (!profiles.length) return;
    const ids = profiles.map((p) => p.id);
    const { data } = await supabase
      .from('follows')
      .select('followed_id, status')
      .eq('follower_id', userId)
      .in('followed_id', ids);
    const states: Record<string, FollowState> = {};
    (data ?? []).forEach((f: any) => { states[f.followed_id] = f.status; });
    setFollowStates(states);
  }

  async function loadTab() {
    setLoading(true);
    let data: any[] = [];

    if (tab === 'requests') {
      const res = await supabase
        .from('follows')
        .select('follower_id, profiles!follows_follower_id_fkey(id, name, username, photo_url, occupation)')
        .eq('followed_id', userId)
        .eq('status', 'pending');
      data = (res.data ?? []).map((r: any) => r.profiles);
    } else if (tab === 'following') {
      const res = await supabase
        .from('follows')
        .select('followed_id, profiles!follows_followed_id_fkey(id, name, username, photo_url, occupation)')
        .eq('follower_id', userId)
        .eq('status', 'approved');
      data = (res.data ?? []).map((r: any) => r.profiles);
    } else if (tab === 'followers') {
      const res = await supabase
        .from('follows')
        .select('follower_id, profiles!follows_follower_id_fkey(id, name, username, photo_url, occupation)')
        .eq('followed_id', userId)
        .eq('status', 'approved');
      data = (res.data ?? []).map((r: any) => r.profiles);
    } else {
      const res = await supabase.rpc('get_follow_suggestions', { p_user_id: userId, p_limit: 20 });
      data = res.data ?? [];
    }

    setResults(data);
    await loadFollowStates(data);
    setLoading(false);
  }

  async function searchUsers(query: string) {
    setSearch(query);
    if (query.length < 2) { loadTab(); return; }
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('id, name, username, photo_url, occupation')
      .or(`username.ilike.%${query}%,name.ilike.%${query}%`)
      .neq('id', userId)
      .limit(20);
    setResults(data ?? []);
    await loadFollowStates(data ?? []);
    setLoading(false);
  }

  async function approveRequest(followerId: string) {
    await supabase.from('follows').update({ status: 'approved' })
      .eq('follower_id', followerId).eq('followed_id', userId);
    loadTab();
  }

  async function declineRequest(followerId: string) {
    await supabase.from('follows').delete()
      .eq('follower_id', followerId).eq('followed_id', userId);
    loadTab();
  }

  async function toggleFollow(targetId: string) {
    const state = followStates[targetId];
    if (state === 'approved' || state === 'pending') {
      await supabase.from('follows').delete()
        .eq('follower_id', userId).eq('followed_id', targetId);
      setFollowStates((prev) => ({ ...prev, [targetId]: 'none' }));
    } else {
      const { data: target } = await supabase
        .from('profiles').select('is_private').eq('id', targetId).single();
      const isPrivate = target?.is_private ?? false;
      const newStatus: FollowState = isPrivate ? 'pending' : 'approved';
      await supabase.from('follows').upsert({
        follower_id: userId, followed_id: targetId, status: newStatus,
      });
      setFollowStates((prev) => ({ ...prev, [targetId]: newStatus }));
    }
  }

  const TABS: { key: Tab; label: string }[] = [
    { key: 'requests', label: 'Requests' },
    { key: 'suggestions', label: 'Suggested' },
    { key: 'following', label: 'Following' },
    { key: 'followers', label: 'Followers' },
  ];

  function FollowButton({ id }: { id: string }) {
    const state = followStates[id] ?? 'none';
    if (state === 'approved') {
      return (
        <TouchableOpacity onPress={() => toggleFollow(id)} style={[styles.followBtn, styles.followBtnActive]}>
          <Text style={[styles.followBtnText, styles.followBtnTextActive]}>Following</Text>
        </TouchableOpacity>
      );
    }
    if (state === 'pending') {
      return (
        <TouchableOpacity onPress={() => toggleFollow(id)} style={[styles.followBtn, styles.followBtnPending]}>
          <Text style={[styles.followBtnText, styles.followBtnTextPending]}>Requested</Text>
        </TouchableOpacity>
      );
    }
    return (
      <TouchableOpacity onPress={() => toggleFollow(id)} style={styles.followBtn}>
        <Text style={styles.followBtnText}>Follow</Text>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.heading}>Friends</Text>

        {/* Search */}
        <View style={styles.searchRow}>
          <TextInput
            style={styles.search}
            placeholder="Search by name or username"
            placeholderTextColor={colors.textDisabled}
            value={search}
            onChangeText={searchUsers}
            autoCapitalize="none"
          />
        </View>

        {/* Tabs */}
        {!search && (
          <View style={styles.tabs}>
            {TABS.map((t) => (
              <TouchableOpacity
                key={t.key}
                onPress={() => setTab(t.key)}
                style={[styles.tabBtn, tab === t.key && styles.tabBtnActive]}
              >
                <Text style={[styles.tabLabel, tab === t.key && styles.tabLabelActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.row}
                onPress={() => router.push(`/user/${item.id}`)}
                activeOpacity={0.7}
              >
                <Avatar uri={item.photo_url} name={item.name} size="md" />
                <View style={styles.info}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.username}>
                    @{item.username}
                    {item.occupation ? `  ·  ${item.occupation}` : ''}
                  </Text>
                  {item.shared_mutuals > 0 && (
                    <Text style={styles.mutualHint}>{item.shared_mutuals} mutual connection{item.shared_mutuals !== 1 ? 's' : ''}</Text>
                  )}
                </View>
                {tab === 'requests' ? (
                  <View style={styles.reqBtns}>
                    <TouchableOpacity onPress={() => approveRequest(item.id)} style={styles.acceptBtn}>
                      <Text style={styles.acceptBtnText}>Accept</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => declineRequest(item.id)} style={styles.declineBtn}>
                      <Text style={styles.declineBtnText}>Decline</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <FollowButton id={item.id} />
                )}
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <EmptyState
                title={tab === 'requests' ? 'No pending requests' : 'Nobody here yet'}
                subtitle={tab === 'suggestions' ? 'Try searching by name or username.' : undefined}
              />
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  container: { flex: 1, paddingTop: spacing[5] },
  heading: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.textPrimary,
    paddingHorizontal: spacing[5],
    marginBottom: spacing[4],
  },
  searchRow: { paddingHorizontal: spacing[5], marginBottom: spacing[3] },
  search: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
    height: 48,
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: spacing[5],
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  tabBtn: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  tabBtnActive: { backgroundColor: colors.primary },
  tabLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  tabLabelActive: { color: colors.white },
  loader: { marginTop: spacing[8] },
  list: { paddingHorizontal: spacing[5], gap: spacing[4], paddingBottom: spacing[8] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  info: { flex: 1 },
  name: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  username: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  reqBtns: { flexDirection: 'row', gap: spacing[2] },
  acceptBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
  },
  acceptBtnText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.white,
  },
  declineBtn: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  declineBtnText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  followBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    minWidth: 80,
    alignItems: 'center',
  },
  followBtnActive: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  followBtnPending: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  followBtnText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.white,
  },
  followBtnTextActive: { color: colors.textSecondary },
  followBtnTextPending: { color: colors.textDisabled },
  mutualHint: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textDisabled,
    marginTop: 2,
  },
});
