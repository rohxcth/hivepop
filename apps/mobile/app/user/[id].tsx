import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView,
  TouchableOpacity, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import type { Profile } from '@hivepop/shared';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';

type FollowState = 'none' | 'pending' | 'approved';

export default function UserProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [followState, setFollowState] = useState<FollowState>('none');
  const [mutualCount, setMutualCount] = useState(0);
  const [hivesPlayed, setHivesPlayed] = useState(0);
  const [myId, setMyId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, [id]);

  async function load() {
    const user = (await supabase.auth.getUser()).data.user!;
    setMyId(user.id);

    const [profileRes, followRes, mutualRes, hivesRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', id).single(),
      supabase.from('follows')
        .select('status')
        .eq('follower_id', user.id)
        .eq('followed_id', id)
        .maybeSingle(),
      supabase.rpc('count_shared_mutuals', { p_user_a: user.id, p_user_b: id }),
      supabase.from('results')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', id),
    ]);

    setProfile(profileRes.data);
    setFollowState((followRes.data?.status ?? 'none') as FollowState);
    setMutualCount(mutualRes.data ?? 0);
    setHivesPlayed(hivesRes.count ?? 0);
    setLoading(false);
  }

  async function toggleFollow() {
    if (followState === 'approved' || followState === 'pending') {
      await supabase.from('follows').delete()
        .eq('follower_id', myId).eq('followed_id', id);
      setFollowState('none');
    } else {
      const targetIsPrivate = profile?.is_private ?? false;
      await supabase.from('follows').upsert({
        follower_id: myId,
        followed_id: id,
        status: targetIsPrivate ? 'pending' : 'approved',
      });
      setFollowState(targetIsPrivate ? 'pending' : 'approved');
    }
  }

  async function blockUser() {
    Alert.alert('Block user', `Block @${profile?.username}? They won't be able to see your profile or follow you.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Block',
        style: 'destructive',
        onPress: async () => {
          await supabase.from('blocks').insert({ blocker_id: myId, blocked_id: id });
          await supabase.from('follows').delete()
            .or(`and(follower_id.eq.${myId},followed_id.eq.${id}),and(follower_id.eq.${id},followed_id.eq.${myId})`);
          router.back();
        },
      },
    ]);
  }

  async function reportUser() {
    await supabase.from('reports').insert({
      reporter_id: myId,
      target_type: 'profile',
      target_id: id,
      reason: 'Reported from profile view',
    });
    Alert.alert('Report submitted', 'Thanks for letting us know. We\'ll review this account.');
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </SafeAreaView>
    );
  }

  if (!profile) return null;

  const canSeeDetails = !profile.is_private || followState === 'approved';

  function FollowBtn() {
    if (followState === 'approved') {
      return (
        <TouchableOpacity onPress={toggleFollow} style={[styles.followBtn, styles.followBtnFollowing]}>
          <Text style={[styles.followBtnText, styles.followBtnTextFollowing]}>Following</Text>
        </TouchableOpacity>
      );
    }
    if (followState === 'pending') {
      return (
        <TouchableOpacity onPress={toggleFollow} style={[styles.followBtn, styles.followBtnPending]}>
          <Text style={[styles.followBtnText, styles.followBtnTextPending]}>Requested</Text>
        </TouchableOpacity>
      );
    }
    return (
      <TouchableOpacity onPress={toggleFollow} style={styles.followBtn}>
        <Text style={styles.followBtnText}>Follow</Text>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.nav}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => Alert.alert('Options', undefined, [
          { text: 'Report', onPress: reportUser },
          { text: 'Block', style: 'destructive', onPress: blockUser },
          { text: 'Cancel', style: 'cancel' },
        ])}>
          <Text style={styles.moreBtn}>•••</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Profile header */}
        <View style={styles.header}>
          <Avatar uri={profile.photo_url} name={profile.name} size="xl" />
          <Text style={styles.name}>{profile.name}</Text>
          <Text style={styles.username}>@{profile.username}</Text>
          {profile.occupation && <Text style={styles.occupation}>{profile.occupation}</Text>}
          {mutualCount > 0 && (
            <Text style={styles.mutuals}>{mutualCount} mutual connection{mutualCount !== 1 ? 's' : ''}</Text>
          )}
          <FollowBtn />
        </View>

        {/* Stats */}
        <View style={styles.stats}>
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{hivesPlayed}</Text>
            <Text style={styles.statLabel}>Hives</Text>
          </View>
        </View>

        {/* Private lock */}
        {!canSeeDetails && (
          <View style={styles.privateLock}>
            <Text style={styles.lockIcon}>🔒</Text>
            <Text style={styles.lockTitle}>This account is private</Text>
            <Text style={styles.lockSub}>Follow to see their profile details.</Text>
          </View>
        )}

        {/* Profile details */}
        {canSeeDetails && (
          <>
            {profile.mbti && (
              <View style={styles.mbtiBadge}>
                <Text style={styles.mbtiBadgeText}>{profile.mbti}</Text>
              </View>
            )}

            {profile.interests?.length > 0 && (
              <Card variant="outlined" style={styles.detailCard}>
                <Text style={styles.detailLabel}>Interests</Text>
                <View style={styles.chipRow}>
                  {profile.interests.map((interest) => (
                    <View key={interest} style={styles.chip}>
                      <Text style={styles.chipText}>{interest}</Text>
                    </View>
                  ))}
                </View>
              </Card>
            )}

            {profile.fun_question && profile.fun_question_answer && (
              <Card variant="outlined" style={styles.detailCard}>
                <Text style={styles.detailLabel}>{profile.fun_question}</Text>
                <Text style={styles.funAnswer}>{profile.fun_question_answer}</Text>
              </Card>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  loader: { flex: 1 },
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  back: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.primary,
  },
  moreBtn: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.base,
    color: colors.textSecondary,
    letterSpacing: 2,
  },
  scroll: { padding: spacing[5], gap: spacing[4], paddingBottom: spacing[12] },
  header: { alignItems: 'center', gap: spacing[2], paddingTop: spacing[2] },
  name: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.textPrimary,
    marginTop: spacing[2],
  },
  username: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textSecondary,
  },
  occupation: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  mutuals: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.primary,
  },
  followBtn: {
    marginTop: spacing[2],
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[8],
    paddingVertical: spacing[3],
    borderRadius: radius.full,
    minWidth: 140,
    alignItems: 'center',
  },
  followBtnFollowing: {
    backgroundColor: colors.white,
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
    fontSize: typography.size.base,
    color: colors.white,
  },
  followBtnTextFollowing: { color: colors.textSecondary },
  followBtnTextPending: { color: colors.textDisabled },

  stats: {
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing[4],
  },
  statItem: { alignItems: 'center', gap: spacing[1] },
  statNum: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.primary,
  },
  statLabel: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textSecondary,
  },

  privateLock: { alignItems: 'center', paddingVertical: spacing[8], gap: spacing[3] },
  lockIcon: { fontSize: 40 },
  lockTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.lg,
    color: colors.textPrimary,
  },
  lockSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textSecondary,
  },

  mbtiBadge: {
    alignSelf: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
  },
  mbtiBadgeText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.base,
    color: colors.primary,
  },
  detailCard: { gap: spacing[3] },
  detailLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textPrimary,
  },
  funAnswer: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
    lineHeight: 22,
  },
});
