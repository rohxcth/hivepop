import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView, RefreshControl, TouchableOpacity
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius, shadows } from '@hivepop/shared';
import type { Hive } from '@hivepop/shared';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';

export default function HomeScreen() {
  const router = useRouter();
  const [nextHive, setNextHive] = useState<Hive | null>(null);
  const [mutualCount, setMutualCount] = useState(0);
  const [mutualsGoing, setMutualsGoing] = useState(0);
  const [spotsFilled, setSpotsFilled] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    const user = (await supabase.auth.getUser()).data.user!;

    const [hiveRes, mutualRes, goingRes, spotsRes] = await Promise.all([
      supabase.from('hives').select('*')
        .in('status', ['announced', 'on_sale'])
        .order('starts_at', { ascending: true })
        .limit(1)
        .maybeSingle(),
      supabase.from('mutuals').select('user_a', { count: 'exact', head: true })
        .or(`user_a.eq.${user.id},user_b.eq.${user.id}`),
      supabase.rpc('count_mutuals_going', { p_user_id: user.id }),
      supabase.from('hive_spot_counts').select('paid_count').maybeSingle(),
    ]);

    setNextHive(hiveRes.data);
    setMutualCount(mutualRes.count ?? 0);
    setMutualsGoing(goingRes.data ?? 0);
    setSpotsFilled(spotsRes.data?.paid_count ?? 0);
    setLoading(false);
    setRefreshing(false);
  }

  function formatCountdown(startsAt: string) {
    const diff = new Date(startsAt).getTime() - Date.now();
    if (diff <= 0) return 'Starting now!';
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    if (days > 0) return `${days}d ${hours}h`;
    const mins = Math.floor((diff % 3600000) / 60000);
    return `${hours}h ${mins}m`;
  }

  if (loading) return null;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        <Text style={styles.wordmark}>Hivepop</Text>

        {/* Next Hive card */}
        {nextHive ? (
          <Card variant="elevated" style={styles.hiveCard}>
            <View style={styles.hiveMeta}>
              <View style={styles.hiveBadge}>
                <Text style={styles.hiveBadgeText}>Next Hive</Text>
              </View>
              <Text style={styles.countdown}>{formatCountdown(nextHive.starts_at)}</Text>
            </View>

            <Text style={styles.hiveTitle}>{nextHive.title}</Text>
            <Text style={styles.hiveDate}>
              {new Date(nextHive.starts_at).toLocaleDateString('en-AU', {
                weekday: 'long', day: 'numeric', month: 'long'
              })} · {nextHive.start_area}
            </Text>

            {/* Spots bar */}
            {spotsFilled >= nextHive.ticket_bar_min_count ? (
              <View style={styles.barContainer}>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${Math.min(100, (spotsFilled / nextHive.capacity) * 100)}%` as any },
                    ]}
                  />
                </View>
                <Text style={styles.barLabel}>{spotsFilled} of {nextHive.capacity} spots filled</Text>
              </View>
            ) : (
              <Text style={styles.mutualsSub}>
                {mutualsGoing > 0
                  ? `${mutualsGoing} of your mutuals are going`
                  : 'Be the first of your mutuals to go!'}
              </Text>
            )}

            <Button
              label={nextHive.status === 'on_sale' ? `Get tickets · $${(nextHive.price_aud_cents / 100).toFixed(0)}` : 'Join waitlist'}
              onPress={() => router.push('/(tabs)/hive')}
              fullWidth
              size="lg"
              style={styles.hiveBtn}
            />
          </Card>
        ) : (
          <EmptyState
            title="No Hive yet"
            subtitle="Join the waitlist and we'll tell you when the next one is announced."
          />
        )}

        {/* Network score */}
        <Card variant="outlined" style={styles.networkCard}>
          <Text style={styles.networkTitle}>Your network</Text>
          <Text style={styles.networkStat}>{mutualCount} mutuals</Text>
          {mutualsGoing > 0 ? (
            <Text style={styles.networkSub}>{mutualsGoing} are going to the next Hive</Text>
          ) : (
            <Text style={styles.networkSub}>
              Invite friends so you have mutuals to get matched with.
            </Text>
          )}
          <TouchableOpacity onPress={() => router.push('/(tabs)/friends')}>
            <Text style={styles.networkCta}>Find more people →</Text>
          </TouchableOpacity>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  scroll: { padding: spacing[5], gap: spacing[5] },
  wordmark: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.primary,
  },

  // Hive card
  hiveCard: { gap: spacing[3] },
  hiveMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hiveBadge: {
    backgroundColor: colors.accentLight,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
  },
  hiveBadgeText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xs,
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  countdown: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xl,
    color: colors.accent,
  },
  hiveTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xl,
    color: colors.textPrimary,
  },
  hiveDate: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  barContainer: { gap: spacing[1] },
  barTrack: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  barFill: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
  barLabel: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textSecondary,
  },
  mutualsSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  hiveBtn: { marginTop: spacing[2] },

  // Network card
  networkCard: { gap: spacing[2] },
  networkTitle: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  networkStat: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['3xl'],
    color: colors.primary,
  },
  networkSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  networkCta: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.primary,
    marginTop: spacing[2],
  },
});
