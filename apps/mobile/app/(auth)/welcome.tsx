import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, SafeAreaView, TouchableOpacity, Platform, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';

const logo = require('@/assets/logo.png');

// Google "G" logo colours
const G_COLORS = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];

function GoogleIcon() {
  return (
    <View style={gStyles.circle}>
      <Text style={gStyles.letter}>G</Text>
    </View>
  );
}

const gStyles = StyleSheet.create({
  circle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontSize: 14,
    fontFamily: 'System',
    fontWeight: '700',
    color: '#4285F4',
  },
});

export default function WelcomeScreen() {
  const router = useRouter();
  const [accepted, setAccepted] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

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
        // eslint-disable-next-line @typescript-eslint/no-var-requires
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
          }
        }
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.hero}>
          <Image source={logo} style={styles.logo} resizeMode="cover" />
          <Text style={styles.wordmark}>Hivepop</Text>
          <Text style={styles.tagline}>One evening. Your city. New people.</Text>
        </View>

        <View style={styles.actions}>
          {/* T&C checkbox */}
          <TouchableOpacity
            style={styles.checkRow}
            onPress={() => setAccepted((v) => !v)}
            activeOpacity={0.7}
          >
            <View style={[styles.checkbox, accepted && styles.checkboxChecked]}>
              {accepted && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.checkLabel}>
              I agree to the{' '}
              <Text
                style={styles.link}
                onPress={(e) => { e.stopPropagation(); router.push('/terms'); }}
              >
                Terms of Service
              </Text>
              {' '}and{' '}
              <Text
                style={styles.link}
                onPress={(e) => { e.stopPropagation(); router.push('/privacy'); }}
              >
                Privacy Policy
              </Text>
              . I confirm I am 18+ or a university student.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={signInWithGoogle}
            disabled={!accepted || googleLoading}
            activeOpacity={0.8}
            style={[styles.socialBtn, (!accepted || googleLoading) && styles.socialBtnDisabled]}
          >
            <GoogleIcon />
            <Text style={styles.socialBtnText}>
              {googleLoading ? 'Opening Google…' : 'Continue with Google'}
            </Text>
          </TouchableOpacity>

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

          <Button
            label="Continue with email"
            onPress={() => router.push('/(auth)/phone')}
            fullWidth
            size="lg"
            disabled={!accepted}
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
    justifyContent: 'space-between',
    paddingBottom: spacing[8],
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
  },
  logo: {
    width: 96,
    height: 96,
    borderRadius: 24,
    marginBottom: spacing[2],
  },
  wordmark: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['4xl'],
    color: colors.primary,
    letterSpacing: -0.5,
  },
  tagline: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.lg,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  actions: { gap: spacing[3] },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
    height: 52,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  socialBtnDisabled: { opacity: 0.45 },
  socialBtnText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.lg,
    color: colors.textPrimary,
  },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  divider: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textDisabled,
  },

  // Checkbox row
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
  },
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
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkmark: {
    color: colors.white,
    fontSize: 13,
    fontFamily: typography.fontFamily.bold,
  },
  checkLabel: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  link: {
    color: colors.primary,
    fontFamily: typography.fontFamily.semiBold,
  },
});
