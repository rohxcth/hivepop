import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, SafeAreaView, TouchableOpacity
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing } from '@hivepop/shared';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { OnboardingProgress } from '@/components/ui/OnboardingProgress';

interface Suggestion {
  id: string;
  name: string;
  username: string;
  photo_url: string | null;
  shared_mutuals: number;
  following: boolean;
}

export default function SuggestionsScreen() {
  const router = useRouter();
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSuggestions();
  }, []);

  async function loadSuggestions() {
    const user = (await supabase.auth.getUser()).data.user!;

    // Server-side function returns ranked suggestions
    const { data } = await supabase.rpc('get_follow_suggestions', {
      p_user_id: user.id,
      p_limit: 20,
    });

    setSuggestions((data ?? []).map((s: any) => ({ ...s, following: false })));
    setLoading(false);
  }

  async function follow(targetId: string) {
    const user = (await supabase.auth.getUser()).data.user!;
    const { data: target } = await supabase
      .from('profiles').select('is_private').eq('id', targetId).single();
    const isPrivate = target?.is_private ?? false;
    await supabase.from('follows').insert({
      follower_id: user.id,
      followed_id: targetId,
      status: isPrivate ? 'pending' : 'approved',
    });
    setSuggestions((prev) =>
      prev.map((s) => (s.id === targetId ? { ...s, following: true } : s))
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.progressContainer}>
        <OnboardingProgress step={7} />
      </View>
      <View style={styles.container}>
        <Text style={styles.step}>Step 7 of 8</Text>
        <Text style={styles.heading}>People you might know</Text>
        <Text style={styles.sub}>Follow people to build your network — you need at least one mutual to join a Hive.</Text>

        <FlatList
          data={suggestions}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Avatar uri={item.photo_url} name={item.name} size="md" />
              <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.username}>@{item.username}</Text>
              </View>
              <TouchableOpacity
                onPress={() => !item.following && follow(item.id)}
                style={[styles.followBtn, item.following && styles.followBtnDone]}
              >
                <Text style={[styles.followBtnText, item.following && styles.followBtnTextDone]}>
                  {item.following ? 'Requested' : 'Follow'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={
            !loading ? (
              <Text style={styles.empty}>No suggestions yet — invite friends using your link.</Text>
            ) : null
          }
        />

        <Button
          label="Continue"
          onPress={() => router.push('/(auth)/notifications-permission')}
          fullWidth
          size="lg"
          style={styles.cta}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  progressContainer: { paddingHorizontal: spacing[6], paddingTop: spacing[3] },
  container: { flex: 1, paddingHorizontal: spacing[6], paddingTop: spacing[4], gap: spacing[4] },
  step: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  heading: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.textPrimary,
  },
  sub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  list: { gap: spacing[4], paddingVertical: spacing[2] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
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
  followBtn: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: spacing[6],
    backgroundColor: colors.primary,
  },
  followBtnDone: {
    backgroundColor: colors.primaryLight,
  },
  followBtnText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.white,
  },
  followBtnTextDone: { color: colors.primary },
  empty: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing[8],
  },
  cta: { marginBottom: spacing[6] },
});
