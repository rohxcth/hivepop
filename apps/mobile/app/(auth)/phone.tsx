import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing } from '@hivepop/shared';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function PhoneScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function sendCode() {
    setError('');
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }

    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithOtp({
      email,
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
          <Text style={styles.heading}>What's your email?</Text>
          <Text style={styles.sub}>We'll send you a one-time code. No spam, ever.</Text>

          <Input
            label="Email address"
            placeholder="you@example.com"
            keyboardType="email-address"
            textContentType="emailAddress"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            error={error}
            containerStyle={styles.input}
          />

          <Button
            label="Send code"
            onPress={sendCode}
            loading={loading}
            disabled={email.length < 5}
            fullWidth
            size="lg"
          />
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
});
