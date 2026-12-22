import React, { useEffect, useState } from 'react';
import {
  View, Text, Switch, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';

interface Prefs {
  hive_announcements: boolean;
  team_revealed: boolean;
  game_started: boolean;
  challenge_ready: boolean;
  follow_requests: boolean;
  messages: boolean;
}

const DEFAULT_PREFS: Prefs = {
  hive_announcements: true,
  team_revealed: true,
  game_started: true,
  challenge_ready: true,
  follow_requests: true,
  messages: true,
};

const ROWS: { key: keyof Prefs; label: string; sub: string }[] = [
  { key: 'hive_announcements', label: 'Hive announcements', sub: 'When a new Hive is announced or tickets go on sale' },
  { key: 'team_revealed', label: 'Team revealed', sub: "When your team for a Hive is revealed" },
  { key: 'game_started', label: 'Game started', sub: 'When the Hive begins and your first challenge is ready' },
  { key: 'challenge_ready', label: 'New challenge', sub: 'When a new challenge is unlocked during a Hive' },
  { key: 'follow_requests', label: 'Follow requests', sub: 'When someone requests to follow you' },
  { key: 'messages', label: 'Team messages', sub: 'Messages from your Hive team' },
];

export default function NotificationsSettingsScreen() {
  const router = useRouter();
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    const user = (await supabase.auth.getUser()).data.user!;
    const { data } = await supabase
      .from('notification_prefs')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (data) {
      setPrefs({
        hive_announcements: data.hive_announcements ?? true,
        team_revealed: data.team_revealed ?? true,
        game_started: data.game_started ?? true,
        challenge_ready: data.challenge_ready ?? true,
        follow_requests: data.follow_requests ?? true,
        messages: data.messages ?? true,
      });
    }
    setLoaded(true);
  }

  async function toggle(key: keyof Prefs, value: boolean) {
    setPrefs((prev) => ({ ...prev, [key]: value }));
    const user = (await supabase.auth.getUser()).data.user!;
    await supabase.from('notification_prefs').upsert({
      user_id: user.id,
      [key]: value,
    });
  }

  if (!loaded) return null;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Notifications</Text>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {ROWS.map((row, i) => (
          <View
            key={row.key}
            style={[styles.row, i < ROWS.length - 1 && styles.rowBorder]}
          >
            <View style={styles.rowText}>
              <Text style={styles.rowLabel}>{row.label}</Text>
              <Text style={styles.rowSub}>{row.sub}</Text>
            </View>
            <Switch
              value={prefs[row.key]}
              onValueChange={(val) => toggle(row.key, val)}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor={colors.white}
            />
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  header: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { marginBottom: spacing[1] },
  backText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.primary,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.textPrimary,
  },
  list: { padding: spacing[5] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[4],
    gap: spacing[4],
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowText: { flex: 1, gap: spacing[1] },
  rowLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  rowSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
});
