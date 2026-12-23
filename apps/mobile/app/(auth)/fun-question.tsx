import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  KeyboardAvoidingView, Platform, TextInput, Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';
import { AnimatedChip } from '@/components/ui/AnimatedChip';
import { OnboardingProgress } from '@/components/ui/OnboardingProgress';
import { FUN_QUESTIONS, GENDER_OPTIONS } from '@/lib/profile-options';

export default function FunQuestionScreen() {
  const router = useRouter();
  const [selectedQ, setSelectedQ] = useState<number | null>(null);
  const [answer, setAnswer] = useState('');
  const [gender, setGender] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(28)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 100, friction: 14, useNativeDriver: true }),
    ]).start();
  }, []);

  async function save() {
    setLoading(true);
    const user = (await supabase.auth.getUser()).data.user!;

    await Promise.all([
      supabase.from('profiles').update({
        fun_question: selectedQ !== null ? FUN_QUESTIONS[selectedQ] : null,
        fun_question_answer: answer.trim() || null,
      }).eq('id', user.id),

      gender
        ? supabase.from('private_details').upsert({ user_id: user.id, gender })
        : Promise.resolve(),
    ]);

    setLoading(false);
    router.push('/(auth)/contacts');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.progressContainer}>
        <OnboardingProgress step={5} />
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View>
              <Text style={styles.stepLabel}>Step 5 of 8</Text>
              <Text style={styles.heading}>A little personality</Text>
              <Text style={styles.sub}>Optional — but great for icebreakers on Hive night.</Text>
            </View>

            {/* Fun question picker */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Pick a question</Text>
              <View style={styles.questions}>
                {FUN_QUESTIONS.map((q, i) => {
                  const isSelected = selectedQ === i;
                  return (
                    <Animated.View key={i}>
                      <QuestionCard
                        question={q}
                        selected={isSelected}
                        onPress={() => {
                          setSelectedQ(isSelected ? null : i);
                          setAnswer('');
                        }}
                      />
                      {isSelected && (
                        <TextInput
                          style={styles.answerInput}
                          placeholder="Your answer…"
                          placeholderTextColor={colors.textDisabled}
                          value={answer}
                          onChangeText={setAnswer}
                          maxLength={120}
                          multiline
                        />
                      )}
                    </Animated.View>
                  );
                })}
              </View>
            </View>

            {/* Gender (private) */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Gender</Text>
              <Text style={styles.genderNote}>
                Private — never shown on your profile. Used only for team matching.
              </Text>
              <View style={styles.chipRow}>
                {GENDER_OPTIONS.map((opt) => (
                  <AnimatedChip
                    key={opt.value}
                    label={opt.label}
                    selected={gender === opt.value}
                    onPress={() => setGender(gender === opt.value ? null : opt.value)}
                    size="sm"
                  />
                ))}
              </View>
            </View>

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
                onPress={() => router.push('/(auth)/contacts')}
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

function QuestionCard({
  question, selected, onPress,
}: { question: string; selected: boolean; onPress: () => void }) {
  const fill = useRef(new Animated.Value(selected ? 1 : 0)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(fill, {
      toValue: selected ? 1 : 0,
      useNativeDriver: false,
      tension: 200,
      friction: 14,
    }).start();
  }, [selected]);

  function handlePress() {
    Animated.sequence([
      Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, tension: 400 }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 200 }),
    ]).start();
    onPress();
  }

  const bg = fill.interpolate({ inputRange: [0, 1], outputRange: [colors.white, colors.primaryLight] });
  const border = fill.interpolate({ inputRange: [0, 1], outputRange: [colors.border, colors.primary] });

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Animated.View
        style={[qStyles.card, { backgroundColor: bg, borderColor: border }]}
      >
        <Text
          style={[qStyles.text, selected && qStyles.textSelected]}
          onPress={handlePress}
        >
          {question}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const qStyles = StyleSheet.create({
  card: {
    padding: spacing[4],
    borderRadius: radius.lg ?? 12,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  text: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
    lineHeight: typography.size.base * 1.5,
  },
  textSelected: {
    fontFamily: typography.fontFamily.semiBold,
    color: colors.primary,
  },
});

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
  section: { gap: spacing[3] },
  sectionLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  genderNote: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textDisabled,
    marginTop: -spacing[1],
  },
  questions: { gap: spacing[2] },
  answerInput: {
    marginTop: spacing[2],
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.md ?? 8,
    padding: spacing[3],
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
    backgroundColor: colors.primaryLight,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  actions: { gap: spacing[3] },
});
