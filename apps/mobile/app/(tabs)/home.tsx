import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView,
  RefreshControl, TouchableOpacity, Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius, shadows } from '@hivepop/shared';
import type { Hive } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';

export default function HomeScreen() {
  const router = useRouter();
  const [hive, setHive] = useState<Hive | null>(null);
  const [hasTicket, setHasTicket] = useState(false);
  const [mutualCount, setMutualCount] = useState(0);
  const [mutualsGoing, setMutualsGoing] = useState(0);
  const [spotsFilled, setSpotsFilled] = useState(0);
  const [firstName, setFirstName] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Entrance animations
  const headerFade = useRef(new Animated.Value(0)).current;
  const card1Translate = useRef(new Animated.Value(24)).current;
  const card1Fade = useRef(new Animated.Value(0)).current;
  const card2Translate = useRef(new Animated.Value(24)).current;
  const card2Fade = useRef(new Animated.Value(0)).current;
  const card3Translate = useRef(new Animated.Value(24)).current;
  const card3Fade = useRef(new Animated.Value(0)).current;

  useEffect(() => { load(); }, []);

  async function load() {
    const user = (await supabase.auth.getUser()).data.user!;

    const hiveRes = await supabase.from('hives').select('*')
      .in('status', ['announced', 'on_sale'])
      .order('starts_at', { ascending: true })
      .limit(1).maybeSingle();

    const [ticketRes, profileRes, mutualRes, goingRes, spotsRes] = await Promise.all([
      supabase.from('tickets').select('id')
        .eq('user_id', user.id).eq('status', 'paid').maybeSingle(),
      supabase.from('profiles').select('name').eq('id', user.id).single(),
      supabase.from('mutuals').select('user_a', { count: 'exact', head: true })
        .or(`user_a.eq.${user.id},user_b.eq.${user.id}`),
      supabase.rpc('count_mutuals_going', { p_user_id: user.id }),
      hiveRes.data
        ? supabase.from('hive_spot_counts').select('paid_count').eq('hive_id', hiveRes.data.id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    setHive(hiveRes.data);
    setHasTicket(!!ticketRes.data);
    setFirstName(profileRes.data?.name?.split(' ')[0] ?? '');
    setMutualCount(mutualRes.count ?? 0);
    setMutualsGoing(goingRes.data ?? 0);
    setSpotsFilled(spotsRes.data?.paid_count ?? 0);
    setLoading(false);
    setRefreshing(false);

    // Stagger entrance
    Animated.stagger(80, [
      Animated.parallel([
        Animated.timing(headerFade, { toValue: 1, duration: 350, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(card1Fade, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.spring(card1Translate, { toValue: 0, tension: 90, friction: 14, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(card2Fade, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.spring(card2Translate, { toValue: 0, tension: 90, friction: 14, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(card3Fade, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.spring(card3Translate, { toValue: 0, tension: 90, friction: 14, useNativeDriver: true }),
      ]),
    ]).start();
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

  function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  if (loading) return null;

  const prizePoolCents = hive
    ? Math.round((hive.prize_percentage / 100) * Math.max(spotsFilled, 1) * hive.price_aud_cents)
    : 0;
  const prizePool = `$${Math.floor(prizePoolCents / 100)}`;
  const fillPct = hive ? Math.min(100, (spotsFilled / hive.capacity) * 100) : 0;
  const overlapPct = mutualCount > 0 ? Math.round((mutualsGoing / mutualCount) * 100) : 0;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); load(); }}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <Animated.View style={[styles.header, { opacity: headerFade }]}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}{firstName ? `, ${firstName}` : ''}</Text>
            <Text style={styles.wordmark}>Hivepop</Text>
          </View>
          <TouchableOpacity
            style={styles.inviteBtn}
            onPress={() => router.push('/invite')}
            activeOpacity={0.75}
          >
            <Ionicons name="gift-outline" size={20} color={colors.primary} />
          </TouchableOpacity>
        </Animated.View>

        {/* Next Hive card */}
        <Animated.View style={{ opacity: card1Fade, transform: [{ translateY: card1Translate }] }}>
          {hive ? (
            <View style={styles.hiveCard}>
              <LinearGradient
                colors={['#060E52', '#1C2DB4', '#2E40C8']}
                style={styles.hiveGradient}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
              >
                {/* Decorative circle */}
                <View style={styles.hiveDecoCircle} />

                <View style={styles.hiveTop}>
                  <View style={[styles.hiveBadge, hasTicket && styles.hiveBadgeGreen]}>
                    {hasTicket
                      ? <Ionicons name="checkmark-circle" size={13} color="#4ade80" style={{ marginRight: 4 }} />
                      : null
                    }
                    <Text style={[styles.hiveBadgeText, hasTicket && styles.hiveBadgeTextGreen]}>
                      {hasTicket ? "You're in" : 'Next Hive'}
                    </Text>
                  </View>
                  <Text style={styles.countdown}>{formatCountdown(hive.starts_at)}</Text>
                </View>

                <Text style={styles.hiveTitle}>{hive.title}</Text>
                <Text style={styles.hiveDate}>
                  {new Date(hive.starts_at).toLocaleDateString('en-AU', {
                    weekday: 'long', day: 'numeric', month: 'long',
                  })} · {hive.start_area}
                </Text>

                <View style={styles.prizeDivider} />
                <View style={styles.prizeRow}>
                  <View>
                    <Text style={styles.prizeLabel}>Live prize pool</Text>
                    <Text style={styles.prizeNote}>
                      {hive.prize_percentage}% of sales · Top 3 teams split 50/30/20
                    </Text>
                  </View>
                  <Text style={styles.prizeAmount}>{prizePool}</Text>
                </View>
              </LinearGradient>

              <View style={styles.hiveBody}>
                {spotsFilled >= hive.ticket_bar_min_count ? (
                  <View style={styles.barContainer}>
                    <View style={styles.barRow}>
                      <Text style={styles.barLabel}>{spotsFilled} of {hive.capacity} spots filled</Text>
                      <Text style={styles.barPct}>{Math.round(fillPct)}%</Text>
                    </View>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: `${fillPct}%` as any }]} />
                    </View>
                  </View>
                ) : (
                  <Text style={styles.mutualsSub}>
                    {mutualsGoing > 0
                      ? `${mutualsGoing} of your mutuals are going`
                      : 'Be the first of your mutuals to go!'}
                  </Text>
                )}

                {hasTicket ? (
                  <TouchableOpacity
                    style={styles.ticketedBtn}
                    onPress={() => router.push('/(tabs)/hive')}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="ticket-outline" size={18} color={colors.success} />
                    <Text style={styles.ticketedBtnText}>View your ticket</Text>
                    <Ionicons name="arrow-forward" size={16} color={colors.success} />
                  </TouchableOpacity>
                ) : (
                  <Button
                    label={
                      hive.status === 'on_sale'
                        ? `Get tickets · $${(hive.price_aud_cents / 100).toFixed(0)}`
                        : 'Join waitlist'
                    }
                    onPress={() => router.push('/(tabs)/hive')}
                    fullWidth
                    size="lg"
                  />
                )}
              </View>
            </View>
          ) : (
            <View style={[styles.hiveCard, styles.noHiveCard]}>
              <Text style={styles.noHiveEmoji}>🐝</Text>
              <Text style={styles.noHiveTitle}>No Hive yet</Text>
              <Text style={styles.noHiveSub}>
                Check back soon — the next one will be announced here.
              </Text>
            </View>
          )}
        </Animated.View>

        {/* Network card */}
        <Animated.View style={{ opacity: card2Fade, transform: [{ translateY: card2Translate }] }}>
          <View style={styles.networkCard}>
            <View style={styles.networkHeader}>
              <View>
                <Text style={styles.networkTitle}>Your network</Text>
                <Text style={styles.networkSub}>People who can match you into a team</Text>
              </View>
              <TouchableOpacity
                style={styles.networkBtn}
                onPress={() => router.push('/(tabs)/friends')}
                activeOpacity={0.75}
              >
                <Text style={styles.networkBtnText}>Grow it</Text>
                <Ionicons name="arrow-forward" size={14} color={colors.white} />
              </TouchableOpacity>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statNum}>{mutualCount}</Text>
                <Text style={styles.statLabel}>Mutuals</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={[styles.statNum, mutualsGoing > 0 && { color: colors.success }]}>
                  {mutualsGoing}
                </Text>
                <Text style={styles.statLabel}>Going</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={[styles.statNum, overlapPct > 0 && { color: colors.accent }]}>
                  {overlapPct > 0 ? `${overlapPct}%` : '–'}
                </Text>
                <Text style={styles.statLabel}>Overlap</Text>
              </View>
            </View>

            {mutualCount === 0 && (
              <View style={styles.networkHintRow}>
                <Ionicons name="information-circle-outline" size={15} color={colors.textDisabled} />
                <Text style={styles.networkHint}>
                  You need at least 1 mutual to be placed in a team.
                </Text>
              </View>
            )}
          </View>
        </Animated.View>

        {/* How it works */}
        <Animated.View style={{ opacity: card3Fade, transform: [{ translateY: card3Translate }] }}>
          <View style={styles.howCard}>
            <Text style={styles.howTitle}>How it works</Text>
            {[
              { emoji: '🎟️', text: 'Buy a ticket to the next Hive.' },
              { emoji: '🤝', text: 'Get matched into a team with mutual followers.' },
              { emoji: '📸', text: 'Race through photo challenges around the city.' },
              { emoji: '🏆', text: 'Top 3 teams split the prize pool.' },
            ].map((step, i) => (
              <View key={i} style={styles.howRow}>
                <Text style={styles.howEmoji}>{step.emoji}</Text>
                <Text style={styles.howText}>{step.text}</Text>
              </View>
            ))}
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[4],
    paddingBottom: spacing[12],
    gap: spacing[4],
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: spacing[1],
  },
  greeting: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  wordmark: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['3xl'],
    color: colors.primary,
    letterSpacing: -0.5,
  },
  inviteBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Hive card — shadow on outer, radius split per section so shadow isn't clipped
  hiveCard: {
    borderRadius: radius.xl,
    ...shadows.lg,
  },
  hiveGradient: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing[5],
    gap: spacing[2],
    overflow: 'hidden',
  },
  hiveDecoCircle: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.04)',
    top: -80,
    right: -60,
  },
  hiveTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[1],
  },
  hiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: spacing[3],
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  hiveBadgeGreen: {
    backgroundColor: 'rgba(74,222,128,0.15)',
    borderColor: 'rgba(74,222,128,0.3)',
  },
  hiveBadgeText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.xs,
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 0.3,
  },
  hiveBadgeTextGreen: { color: '#4ade80' },
  countdown: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: 'rgba(255,255,255,0.6)',
  },
  hiveTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xl,
    color: colors.white,
    letterSpacing: -0.3,
  },
  hiveDate: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: 'rgba(255,255,255,0.6)',
  },
  prizeDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginTop: spacing[3],
    marginBottom: spacing[3],
  },
  prizeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  prizeLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 2,
  },
  prizeNote: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: 'rgba(255,255,255,0.4)',
  },
  prizeAmount: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['3xl'],
    color: colors.pop,
    letterSpacing: -0.5,
  },

  hiveBody: {
    backgroundColor: colors.white,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    padding: spacing[5],
    gap: spacing[4],
  },
  barContainer: { gap: spacing[2] },
  barRow: { flexDirection: 'row', justifyContent: 'space-between' },
  barLabel: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textSecondary,
  },
  barPct: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.xs,
    color: colors.accent,
  },
  barTrack: {
    height: 7,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  barFill: {
    height: 7,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
  mutualsSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  ticketedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    backgroundColor: colors.successLight,
    paddingVertical: spacing[3],
    borderRadius: radius.md,
  },
  ticketedBtnText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.success,
    flex: 1,
    textAlign: 'center',
  },

  noHiveCard: {
    backgroundColor: colors.surface,
    padding: spacing[8],
    alignItems: 'center',
    gap: spacing[2],
  },
  noHiveEmoji: { fontSize: 44, marginBottom: spacing[1] },
  noHiveTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xl,
    color: colors.textPrimary,
  },
  noHiveSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Network card
  networkCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[5],
    gap: spacing[4],
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  networkHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  networkTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  networkSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  networkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
  },
  networkBtnText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.white,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: spacing[4],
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
  networkHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  networkHint: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textDisabled,
    lineHeight: 18,
  },

  // How it works
  howCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing[5],
    gap: spacing[3],
  },
  howTitle: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.textPrimary,
    marginBottom: spacing[1],
  },
  howRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  howEmoji: { fontSize: 20, width: 28, textAlign: 'center' },
  howText: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
