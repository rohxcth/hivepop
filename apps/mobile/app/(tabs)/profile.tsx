import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView, TouchableOpacity, Alert, Switch
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import type { Profile } from '@hivepop/shared';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [mutualCount, setMutualCount] = useState(0);
  const [isPrivate, setIsPrivate] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const user = (await supabase.auth.getUser()).data.user!;

    const [profileRes, mutualRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('mutuals').select('user_a', { count: 'exact', head: true })
        .or(`user_a.eq.${user.id},user_b.eq.${user.id}`),
    ]);

    setProfile(profileRes.data);
    setIsPrivate(profileRes.data?.is_private ?? false);
    setMutualCount(mutualRes.count ?? 0);
  }

  async function togglePrivacy(value: boolean) {
    setIsPrivate(value);
    const user = (await supabase.auth.getUser()).data.user!;
    await supabase.from('profiles').update({ is_private: value }).eq('id', user.id);
  }

  async function signOut() {
    Alert.alert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut();
        },
      },
    ]);
  }

  async function deleteAccount() {
    Alert.alert(
      'Delete account',
      'This permanently deletes your account and all your data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await supabase.rpc('delete_my_account');
            await supabase.auth.signOut();
          },
        },
      ]
    );
  }

  if (!profile) return null;

  const SETTINGS = [
    { label: 'Edit profile', onPress: () => router.push('/(auth)/profile-setup') },
    { label: 'Invite friends & shuffle credits', onPress: () => router.push('/invite') },
    { label: 'Blocked users', onPress: () => router.push('/blocked-users') },
    { label: 'Notifications', onPress: () => router.push('/notifications-settings') },
    { label: 'Terms of Service', onPress: () => router.push('/terms') },
    { label: 'Privacy Policy', onPress: () => router.push('/privacy') },
    { label: 'Support', onPress: () => { } },
    { label: 'Sign out', onPress: signOut },
    { label: 'Delete account', onPress: deleteAccount, danger: true },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Avatar uri={profile.photo_url} name={profile.name} size="xl" />
          <Text style={styles.name}>{profile.name}</Text>
          <Text style={styles.username}>@{profile.username}</Text>
          {profile.university && <Text style={styles.uni}>{profile.university}</Text>}
        </View>

        {/* Profile details */}
        {(profile.occupation || (profile.interests?.length > 0) || profile.mbti || profile.fun_question) && (
          <Card variant="outlined" style={styles.detailsCard}>
            {profile.occupation && (
              <Text style={styles.detailText}>{profile.occupation}</Text>
            )}
            {profile.mbti && (
              <View style={styles.mbtiBadge}>
                <Text style={styles.mbtiBadgeText}>{profile.mbti}</Text>
              </View>
            )}
            {profile.interests?.length > 0 && (
              <View style={styles.interestRow}>
                {profile.interests.map((i) => (
                  <View key={i} style={styles.interestChip}>
                    <Text style={styles.interestText}>{i}</Text>
                  </View>
                ))}
              </View>
            )}
            {profile.fun_question && profile.fun_question_answer && (
              <View style={styles.funQ}>
                <Text style={styles.funQQuestion}>{profile.fun_question}</Text>
                <Text style={styles.funQAnswer}>{profile.fun_question_answer}</Text>
              </View>
            )}
          </Card>
        )}

        {/* Privacy toggle */}
        <Card variant="outlined" style={styles.privacyCard}>
          <Text style={styles.privacyLabel}>Private account</Text>
          <Text style={styles.privacySub}>Only approved followers can see your posts.</Text>
          <View style={styles.privacyRow}>
            <Text style={styles.privacyState}>{isPrivate ? 'Private' : 'Public'}</Text>
            <Switch
              value={isPrivate}
              onValueChange={togglePrivacy}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor={colors.white}
            />
          </View>
        </Card>

        {/* Stats */}
        <View style={styles.stats}>
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{mutualCount}</Text>
            <Text style={styles.statLabel}>Mutuals</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNum}>–</Text>
            <Text style={styles.statLabel}>Hives played</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNum}>–</Text>
            <Text style={styles.statLabel}>Best rank</Text>
          </View>
        </View>

        {/* Settings */}
        <Card variant="outlined" style={styles.settingsCard}>
          {SETTINGS.map((item, i) => (
            <TouchableOpacity
              key={item.label}
              onPress={item.onPress}
              style={[styles.settingRow, i < SETTINGS.length - 1 && styles.settingBorder]}
            >
              <Text style={[styles.settingLabel, item.danger && styles.settingDanger]}>
                {item.label}
              </Text>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          ))}
        </Card>

        <Text style={styles.support}>Hivepop · support@hivepop.com.au</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  scroll: { padding: spacing[5], gap: spacing[5] },
  header: { alignItems: 'center', gap: spacing[2], paddingTop: spacing[4] },
  name: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.textPrimary,
  },
  username: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textSecondary,
  },
  uni: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  stats: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing[4],
  },
  statItem: { flex: 1, alignItems: 'center', gap: spacing[1] },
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
  statDivider: { width: 1, backgroundColor: colors.border, marginVertical: spacing[1] },
  settingsCard: { padding: 0, overflow: 'hidden' },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    minHeight: 52,
  },
  settingBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  settingLabel: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  settingDanger: { color: colors.error },
  chevron: { color: colors.textDisabled, fontSize: 18 },
  support: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textDisabled,
    textAlign: 'center',
  },

  // Profile details card
  detailsCard: { gap: spacing[3] },
  detailText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textSecondary,
  },
  mbtiBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
  },
  mbtiBadgeText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.sm,
    color: colors.primary,
  },
  interestRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  interestChip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  interestText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textPrimary,
  },
  funQ: { gap: spacing[1] },
  funQQuestion: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  funQAnswer: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },

  // Privacy card
  privacyCard: { gap: spacing[2] },
  privacyLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  privacySub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  privacyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing[1],
  },
  privacyState: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
});
