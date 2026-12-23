import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing } from '@hivepop/shared';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function VerifyScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function verify() {
    setError('');
    setLoading(true);
    const { data, error: authError } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: 'email',
    });
    setLoading(false);

    if (authError) {
      setError('Incorrect code. Please try again.');
      return;
    }

    // Check if onboarding was completed (terms_accepted_at is set at the final step)
    const { data: profile } = await supabase
      .from('profiles')
      .select('terms_accepted_at')
      .eq('id', data.user!.id)
      .single();

    if (profile?.terms_accepted_at) {
      router.replace('/(tabs)/home');
    } else {
      router.replace('/(auth)/profile-setup');
    }
  }

  async function resend() {
    await supabase.auth.signInWithOtp({ email });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity onPress={() => router.replace('/(auth)/phone')} style={styles.back}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.content}>
          <Text style={styles.heading}>Enter your code</Text>
          <Text style={styles.sub}>We sent a 6-digit code to {email}</Text>

          <Input
            label="Verification code"
            placeholder="000000"
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            maxLength={6}
            value={code}
            onChangeText={setCode}
            error={error}
            containerStyle={styles.input}
          />

          <Button
            label="Verify"
            onPress={verify}
            loading={loading}
            disabled={code.length < 6}
            fullWidth
            size="lg"
          />

          <TouchableOpacity onPress={resend} style={styles.resendRow}>
            <Text style={styles.resendText}>Didn't get it? <Text style={styles.resendLink}>Resend code</Text></Text>
          </TouchableOpacity>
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
  },
  input: { marginBottom: spacing[2] },
  resendRow: { alignItems: 'center' },
  resendText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  resendLink: {
    color: colors.primary,
    fontFamily: typography.fontFamily.semiBold,
  },
});
