import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView, Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';
import { AnimatedChip } from '@/components/ui/AnimatedChip';
import { OnboardingProgress } from '@/components/ui/OnboardingProgress';
import { MBTI_TYPES } from '@/lib/profile-options';

// Personality groups with colours
const GROUPS = [
  {
    label: 'Analysts',
    emoji: '🔭',
    types: ['INTJ', 'INTP', 'ENTJ', 'ENTP'] as const,
    color: '#6366F1',
    bg: '#EEF2FF',
  },
  {
    label: 'Diplomats',
    emoji: '🌱',
    types: ['INFJ', 'INFP', 'ENFJ', 'ENFP'] as const,
    color: '#16A34A',
    bg: '#F0FDF4',
  },
  {
    label: 'Sentinels',
    emoji: '🛡️',
    types: ['ISTJ', 'ISFJ', 'ESTJ', 'ESFJ'] as const,
    color: '#0369A1',
    bg: '#F0F9FF',
  },
  {
    label: 'Explorers',
    emoji: '⚡',
    types: ['ISTP', 'ISFP', 'ESTP', 'ESFP'] as const,
    color: '#B45309',
    bg: '#FFFBEB',
  },
];

export default function MbtiScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(28)).current;
  const groupAnims = useRef(GROUPS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 100, friction: 14, useNativeDriver: true }),
    ]).start();

    setTimeout(() => {
      Animated.stagger(
        80,
        groupAnims.map((a) =>
          Animated.spring(a, { toValue: 1, useNativeDriver: true, tension: 160, friction: 14 })
        )
      ).start();
    }, 200);
  }, []);

  async function save() {
    setLoading(true);
    const user = (await supabase.auth.getUser()).data.user!;
    await supabase.from('profiles').update({ mbti: selected }).eq('id', user.id);
    setLoading(false);
    router.push('/(auth)/fun-question');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.progressContainer}>
        <OnboardingProgress step={4} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <Text style={styles.stepLabel}>Step 4 of 8</Text>
          <Text style={styles.heading}>What's your type?</Text>
          <Text style={styles.sub}>Optional — but it helps us build great teams.</Text>
        </Animated.View>

        <View style={styles.groups}>
          {GROUPS.map((group, gi) => (
            <Animated.View
              key={group.label}
              style={[
                styles.groupCard,
                { backgroundColor: group.bg },
                {
                  opacity: groupAnims[gi],
                  transform: [
                    {
                      translateY: groupAnims[gi].interpolate({
                        inputRange: [0, 1],
                        outputRange: [20, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Text style={[styles.groupTitle, { color: group.color }]}>
                {group.emoji}  {group.label}
              </Text>
              <View style={styles.typeRow}>
                {group.types.map((type) => (
                  <AnimatedChip
                    key={type}
                    label={type}
                    selected={selected === type}
                    onPress={() => setSelected(selected === type ? null : type)}
                    selectedColor={group.color}
                    selectedBg={group.bg}
                    size="md"
                  />
                ))}
              </View>
            </Animated.View>
          ))}
        </View>

        {selected && (
          <Animated.View style={styles.selectionBadge}>
            <Text style={styles.selectionText}>Selected: <Text style={styles.selectionValue}>{selected}</Text></Text>
          </Animated.View>
        )}

        <View style={styles.actions}>
          <Button
            label="Continue"
            onPress={save}
            loading={loading}
            fullWidth
            size="lg"
          />
          <Button
            label="Skip for now"
            onPress={() => router.push('/(auth)/fun-question')}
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
  groups: { gap: spacing[3] },
  groupCard: {
    padding: spacing[4],
    borderRadius: radius.xl ?? 16,
    gap: spacing[3],
  },
  groupTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.base,
    letterSpacing: 0.3,
  },
  typeRow: {
    flexDirection: 'row',
    gap: spacing[2],
    flexWrap: 'wrap',
  },
  selectionBadge: {
    alignSelf: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: 99,
  },
  selectionText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  selectionValue: {
    fontFamily: typography.fontFamily.bold,
    color: colors.primary,
  },
  actions: { gap: spacing[3] },
});
