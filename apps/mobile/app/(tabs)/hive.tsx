import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView, TouchableOpacity, RefreshControl
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import type { Hive, Ticket, Team, TeamMember } from '@hivepop/shared';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';

type HiveView = 'before_purchase' | 'has_ticket' | 'revealed' | 'live' | 'finished';

export default function HiveScreen() {
  const router = useRouter();
  const [hive, setHive] = useState<Hive | null>(null);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [team, setTeam] = useState<Team | null>(null);
  const [teammates, setTeammates] = useState<any[]>([]);
  const [spotsFilled, setSpotsFilled] = useState(0);
  const [mutualsGoing, setMutualsGoing] = useState(0);
  const [shuffleRequested, setShuffleRequested] = useState(false);
  const [activeTier, setActiveTier] = useState<{ name: string; price_aud_cents: number } | null>(null);
  const [shuffleCredits, setShuffleCredits] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    const user = (await supabase.auth.getUser()).data.user!;

    const hiveRes = await supabase.from('hives').select('*')
      .not('status', 'in', '(draft,cancelled,finished)')
      .order('starts_at', { ascending: true })
      .limit(1).maybeSingle();

    const [ticketRes, spotsRes, goingRes] = await Promise.all([
      supabase.from('tickets').select('*')
        .eq('user_id', user.id).in('status', ['paid']).maybeSingle(),
      hiveRes.data
        ? supabase.from('hive_spot_counts').select('paid_count').eq('hive_id', hiveRes.data.id).maybeSingle()
        : Promise.resolve({ data: null }),
      supabase.rpc('count_mutuals_going', { p_user_id: user.id }),
    ]);

    setHive(hiveRes.data);
    setTicket(ticketRes.data);
    setSpotsFilled(spotsRes.data?.paid_count ?? 0);
    setMutualsGoing(goingRes.data ?? 0);

    if (hiveRes.data) {
      const [tierRes, creditsRes] = await Promise.all([
        supabase.rpc('get_active_ticket_tier', { p_hive_id: hiveRes.data.id }),
        supabase.from('shuffle_credits').select('balance').eq('user_id', user.id).maybeSingle(),
      ]);
      setActiveTier(tierRes.data ?? null);
      setShuffleCredits(creditsRes.data?.balance ?? 0);
    }

    // If revealed or live, load team
    const hiveData = hiveRes.data as Hive | null;
    if (hiveData && ['revealed', 'live', 'paused', 'reviewing'].includes(hiveData.status) && ticketRes.data) {
      const teamRes = await supabase
        .from('team_members')
        .select('team_id')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (teamRes.data) {
        const [teamData, membersData, shuffleData] = await Promise.all([
          supabase.from('teams').select('*').eq('id', teamRes.data.team_id).single(),
          supabase.from('team_members')
            .select('user_id, profiles(id, name, username, photo_url)')
            .eq('team_id', teamRes.data.team_id)
            .eq('status', 'active'),
          supabase.from('shuffle_requests')
            .select('id').eq('user_id', user.id)
            .eq('hive_id', hiveData.id).maybeSingle(),
        ]);
        setTeam(teamData.data);
        setTeammates((membersData.data ?? []).map((m: any) => m.profiles).filter(Boolean));
        setShuffleRequested(!!shuffleData.data);
      }
    }

    setLoading(false);
    setRefreshing(false);
  }

  async function requestShuffle() {
    if (!hive || !team) return;
    if (shuffleCredits < 1) {
      const { Alert } = await import('react-native');
      Alert.alert('No shuffle credits', 'Invite friends to earn shuffle credits, or buy them in the app.');
      return;
    }
    const user = (await supabase.auth.getUser()).data.user!;
    await supabase.from('shuffle_requests').insert({
      user_id: user.id,
      team_id: team.id,
      hive_id: hive.id,
    });
    // Deduct 1 credit (service role handles the actual decrement via Edge Function in production)
    await supabase.from('shuffle_credits')
      .update({ balance: shuffleCredits - 1, updated_at: new Date().toISOString() })
      .eq('user_id', user.id);
    setShuffleCredits((c) => c - 1);
    setShuffleRequested(true);
  }

  if (loading) return null;
  if (!hive) return <EmptyState title="No upcoming Hive" subtitle="Check back soon." />;

  const prizePoolCents = Math.round(
    (hive.prize_percentage / 100) * spotsFilled * hive.price_aud_cents
  );
  const prizePool = `$${Math.floor(prizePoolCents / 100)}`;
  const fillPct = Math.min(100, (spotsFilled / hive.capacity) * 100);

  // Determine view
  let view: HiveView = 'before_purchase';
  if (ticket) {
    if (hive.status === 'revealed') {
      view = team ? 'revealed' : 'has_ticket';
    } else if (['live', 'paused', 'reviewing'].includes(hive.status)) {
      view = team ? 'live' : 'has_ticket';
    } else if (hive.status === 'finished') {
      view = 'finished';
    } else {
      view = 'has_ticket';
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        <Text style={styles.heading}>The Hive</Text>

        {/* Event header card — always shown */}
        <Card variant="elevated" style={styles.card}>
          <Text style={styles.eventTitle}>{hive.title}</Text>
          <Text style={styles.eventMeta}>
            {new Date(hive.starts_at).toLocaleDateString('en-AU', {
              weekday: 'long', day: 'numeric', month: 'long'
            })} · {new Date(hive.starts_at).toLocaleTimeString('en-AU', {
              hour: 'numeric', minute: '2-digit'
            })} – midnight
          </Text>
          <Text style={styles.eventMeta}>Starting area: {hive.start_area}</Text>
          <Text style={styles.eventMeta}>
            {activeTier
              ? `${activeTier.name} ticket: $${(activeTier.price_aud_cents / 100).toFixed(0)} AUD`
              : `Ticket: $${(hive.price_aud_cents / 100).toFixed(0)} AUD`}
          </Text>

          {/* Prize pool */}
          <View style={styles.prizeRow}>
            <Text style={styles.prizeLabel}>Live prize pool</Text>
            <Text style={styles.prizeAmount}>{prizePool}</Text>
          </View>
          <Text style={styles.prizeNote}>
            {hive.prize_percentage}% of ticket sales · Top 3 teams split 50/30/20
          </Text>

          {/* Spots bar */}
          {spotsFilled >= hive.ticket_bar_min_count && (
            <View style={styles.barContainer}>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${fillPct}%` as any }]} />
              </View>
              <Text style={styles.barLabel}>{spotsFilled} of {hive.capacity} spots filled</Text>
            </View>
          )}

          {mutualsGoing > 0 && (
            <Text style={styles.mutualsGoing}>{mutualsGoing} of your mutuals are going</Text>
          )}
        </Card>

        {/* State-specific content */}
        {view === 'before_purchase' && (
          <BeforePurchaseView
            hive={hive}
            activeTier={activeTier}
            mutualsGoing={mutualsGoing}
            onBuy={() => router.push({
              pathname: '/checkout',
              params: {
                hive_id: hive.id,
                hive_title: hive.title,
                price_cents: String(activeTier?.price_aud_cents ?? hive.price_aud_cents),
                tier_name: activeTier?.name ?? 'General',
              },
            })}
          />
        )}

        {view === 'has_ticket' && ticket && (
          <HasTicketView hive={hive} ticket={ticket} />
        )}

        {view === 'revealed' && team && (
          <RevealedView
            hive={hive}
            team={team}
            teammates={teammates}
            shuffleRequested={shuffleRequested}
            shuffleCredits={shuffleCredits}
            onShuffle={requestShuffle}
            onChat={() => router.push({ pathname: '/team-chat', params: { team_id: team.id } })}
          />
        )}

        {view === 'live' && team && (
          <LiveView
            hive={hive}
            team={team}
            shuffleCredits={shuffleCredits}
            onChallenge={() => router.push({ pathname: '/challenge', params: { team_id: team.id, hive_id: hive.id } })}
            onLeaderboard={() => router.push({ pathname: '/leaderboard', params: { hive_id: hive.id, team_id: team.id } })}
            onChat={() => router.push({ pathname: '/team-chat', params: { team_id: team.id } })}
          />
        )}

        {view === 'finished' && (
          <Card variant="outlined" style={styles.ticketCard}>
            <Text style={styles.ticketTitle}>Hive complete</Text>
            <Text style={styles.ticketSub}>Thanks for playing! Check the leaderboard and share your feedback.</Text>
            <Button
              label="View final leaderboard"
              onPress={() => router.push({ pathname: '/leaderboard', params: { hive_id: hive.id, team_id: team?.id ?? '' } })}
              fullWidth size="lg" style={{ marginTop: spacing[2] }}
            />
            <Button
              label="Leave feedback"
              onPress={() => router.push({ pathname: '/feedback', params: { hive_id: hive.id } })}
              variant="secondary" fullWidth size="lg"
            />
          </Card>
        )}

        {/* How it works — always shown before purchase */}
        {view === 'before_purchase' && (
          <Card variant="default" style={styles.rulesCard}>
            <Text style={styles.rulesTitle}>How it works</Text>
            {[
              "You're placed in a team of ~5 people from your mutual followers.",
              'Teams race through photo challenges around Sydney.',
              'Faster = more points. Top 3 teams win prizes.',
              'The game runs 6 pm to midnight.',
            ].map((rule, i) => (
              <View key={i} style={styles.ruleRow}>
                <Text style={styles.ruleBullet}>{i + 1}.</Text>
                <Text style={styles.ruleText}>{rule}</Text>
              </View>
            ))}
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function BeforePurchaseView({ hive, activeTier, mutualsGoing, onBuy }: {
  hive: Hive;
  activeTier: { name: string; price_aud_cents: number } | null;
  mutualsGoing: number;
  onBuy: () => void;
}) {
  const price = activeTier?.price_aud_cents ?? hive.price_aud_cents;
  const tierLabel = activeTier ? `${activeTier.name} · ` : '';

  return (
    <View style={styles.ctaBlock}>
      {activeTier && (
        <Card variant="outlined" style={styles.tierCard}>
          <Text style={styles.tierName}>{activeTier.name}</Text>
          <Text style={styles.tierPrice}>${(activeTier.price_aud_cents / 100).toFixed(0)} AUD</Text>
        </Card>
      )}
      {mutualsGoing === 0 && (
        <Card variant="outlined" style={styles.warningCard}>
          <Text style={styles.warningText}>
            None of your mutuals are going yet. If we can't match you with any, you won't be placed in a team and you'll get a full refund.
          </Text>
        </Card>
      )}
      {hive.status === 'on_sale' ? (
        <Button
          label={`Buy ticket · ${tierLabel}$${(price / 100).toFixed(0)}`}
          onPress={onBuy}
          fullWidth
          size="lg"
        />
      ) : (
        <Button label="Join waitlist" variant="secondary" onPress={() => {}} fullWidth size="lg" />
      )}
    </View>
  );
}

function HasTicketView({ hive, ticket }: { hive: Hive; ticket: Ticket }) {
  const revealAt = new Date(hive.reveal_at);
  const now = new Date();
  const diff = revealAt.getTime() - now.getTime();
  const hours = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);

  return (
    <Card variant="outlined" style={styles.ticketCard}>
      <Text style={styles.ticketTitle}>You're in ✓</Text>
      <Text style={styles.ticketSub}>
        Teams are revealed {revealAt.toLocaleDateString('en-AU', { weekday: 'long', hour: 'numeric', minute: '2-digit' })}.
      </Text>
      {diff > 0 && (
        <Text style={styles.countdown}>
          Reveal in {hours > 0 ? `${hours}h ` : ''}{mins}m
        </Text>
      )}
      {ticket.gender_preference !== 'none' && (
        <Text style={styles.prefText}>
          Preference: {ticket.gender_preference === 'at_least_one_same' ? 'At least one person my gender' : 'Only people my gender'}
        </Text>
      )}
    </Card>
  );
}

function RevealedView({ hive, team, teammates, shuffleRequested, shuffleCredits, onShuffle, onChat }: {
  hive: Hive;
  team: Team;
  teammates: any[];
  shuffleRequested: boolean;
  shuffleCredits: number;
  onShuffle: () => void;
  onChat: () => void;
}) {
  const shuffleOpen = new Date(hive.shuffle_open_at) <= new Date();
  const shuffleClose = new Date(hive.shuffle_close_at) > new Date();
  const canShuffle = shuffleOpen && shuffleClose && !shuffleRequested && shuffleCredits > 0;

  return (
    <View style={{ gap: spacing[3] }}>
      <Card variant="elevated" style={styles.teamCard}>
        <Text style={styles.teamLabel}>Your team</Text>
        <Text style={styles.teamName}>{team.name}</Text>

        <View style={styles.teammates}>
          {teammates.map((p) => (
            <View key={p.id} style={styles.teammate}>
              <Avatar uri={p.photo_url} name={p.name} size="md" />
              <Text style={styles.teammateName}>{p.name.split(' ')[0]}</Text>
            </View>
          ))}
        </View>

        <Button label="Open team chat" onPress={onChat} fullWidth size="lg" style={styles.chatBtn} />
      </Card>

      {shuffleOpen && shuffleClose && (
        <Card variant="outlined" style={styles.shuffleCard}>
          <Text style={styles.shuffleTitle}>Request a shuffle</Text>
          <Text style={styles.shuffleBody}>
            If you'd prefer a different team, request a shuffle. We'll only swap you if a valid match exists. Shuffles close at {new Date(hive.shuffle_close_at).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' })}.
          </Text>
          {shuffleRequested ? (
            <Text style={styles.shuffleRequested}>Shuffle requested ✓</Text>
          ) : (
            <Button
              label="Request shuffle"
              variant="secondary"
              onPress={onShuffle}
              fullWidth
              disabled={!canShuffle}
            />
          )}
        </Card>
      )}
    </View>
  );
}

function LiveView({ hive, team, shuffleCredits, onChallenge, onLeaderboard, onChat }: {
  hive: Hive; team: Team; shuffleCredits: number;
  onChallenge: () => void; onLeaderboard: () => void; onChat: () => void;
}) {
  const isActive = hive.status === 'live';
  return (
    <View style={{ gap: spacing[3] }}>
      <Card variant="elevated" style={[styles.card, { borderLeftWidth: 4, borderLeftColor: isActive ? colors.error : colors.accent }]}>
        <Text style={styles.teamLabel}>{isActive ? '🔴 LIVE NOW' : hive.status === 'paused' ? '⏸ PAUSED' : '🏁 REVIEWING'}</Text>
        <Text style={styles.teamName}>{team.name}</Text>
        <Text style={styles.eventMeta}>Shuffle credits: {shuffleCredits}</Text>
        <View style={{ gap: spacing[2], marginTop: spacing[2] }}>
          <Button label="Current challenge" onPress={onChallenge} fullWidth size="lg" />
          <View style={{ flexDirection: 'row', gap: spacing[2] }}>
            <Button label="Leaderboard" onPress={onLeaderboard} variant="secondary" size="md" style={{ flex: 1 }} />
            <Button label="Team chat" onPress={onChat} variant="secondary" size="md" style={{ flex: 1 }} />
          </View>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  scroll: { padding: spacing[5], gap: spacing[4] },
  heading: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.primary,
  },
  card: { gap: spacing[3] },
  eventTitle: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xl, color: colors.textPrimary },
  eventMeta: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textSecondary },
  prizeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  prizeLabel: { fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.sm, color: colors.textSecondary },
  prizeAmount: { fontFamily: typography.fontFamily.bold, fontSize: typography.size['2xl'], color: colors.pop },
  prizeNote: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.xs, color: colors.textSecondary },
  barContainer: { gap: spacing[1] },
  barTrack: { height: 8, borderRadius: radius.full, backgroundColor: colors.border, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: radius.full, backgroundColor: colors.accent },
  barLabel: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.xs, color: colors.textSecondary },
  mutualsGoing: { fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.sm, color: colors.primary },

  ctaBlock: { gap: spacing[3] },
  tierCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.popLight },
  tierName: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.base, color: colors.textPrimary },
  tierPrice: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xl, color: colors.primary },
  warningCard: { backgroundColor: colors.warningLight },
  warningText: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textPrimary },

  ticketCard: { gap: spacing[2] },
  ticketTitle: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xl, color: colors.success },
  ticketSub: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.base, color: colors.textSecondary },
  countdown: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xl, color: colors.accent },
  prefText: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textSecondary },

  teamCard: { gap: spacing[3] },
  teamLabel: { fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.xs, color: colors.accent, textTransform: 'uppercase', letterSpacing: 1 },
  teamName: { fontFamily: typography.fontFamily.bold, fontSize: typography.size['2xl'], color: colors.primary },
  teammates: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  teammate: { alignItems: 'center', gap: spacing[1] },
  teammateName: { fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.xs, color: colors.textSecondary },
  chatBtn: { marginTop: spacing[2] },

  shuffleCard: { gap: spacing[3] },
  shuffleTitle: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.base, color: colors.textPrimary },
  shuffleBody: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textSecondary, lineHeight: 20 },
  shuffleRequested: { fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.base, color: colors.success },

  rulesCard: { gap: spacing[3] },
  rulesTitle: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.base, color: colors.textPrimary },
  ruleRow: { flexDirection: 'row', gap: spacing[2] },
  ruleBullet: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.sm, color: colors.primary, width: 20 },
  ruleText: { flex: 1, fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textSecondary },
});
