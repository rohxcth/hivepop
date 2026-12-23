import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Platform, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';
import { OnboardingProgress } from '@/components/ui/OnboardingProgress';

async function completeOnboarding() {
  const user = (await supabase.auth.getUser()).data.user!;
  await supabase.from('profiles').update({ terms_accepted_at: new Date().toISOString() }).eq('id', user.id);
}

export default function NotificationsPermissionScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(28)).current;
  const bellAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 100, friction: 14, useNativeDriver: true }),
    ]).start();

    // Bell wobble after delay
    setTimeout(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(bellAnim, { toValue: 1, duration: 120, useNativeDriver: true }),
          Animated.timing(bellAnim, { toValue: -1, duration: 120, useNativeDriver: true }),
          Animated.timing(bellAnim, { toValue: 0.5, duration: 100, useNativeDriver: true }),
          Animated.timing(bellAnim, { toValue: -0.5, duration: 100, useNativeDriver: true }),
          Animated.timing(bellAnim, { toValue: 0, duration: 100, useNativeDriver: true }),
          Animated.delay(3000),
        ]),
        { iterations: 4 }
      ).start();
    }, 600);
  }, []);

  async function allow() {
    setLoading(true);

    if (Platform.OS !== 'web') {
      try {
        const Notifications = require('expo-notifications');
        const { status } = await Notifications.requestPermissionsAsync();
        if (status === 'granted') {
          const token = await Notifications.getExpoPushTokenAsync({
            projectId: 'cd80fb7e-d914-46d2-85e3-9232fe7f0ad9',
          });
          const user = (await supabase.auth.getUser()).data.user!;
          await supabase.from('push_tokens').upsert({
            user_id: user.id,
            token: token.data,
            platform: 'expo',
          });
        }
      } catch (_) {
        // Non-critical
      }
    }

    await completeOnboarding();
    setLoading(false);
    router.replace('/(tabs)/home');
  }

  async function skip() {
    await completeOnboarding();
    router.replace('/(tabs)/home');
  }

  const bellRotate = bellAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-15deg', '0deg', '15deg'],
  });

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.progressContainer}>
        <OnboardingProgress step={8} />
      </View>

      <View style={styles.container}>
        <Animated.View style={[styles.inner, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Text style={styles.stepLabel}>Step 8 of 8</Text>

          <Animated.View style={[styles.iconWrapper, { transform: [{ rotate: bellRotate }] }]}>
            <Text style={styles.icon}>🔔</Text>
          </Animated.View>

          <View style={styles.text}>
            <Text style={styles.heading}>Stay in the loop</Text>
            <Text style={styles.sub}>
              We'll notify you when your team is revealed, the game starts, and when it's time for your next challenge. No spam, ever.
            </Text>
          </View>

          <View style={styles.actions}>
            <Button label="Allow notifications" onPress={allow} loading={loading} fullWidth size="lg" />
            <Button
              label="Maybe later"
              onPress={skip}
              variant="ghost"
              fullWidth
              size="lg"
            />
          </View>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  progressContainer: { paddingHorizontal: spacing[6], paddingTop: spacing[3] },
  container: { flex: 1, paddingHorizontal: spacing[6] },
  inner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[6],
  },
  stepLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
    alignSelf: 'flex-start',
  },
  iconWrapper: {
    width: 100,
    height: 100,
    borderRadius: 28,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: 52 },
  text: { gap: spacing[3], alignItems: 'center' },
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
    lineHeight: typography.size.base * 1.6,
  },
  actions: { width: '100%', gap: spacing[3] },
});
