import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';

export default function NotificationsPermissionScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function allow() {
    setLoading(true);

    const { status } = await Notifications.requestPermissionsAsync();
    if (status === 'granted') {
      const token = await Notifications.getExpoPushTokenAsync();
      const user = (await supabase.auth.getUser()).data.user!;
      await supabase.from('push_tokens').upsert({
        user_id: user.id,
        token: token.data,
        platform: 'expo',
      });
    }

    setLoading(false);
    router.replace('/(tabs)/home');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.step}>Step 5 of 5</Text>

        <View style={styles.icon}>
          <Text style={styles.iconText}>🔔</Text>
        </View>

        <Text style={styles.heading}>Stay in the loop</Text>
        <Text style={styles.sub}>
          We'll notify you when your team is revealed, the game starts, and when it's time to do your next challenge. We won't spam you.
        </Text>

        <View style={styles.actions}>
          <Button label="Allow notifications" onPress={allow} loading={loading} fullWidth size="lg" />
          <Button
            label="Maybe later"
            onPress={() => router.replace('/(tabs)/home')}
            variant="ghost"
            fullWidth
            size="lg"
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  container: {
    flex: 1,
    paddingHorizontal: spacing[6],
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[5],
  },
  step: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
    alignSelf: 'flex-start',
  },
  icon: {
    width: 96,
    height: 96,
    borderRadius: 24,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { fontSize: 48 },
  heading: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['3xl'],
    color: colors.textPrimary,
    textAlign: 'center',
  },
  sub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: typography.size.base * 1.5,
  },
  actions: { width: '100%', gap: spacing[3] },
});
