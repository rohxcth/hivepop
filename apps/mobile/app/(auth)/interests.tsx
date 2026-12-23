import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView, Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';
import { AnimatedChip } from '@/components/ui/AnimatedChip';
import { OnboardingProgress } from '@/components/ui/OnboardingProgress';
import { INTERESTS } from '@/lib/profile-options';

const MAX = 5;

export default function InterestsScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  // Screen entrance
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(28)).current;

  // Stagger chip reveal
  const chipAnims = useRef(INTERESTS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 100, friction: 14, useNativeDriver: true }),
    ]).start();

    // Stagger chips in after a short delay
    setTimeout(() => {
      Animated.stagger(
        28,
        chipAnims.map((a) =>
          Animated.spring(a, { toValue: 1, useNativeDriver: true, tension: 200, friction: 15 })
        )
      ).start();
    }, 180);
  }, []);

  function toggle(interest: string) {
    setSelected((prev) => {
      if (prev.includes(interest)) return prev.filter((i) => i !== interest);
      if (prev.length >= MAX) return prev;
      return [...prev, interest];
    });
  }

  async function save() {
    setLoading(true);
    const user = (await supabase.auth.getUser()).data.user!;
    await supabase.from('profiles').update({ interests: selected }).eq('id', user.id);
    setLoading(false);
    router.push('/(auth)/mbti');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.progressContainer}>
        <OnboardingProgress step={3} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <Text style={styles.stepLabel}>Step 3 of 8</Text>
          <Text style={styles.heading}>What are you into?</Text>
          <Text style={styles.sub}>
            Pick up to {MAX}. Your team will have similar interests.
          </Text>

          <View style={styles.counter}>
            <Text style={styles.counterText}>
              {selected.length}/{MAX} selected
            </Text>
          </View>
        </Animated.View>

        <View style={styles.grid}>
          {INTERESTS.map((interest, i) => {
            const isSelected = selected.includes(interest);
            const isDisabled = !isSelected && selected.length >= MAX;
            return (
              <Animated.View
                key={interest}
                style={{
                  opacity: chipAnims[i],
                  transform: [
                    {
                      scale: chipAnims[i].interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.6, 1],
                      }),
                    },
                  ],
                }}
              >
                <AnimatedChip
                  label={interest}
                  selected={isSelected}
                  onPress={() => toggle(interest)}
                  disabled={isDisabled}
                />
              </Animated.View>
            );
          })}
        </View>

        <View style={styles.actions}>
          <Button
            label="Continue"
            onPress={save}
            loading={loading}
            disabled={selected.length === 0}
            fullWidth
            size="lg"
          />
          <Button
            label="Skip for now"
            onPress={() => router.push('/(auth)/mbti')}
            variant="ghost"
            fullWidth
            size="lg"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  progressContainer: { paddingHorizontal: spacing[6], paddingTop: spacing[3] },
  scroll: { padding: spacing[6], gap: spacing[5], paddingBottom: spacing[10] },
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
  counter: {
    marginTop: spacing[2],
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: 99,
  },
  counterText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.sm,
    color: colors.primary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  actions: { gap: spacing[3], marginTop: spacing[2] },
});
