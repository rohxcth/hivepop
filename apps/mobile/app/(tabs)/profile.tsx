import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView,
  TouchableOpacity, Alert, Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius, shadows } from '@hivepop/shared';
import type { Profile } from '@hivepop/shared';
import { Avatar } from '@/components/ui/Avatar';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const MBTI_COLORS: Record<string, { bg: string; text: string }> = {
  INTJ: { bg: '#EEF2FF', text: '#4F46E5' },
  INTP: { bg: '#EEF2FF', text: '#4F46E5' },
  ENTJ: { bg: '#EEF2FF', text: '#4F46E5' },
  ENTP: { bg: '#EEF2FF', text: '#4F46E5' },
  INFJ: { bg: '#F0FDF4', text: '#16A34A' },
  INFP: { bg: '#F0FDF4', text: '#16A34A' },
  ENFJ: { bg: '#F0FDF4', text: '#16A34A' },
  ENFP: { bg: '#F0FDF4', text: '#16A34A' },
  ISTJ: { bg: '#F0F9FF', text: '#0369A1' },
  ISFJ: { bg: '#F0F9FF', text: '#0369A1' },
  ESTJ: { bg: '#F0F9FF', text: '#0369A1' },
  ESFJ: { bg: '#F0F9FF', text: '#0369A1' },
  ISTP: { bg: '#FFFBEB', text: '#B45309' },
  ISFP: { bg: '#FFFBEB', text: '#B45309' },
  ESTP: { bg: '#FFFBEB', text: '#B45309' },
  ESFP: { bg: '#FFFBEB', text: '#B45309' },
};

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [mutualCount, setMutualCount] = useState(0);
  const [hivesPlayed, setHivesPlayed] = useState(0);
  const [isPrivate, setIsPrivate] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    const user = (await supabase.auth.getUser()).data.user!;

    const [profileRes, mutualRes, hivesRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('mutuals').select('user_a', { count: 'exact', head: true })
        .or(`user_a.eq.${user.id},user_b.eq.${user.id}`),
      supabase.from('tickets').select('id', { count: 'exact', head: true })
        .eq('user_id', user.id).eq('status', 'paid'),
    ]);

    setProfile(profileRes.data);
    setIsPrivate(profileRes.data?.is_private ?? false);
    setMutualCount(mutualRes.count ?? 0);
    setHivesPlayed(hivesRes.count ?? 0);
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
        text: 'Sign out', style: 'destructive',
        onPress: async () => { await supabase.auth.signOut(); },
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
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            await supabase.rpc('delete_my_account');
            await supabase.auth.signOut();
          },
        },
      ]
    );
  }

  if (!profile) return null;

  const mbtiColor = profile.mbti ? (MBTI_COLORS[profile.mbti] ?? { bg: colors.primaryLight, text: colors.primary }) : null;
  const hasAbout = profile.occupation || (profile.interests?.length > 0) || profile.mbti || profile.fun_question;

  const SETTINGS: { icon: IoniconName; label: string; onPress: () => void; danger?: boolean; toggle?: boolean }[] = [
    { icon: 'person-outline', label: 'Edit profile', onPress: () => router.push('/(auth)/profile-setup') },
    { icon: 'gift-outline', label: 'Invite friends & shuffle credits', onPress: () => router.push('/invite') },
    { icon: 'ban-outline', label: 'Blocked users', onPress: () => router.push('/blocked-users') },
    { icon: 'notifications-outline', label: 'Notifications', onPress: () => router.push('/notifications-settings') },
    { icon: 'document-text-outline', label: 'Terms of Service', onPress: () => router.push('/terms') },
    { icon: 'shield-outline', label: 'Privacy Policy', onPress: () => router.push('/privacy') },
    { icon: 'help-circle-outline', label: 'Support', onPress: () => {} },
    { icon: 'log-out-outline', label: 'Sign out', onPress: signOut },
    { icon: 'trash-outline', label: 'Delete account', onPress: deleteAccount, danger: true },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Gradient hero */}
        <View style={styles.hero}>
          <LinearGradient
            colors={['#080F5B', '#1C2DB4', '#2E40C8']}
            style={styles.heroGradient}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
          >
            <View style={styles.heroDecoCircle} />
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => router.push('/(auth)/profile-setup')}
              activeOpacity={0.75}
            >
              <Ionicons name="pencil" size={16} color="rgba(255,255,255,0.9)" />
            </TouchableOpacity>
          </LinearGradient>

          {/* Avatar overlapping gradient */}
          <View style={styles.avatarWrapper}>
            <View style={styles.avatarRing}>
              <Avatar uri={profile.photo_url} name={profile.name} size="xl" />
            </View>
          </View>
        </View>

        {/* Identity */}
        <View style={styles.identity}>
          <Text style={styles.name}>{profile.name}</Text>
          <Text style={styles.username}>@{profile.username}</Text>
          {profile.university && (
            <View style={styles.uniBadge}>
              <Ionicons name="school-outline" size={12} color={colors.textSecondary} />
              <Text style={styles.uniText}>{profile.university}</Text>
            </View>
          )}
        </View>

        {/* Stats row */}
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{mutualCount}</Text>
            <Text style={styles.statLabel}>Mutuals</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{hivesPlayed}</Text>
            <Text style={styles.statLabel}>Hives</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statNum, { color: colors.textDisabled }]}>–</Text>
            <Text style={styles.statLabel}>Best rank</Text>
          </View>
        </View>

        {/* About me card */}
        {hasAbout && (
          <View style={styles.aboutCard}>
            <Text style={styles.sectionTitle}>About me</Text>

            {profile.occupation && (
              <View style={styles.aboutRow}>
                <Ionicons name="briefcase-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.aboutText}>{profile.occupation}</Text>
              </View>
            )}

            {profile.mbti && mbtiColor && (
              <View style={styles.aboutRow}>
                <Ionicons name="sparkles-outline" size={16} color={colors.textSecondary} />
                <View style={[styles.mbtiBadge, { backgroundColor: mbtiColor.bg }]}>
                  <Text style={[styles.mbtiBadgeText, { color: mbtiColor.text }]}>{profile.mbti}</Text>
                </View>
              </View>
            )}

            {profile.interests?.length > 0 && (
              <View style={styles.interestRow}>
                {profile.interests.map((tag: string) => (
                  <View key={tag} style={styles.interestChip}>
                    <Text style={styles.interestText}>{tag}</Text>
                  </View>
                ))}
              </View>
            )}

            {profile.fun_question && profile.fun_question_answer && (
              <View style={styles.funQCard}>
                <Text style={styles.funQQuestion}>{profile.fun_question}</Text>
                <Text style={styles.funQAnswer}>{profile.fun_question_answer}</Text>
              </View>
            )}
          </View>
        )}

        {/* Privacy toggle */}
        <View style={styles.settingsCard}>
          <View style={styles.privacyRow}>
            <View style={styles.settingIcon}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.primary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingLabel}>Private account</Text>
              <Text style={styles.settingSubLabel}>Only approved followers see you</Text>
            </View>
            <Switch
              value={isPrivate}
              onValueChange={togglePrivacy}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor={colors.white}
            />
          </View>
        </View>

        {/* Settings list */}
        <View style={styles.settingsCard}>
          {SETTINGS.map((item, i) => (
            <TouchableOpacity
              key={item.label}
              onPress={item.onPress}
              style={[styles.settingRow, i < SETTINGS.length - 1 && styles.settingBorder]}
              activeOpacity={0.6}
            >
              <View style={[styles.settingIcon, item.danger && styles.settingIconDanger]}>
                <Ionicons
                  name={item.icon}
                  size={18}
                  color={item.danger ? colors.error : colors.primary}
                />
              </View>
              <Text style={[styles.settingLabel, item.danger && styles.settingLabelDanger]}>
                {item.label}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textDisabled} />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.footer}>Hivepop · support@hivepop.com.au</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: spacing[12] },

  // Hero
  hero: { marginBottom: 56 },
  heroGradient: {
    height: 170,
    overflow: 'hidden',
  },
  heroDecoCircle: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(255,255,255,0.05)',
    top: -100,
    right: -60,
  },
  editBtn: {
    position: 'absolute',
    top: spacing[4],
    right: spacing[4],
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrapper: {
    position: 'absolute',
    bottom: -52,
    alignSelf: 'center',
  },
  avatarRing: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },

  // Identity
  identity: {
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[5],
    marginBottom: spacing[1],
  },
  name: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  username: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textSecondary,
  },
  uniBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
    marginTop: spacing[1],
  },
  uniText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },

  // Stats
  statsCard: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing[4],
    marginBottom: spacing[1],
  },
  statItem: { flex: 1, alignItems: 'center', gap: 3 },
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
  statDivider: { width: 1, backgroundColor: colors.border, marginVertical: 4 },

  // Section title
  sectionTitle: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing[1],
  },

  // About card
  aboutCard: {
    backgroundColor: colors.white,
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[5],
    gap: spacing[3],
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[3],
  },
  aboutRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  aboutText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  mbtiBadge: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
  },
  mbtiBadgeText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.sm,
  },
  interestRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    paddingLeft: spacing[7],
  },
  interestChip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  interestText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textPrimary,
  },
  funQCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: spacing[4],
    gap: spacing[1],
  },
  funQQuestion: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.primary,
  },
  funQAnswer: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },

  // Settings card
  settingsCard: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[3],
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    minHeight: 56,
  },
  settingBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  settingIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingIconDanger: { backgroundColor: colors.errorLight },
  settingContent: { flex: 1 },
  settingLabel: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  settingSubLabel: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textSecondary,
    marginTop: 1,
  },
  settingLabelDanger: { color: colors.error },

  footer: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textDisabled,
    textAlign: 'center',
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[5],
  },
});
