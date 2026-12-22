import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { runAgeAssurance } from '@/lib/age-assurance';
import { isAtLeast18, colors, typography, spacing } from '@hivepop/shared';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function DOBScreen() {
  const router = useRouter();
  const [dob, setDob] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function proceed() {
    setError('');

    // Basic format check
    const dateRegex = /^\d{2}\/\d{2}\/\d{4}$/;
    if (!dateRegex.test(dob)) {
      setError('Enter your date of birth as DD/MM/YYYY.');
      return;
    }

    const [dd, mm, yyyy] = dob.split('/');
    const isoDate = `${yyyy}-${mm}-${dd}`;
    const date = new Date(isoDate);

    if (isNaN(date.getTime())) {
      setError('Invalid date. Please check your entry.');
      return;
    }

    if (!isAtLeast18(isoDate)) {
      setError('You must be 18 or older to use Hivepop.');
      return;
    }

    setLoading(true);
    const user = (await supabase.auth.getUser()).data.user!;
    const signupMethod = user.user_metadata?.signup_method;

    // University email users auto-pass age assurance
    let ageCheckMethod: string;
    if (signupMethod === 'university') {
      ageCheckMethod = 'university_email';
    } else {
      const result = await runAgeAssurance(isoDate);
      if (!result.passed) {
        setLoading(false);
        setError(result.reason);
        return;
      }
      ageCheckMethod = result.method;
    }

    const { error: dbError } = await supabase.from('private_details').upsert({
      user_id: user.id,
      date_of_birth: isoDate,
      age_check_passed: true,
      age_check_method: ageCheckMethod,
      age_check_date: new Date().toISOString(),
    });

    setLoading(false);

    if (dbError) {
      setError('Something went wrong. Please try again.');
      return;
    }

    router.push('/(auth)/profile-setup');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <TouchableOpacity onPress={() => router.replace('/(auth)/phone')} style={styles.back}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.content}>
          <View style={styles.stepRow}>
            <Text style={styles.step}>Almost there</Text>
          </View>
          <Text style={styles.heading}>Date of birth</Text>
          <Text style={styles.sub}>Hivepop is 18+ only. We verify your age securely.</Text>

          <Input
            label="Date of birth"
            placeholder="DD/MM/YYYY"
            keyboardType="number-pad"
            textContentType="birthdate"
            maxLength={10}
            value={dob}
            onChangeText={(t) => {
              // Auto-insert slashes
              const digits = t.replace(/\D/g, '');
              let formatted = digits;
              if (digits.length > 2) formatted = digits.slice(0, 2) + '/' + digits.slice(2);
              if (digits.length > 4) formatted = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4);
              setDob(formatted);
            }}
            error={error}
            containerStyle={styles.input}
          />

          <Button
            label="Continue"
            onPress={proceed}
            loading={loading}
            disabled={dob.length < 10}
            fullWidth
            size="lg"
          />

          <Text style={styles.note}>
            We store only the result of your age check, not your date of birth or any ID.
          </Text>
        </View>
      </View>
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
  content: { flex: 1, justifyContent: 'center', gap: spacing[4] },
  stepRow: { marginBottom: spacing[1] },
  step: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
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
  note: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textDisabled,
    textAlign: 'center',
    lineHeight: 18,
  },
});
