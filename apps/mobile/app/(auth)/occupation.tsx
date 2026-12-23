import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView,
  ScrollView, KeyboardAvoidingView, Platform, Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing } from '@hivepop/shared';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { AnimatedChip } from '@/components/ui/AnimatedChip';
import { OnboardingProgress } from '@/components/ui/OnboardingProgress';
import { OCCUPATION_TYPES, STUDY_YEARS, type OccupationType } from '@/lib/profile-options';

export default function OccupationScreen() {
  const router = useRouter();
  const [occupationType, setOccupationType] = useState<OccupationType | null>(null);
  const [degree, setDegree] = useState('');
  const [studyYear, setStudyYear] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [loading, setLoading] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(28)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 100, friction: 14, useNativeDriver: true }),
    ]).start();
  }, []);

  async function save() {
    setLoading(true);
    const user = (await supabase.auth.getUser()).data.user!;

    let occupationText: string | null = null;
    if (occupationType === 'student') {
      const parts = [degree.trim(), studyYear].filter(Boolean);
      occupationText = parts.length ? `Student — ${parts.join(', ')}` : 'Student';
    } else if (occupationType === 'working') {
      occupationText = jobTitle.trim() || 'Working';
    } else if (occupationType === 'other') {
      occupationText = jobTitle.trim() || null;
    }

    await supabase.from('profiles').update({
      occupation: occupationText,
      degree: occupationType === 'student' ? (degree.trim() || null) : null,
      study_year: occupationType === 'student' ? (studyYear || null) : null,
    }).eq('id', user.id);

    setLoading(false);
    router.push('/(auth)/interests');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.progressContainer}>
        <OnboardingProgress step={2} />
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View>
              <Text style={styles.stepLabel}>Step 2 of 8</Text>
              <Text style={styles.heading}>What do you do?</Text>
              <Text style={styles.sub}>Helps your team know a little about you.</Text>
            </View>

            <View style={styles.chipRow}>
              {OCCUPATION_TYPES.map((opt) => (
                <AnimatedChip
                  key={opt.value}
                  label={opt.label}
                  selected={occupationType === opt.value}
                  onPress={() => setOccupationType(opt.value)}
                  size="lg"
                />
              ))}
            </View>

            {occupationType === 'student' && (
              <Animated.View style={styles.subSection}>
                <Input
                  label="Degree"
                  placeholder="e.g. Computer Science, Law, Medicine"
                  autoCapitalize="words"
                  value={degree}
                  onChangeText={setDegree}
                />
                <Text style={styles.subLabel}>Year of study</Text>
                <View style={styles.chipRow}>
                  {STUDY_YEARS.map((yr) => (
                    <AnimatedChip
                      key={yr}
                      label={yr}
                      selected={studyYear === yr}
                      onPress={() => setStudyYear(studyYear === yr ? '' : yr)}
                      size="sm"
                    />
                  ))}
                </View>
              </Animated.View>
            )}

            {(occupationType === 'working' || occupationType === 'other') && (
              <Animated.View style={styles.subSection}>
                <Input
                  label={occupationType === 'working' ? 'Job title / industry' : 'What are you up to?'}
                  placeholder={occupationType === 'working' ? 'e.g. Designer at Google' : 'e.g. Travelling, freelancing…'}
                  autoCapitalize="words"
                  value={jobTitle}
                  onChangeText={setJobTitle}
                />
              </Animated.View>
            )}

            <View style={styles.actions}>
              <Button
                label="Continue"
                onPress={save}
                loading={loading}
                disabled={!occupationType}
                fullWidth
                size="lg"
              />
              <Button
                label="Skip for now"
                onPress={() => router.push('/(auth)/interests')}
                variant="ghost"
                fullWidth
                size="lg"
              />
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  progressContainer: { paddingHorizontal: spacing[6], paddingTop: spacing[3] },
  flex: { flex: 1 },
  scroll: { padding: spacing[6], paddingBottom: spacing[10] },
  content: { gap: spacing[6] },
  stepLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing[1],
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
    marginTop: spacing[1],
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  subSection: { gap: spacing[4] },
  subLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  actions: { gap: spacing[3] },
});
