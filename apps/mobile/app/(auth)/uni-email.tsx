import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing } from '@hivepop/shared';
import { getUniversityFromEmail, isUniversityEmail } from '@/lib/universities';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function UniEmailScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const detectedUni = isUniversityEmail(email) ? getUniversityFromEmail(email) : null;

  async function sendCode() {
    setError('');
    if (!isUniversityEmail(email)) {
      setError('Enter a valid university email address.');
      return;
    }

    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        data: { signup_method: 'university', university: detectedUni },
      },
    });
    setLoading(false);

    if (authError) {
      setError(authError.message);
    } else {
      router.push({ pathname: '/(auth)/verify', params: { email } });
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity onPress={() => router.replace('/(auth)/welcome')} style={styles.back}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.content}>
          <Text style={styles.heading}>University email</Text>
          <Text style={styles.sub}>
            Sign up with your institutional email. We'll verify you're a current student.
          </Text>

          <Input
            label="University email"
            placeholder="you@student.unsw.edu.au"
            keyboardType="email-address"
            textContentType="emailAddress"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            error={error}
            containerStyle={styles.input}
          />

          {detectedUni && (
            <View style={styles.uniBadge}>
              <Text style={styles.uniBadgeText}>✓ {detectedUni}</Text>
            </View>
          )}

          <Button
            label="Send code"
            onPress={sendCode}
            loading={loading}
            disabled={!isUniversityEmail(email)}
            fullWidth
            size="lg"
          />

          <Text style={styles.note}>
            Supported: Macquarie, UNSW, UTS, USyd, WSU, UOW, UoN, ACU, Notre Dame.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  container: { flex: 1, paddingHorizontal: spacing[6] },
  back: { paddingTop: spacing[4], paddingBottom: spacing[2] },
  backText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.primary,
  },
  content: { flex: 1, justifyContent: 'center', gap: spacing[5] },
  heading: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['3xl'],
    color: colors.textPrimary,
  },
  sub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  input: { marginBottom: spacing[1] },
  uniBadge: {
    backgroundColor: colors.primaryLight,
    borderRadius: 8,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    alignSelf: 'flex-start',
  },
  uniBadgeText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.primary,
  },
  note: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textDisabled,
    textAlign: 'center',
    lineHeight: 18,
  },
});
