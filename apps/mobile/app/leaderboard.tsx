import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, FlatList, StyleSheet, SafeAreaView, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';

interface LeaderboardRow {
  team_id: string;
  team_name: string;
  total_points: number;
  rank: number;
}

export default function LeaderboardScreen() {
  const router = useRouter();
  const { hive_id, team_id } = useLocalSearchParams<{ hive_id: string; team_id: string }>();
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    load();

    // Subscribe to team_challenges changes (realtime score updates)
    channelRef.current = supabase
      .channel('leaderboard-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'team_challenges',
      }, () => { load(); })
      .subscribe();

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [hive_id]);

  async function load() {
    const { data } = await supabase
      .from('leaderboard')
      .select('team_id, team_name, total_points, rank')
      .eq('hive_id', hive_id)
      .order('rank', { ascending: true });

    setRows(data ?? []);
    setLoading(false);
  }

  function medalFor(rank: number) {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return null;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.nav}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}>Leaderboard</Text>
        <View style={styles.liveDot}>
          <View style={styles.dot} />
          <Text style={styles.liveText}>Live</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.team_id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={styles.subtitle}>Updates in real time as teams complete challenges</Text>
          }
          renderItem={({ item }) => {
            const isMyTeam = item.team_id === team_id;
            const medal = medalFor(item.rank);
            return (
              <View style={[styles.row, isMyTeam && styles.myTeamRow]}>
                <Text style={[styles.rank, isMyTeam && styles.myTeamRank]}>
                  {medal ?? `#${item.rank}`}
                </Text>
                <View style={styles.teamInfo}>
                  <Text style={[styles.teamName, isMyTeam && styles.myTeamName]}>
                    {item.team_name}{isMyTeam ? ' (you)' : ''}
                  </Text>
                </View>
                <Text style={[styles.points, isMyTeam && styles.myTeamPoints]}>
                  {item.total_points} pts
                </Text>
              </View>
            );
          }}
          ListEmptyComponent={
            <Text style={styles.empty}>No scores yet — get moving!</Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  loader: { marginTop: 80 },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  back: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.base, color: colors.primary, width: 60 },
  navTitle: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.lg, color: colors.textPrimary },
  liveDot: { flexDirection: 'row', alignItems: 'center', gap: spacing[1], width: 60, justifyContent: 'flex-end' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.error },
  liveText: { fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.sm, color: colors.error },
  list: { padding: spacing[5], gap: spacing[2] },
  subtitle: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textDisabled,
    marginBottom: spacing[3],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    gap: spacing[3],
  },
  myTeamRow: { backgroundColor: colors.primaryLight, borderWidth: 1, borderColor: colors.primary },
  rank: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.lg,
    color: colors.textSecondary,
    width: 44,
  },
  myTeamRank: { color: colors.primary },
  teamInfo: { flex: 1 },
  teamName: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  myTeamName: { color: colors.primary },
  points: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.lg,
    color: colors.textSecondary,
  },
  myTeamPoints: { color: colors.pop },
  empty: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing[8],
  },
});
