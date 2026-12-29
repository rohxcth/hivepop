import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, Image, StyleSheet, TouchableOpacity,
  Platform, Alert, Animated, Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius, shadows } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';

const logo = require('@/assets/logo.png');

function GoogleIcon() {
  return (
    <View style={gStyles.wrapper}>
      <Text style={[gStyles.letter, { color: '#4285F4' }]}>G</Text>
    </View>
  );
}

const gStyles = StyleSheet.create({
  wrapper: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  letter: { fontSize: 14, fontFamily: typography.fontFamily.bold },
});

export default function WelcomeScreen() {
  const router = useRouter();
  const [accepted, setAccepted] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Entrance animations
  const heroFade = useRef(new Animated.Value(0)).current;
  const heroScale = useRef(new Animated.Value(0.88)).current;
  const taglineFade = useRef(new Animated.Value(0)).current;
  const cardSlide = useRef(new Animated.Value(420)).current;

  useEffect(() => {
    Animated.sequence([
      // Logo + wordmark fade in
      Animated.parallel([
        Animated.timing(heroFade, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.spring(heroScale, { toValue: 1, tension: 60, friction: 10, useNativeDriver: true }),
      ]),
      // Tagline fades in
      Animated.timing(taglineFade, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();

    // Card slides up with slight delay
    Animated.sequence([
      Animated.delay(350),
      Animated.spring(cardSlide, { toValue: 0, tension: 55, friction: 13, useNativeDriver: true }),
    ]).start();
  }, []);

  async function signInWithGoogle() {
    setGoogleLoading(true);
    try {
      if (Platform.OS === 'web') {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: window.location.origin },
        });
        if (error) Alert.alert('Error', error.message);
      } else {
        const WebBrowser = require('expo-web-browser');
        WebBrowser.maybeCompleteAuthSession();
        const redirectTo = Linking.createURL('/');
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo, skipBrowserRedirect: true },
        });
        if (error) { Alert.alert('Error', error.message); return; }
        if (data?.url) {
          const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
          if (result.type === 'success') {
            await supabase.auth.exchangeCodeForSession(result.url);
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
              const { data: profile } = await supabase
                .from('profiles').select('terms_accepted_at').eq('id', user.id).single();
              if (profile?.terms_accepted_at) {
                router.replace('/(tabs)/home');
              } else {
                router.replace('/(auth)/profile-setup');
              }
            }
          }
        }
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      {/* Full-screen gradient background */}
      <LinearGradient
        colors={['#080F5B', '#1C2DB4', '#2E40C8']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
      />

      {/* Decorative circles for depth */}
      <View style={styles.circleTopRight} />
      <View style={styles.circleBottomLeft} />

      {/* Hero — logo + branding */}
      <Animated.View style={[styles.hero, { opacity: heroFade, transform: [{ scale: heroScale }] }]}>
        <View style={styles.logoGlow} />
        <Image source={logo} style={styles.logo} resizeMode="cover" />
        <Text style={styles.wordmark}>Hivepop</Text>
        <Animated.Text style={[styles.tagline, { opacity: taglineFade }]}>
          One evening. Your city. New people.
        </Animated.Text>
      </Animated.View>

      {/* Bottom action card */}
      <Animated.View style={[styles.card, { transform: [{ translateY: cardSlide }] }]}>
        {/* T&C row */}
        <TouchableOpacity
          style={styles.checkRow}
          onPress={() => setAccepted((v) => !v)}
          activeOpacity={0.7}
        >
          <Animated.View style={[styles.checkbox, accepted && styles.checkboxChecked]}>
            {accepted && <Text style={styles.checkmark}>✓</Text>}
          </Animated.View>
          <Text style={styles.checkLabel}>
            I agree to the{' '}
            <Text style={styles.link} onPress={(e) => { e.stopPropagation(); router.push('/terms'); }}>
              Terms
            </Text>
            {' '}and{' '}
            <Text style={styles.link} onPress={(e) => { e.stopPropagation(); router.push('/privacy'); }}>
              Privacy Policy
            </Text>
            . I confirm I am 18+.
          </Text>
        </TouchableOpacity>

        {/* Sign-in buttons */}
        <View style={styles.buttons}>
          {/* Google */}
          <Pressable
            onPress={signInWithGoogle}
            disabled={!accepted || googleLoading}
          >
            {({ pressed, hovered }: any) => (
              <View style={[
                styles.socialBtn,
                (!accepted || googleLoading) && styles.btnDisabled,
                (pressed || hovered) && accepted && styles.socialBtnHover,
              ]}>
                <GoogleIcon />
                <Text style={styles.socialBtnText}>
                  {googleLoading ? 'Opening Google…' : 'Continue with Google'}
                </Text>
              </View>
            )}
          </Pressable>

          {/* University */}
          <Button
            label="Continue with university email"
            onPress={() => router.push('/(auth)/uni-email')}
            fullWidth
            size="lg"
            disabled={!accepted}
            variant="secondary"
          />

          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.divider} />
          </View>

          {/* Email */}
          <Button
            label="Continue with email"
            onPress={() => router.push('/(auth)/phone')}
            fullWidth
            size="lg"
            disabled={!accepted}
          />
        </View>
      </Animated.View>
    </View>
  );
}

const CARD_RADIUS = 32;

const styles = StyleSheet.create({
  container: { flex: 1 },

  // Decorative depth circles
  circleTopRight: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(255,255,255,0.04)',
    top: -80,
    right: -80,
  },
  circleBottomLeft: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(247,148,29,0.08)',
    bottom: 200,
    left: -60,
  },

  // Hero
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
    paddingTop: spacing[12],
  },
  logoGlow: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(253,216,53,0.12)',
  },
  logo: {
    width: 88,
    height: 88,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  wordmark: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['4xl'],
    color: colors.white,
    letterSpacing: -0.5,
    marginTop: spacing[1],
  },
  tagline: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.lg,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    letterSpacing: 0.1,
  },

  // Card
  card: {
    backgroundColor: colors.white,
    borderTopLeftRadius: CARD_RADIUS,
    borderTopRightRadius: CARD_RADIUS,
    paddingHorizontal: spacing[6],
    paddingTop: spacing[6],
    paddingBottom: spacing[8],
    gap: spacing[4],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 12,
  },

  // T&C
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[3] },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    flexShrink: 0,
  },
  checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkmark: { color: colors.white, fontSize: 13, fontFamily: typography.fontFamily.bold },
  checkLabel: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  link: { color: colors.primary, fontFamily: typography.fontFamily.semiBold },

  // Buttons
  buttons: { gap: spacing[3] },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
    height: 54,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
    ...shadows.sm,
  },
  socialBtnHover: {
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
  },
  btnDisabled: { opacity: 0.4 },
  socialBtnText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  divider: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textDisabled,
  },
});
