import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  Share, Alert, TextInput, ScrollView, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

function generateCode(userId: string) {
  // Deterministic 8-char code from user ID
  return userId.replace(/-/g, '').slice(0, 8).toUpperCase();
}

export default function InviteScreen() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [credits, setCredits] = useState(0);
  const [redeemCode, setRedeemCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  async function load() {
    const user = (await supabase.auth.getUser()).data.user!;
    const myCode = generateCode(user.id);
    setCode(myCode);

    // Ensure invite row exists
    await supabase.from('invites').upsert({
      inviter_id: user.id,
      code: myCode,
    }, { onConflict: 'code', ignoreDuplicates: true });

    // Load shuffle credits
    const { data } = await supabase
      .from('shuffle_credits')
      .select('balance')
      .eq('user_id', user.id)
      .maybeSingle();

    setCredits(data?.balance ?? 0);
    setLoading(false);
  }

  async function share() {
    await Share.share({
      message: `Join me on Hivepop — one evening, your city, new people. Use my invite code ${code} when you sign up: https://hivepop.com.au/invite/${code}`,
      title: 'Join me on Hivepop',
    });
  }

  async function redeem() {
    if (!redeemCode.trim()) return;
    setRedeeming(true);

    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch(
      `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/redeem-invite`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session!.access_token}`,
        },
        body: JSON.stringify({ code: redeemCode.trim().toUpperCase() }),
      }
    );

    setRedeeming(false);

    if (res.ok) {
      Alert.alert('Code redeemed', "Your friend got a shuffle credit — thanks for joining!");
      setRedeemCode('');
    } else {
      const text = await res.text();
      Alert.alert('Could not redeem', text);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.nav}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Invite friends</Text>
        <Text style={styles.sub}>
          When a friend signs up using your code, you earn 1 Shuffle Credit for your next Hive.
        </Text>

        {/* Credits balance */}
        <Card variant="elevated" style={styles.creditsCard}>
          <Text style={styles.creditsLabel}>Your Shuffle Credits</Text>
          <Text style={styles.creditsNum}>{credits}</Text>
          <Text style={styles.creditsSub}>Each credit lets you request a team shuffle during a Hive.</Text>
        </Card>

        {/* Your code */}
        <Card variant="outlined" style={styles.codeCard}>
          <Text style={styles.codeLabel}>Your invite code</Text>
          <Text style={styles.code}>{code}</Text>
          <Button label="Share my code" onPress={share} fullWidth size="lg" />
        </Card>

        {/* Redeem a code */}
        <Card variant="outlined" style={styles.redeemCard}>
          <Text style={styles.redeemLabel}>Were you invited by someone?</Text>
          <Text style={styles.redeemSub}>Enter their code to give them a shuffle credit.</Text>
          <TextInput
            style={styles.redeemInput}
            placeholder="Enter invite code"
            placeholderTextColor={colors.textDisabled}
            value={redeemCode}
            onChangeText={(t) => setRedeemCode(t.toUpperCase())}
            autoCapitalize="characters"
            maxLength={8}
          />
          <Button
            label={redeeming ? 'Redeeming…' : 'Redeem code'}
            onPress={redeem}
            variant="secondary"
            fullWidth
            size="lg"
            disabled={redeeming || redeemCode.length < 6}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  loader: { flex: 1 },
  nav: {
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
  scroll: { padding: spacing[5], gap: spacing[4], paddingBottom: spacing[12] },
  heading: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.textPrimary,
  },
  sub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  creditsCard: { alignItems: 'center', gap: spacing[2] },
  creditsLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  creditsNum: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 64,
    color: colors.primary,
    lineHeight: 72,
  },
  creditsSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  codeCard: { gap: spacing[3], alignItems: 'center' },
  codeLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  code: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['3xl'],
    color: colors.primary,
    letterSpacing: 4,
  },
  redeemCard: { gap: spacing[3] },
  redeemLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  redeemSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  redeemInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing[3],
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xl,
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: 3,
  },
});
