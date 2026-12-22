import React, { useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  ScrollView, KeyboardAvoidingView, Platform, TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  INTERESTS, MBTI_TYPES, FUN_QUESTIONS,
  OCCUPATION_TYPES, STUDY_YEARS, GENDER_OPTIONS,
  type OccupationType,
} from '@/lib/profile-options';

const MAX_INTERESTS = 5;

export default function ProfileDetailsScreen() {
  const router = useRouter();

  // Occupation
  const [occupationType, setOccupationType] = useState<OccupationType | null>(null);
  const [degree, setDegree] = useState('');
  const [studyYear, setStudyYear] = useState('');
  const [jobTitle, setJobTitle] = useState('');

  // Social
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [selectedMbti, setSelectedMbti] = useState<string | null>(null);

  // Fun question
  const [selectedQuestion, setSelectedQuestion] = useState<number | null>(null);
  const [questionAnswer, setQuestionAnswer] = useState('');

  // Gender (private, for matching only)
  const [gender, setGender] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);

  function toggleInterest(interest: string) {
    setSelectedInterests((prev) => {
      if (prev.includes(interest)) return prev.filter((i) => i !== interest);
      if (prev.length >= MAX_INTERESTS) return prev;
      return [...prev, interest];
    });
  }

  async function save() {
    setLoading(true);
    const user = (await supabase.auth.getUser()).data.user!;

    // Build occupation string for display
    let occupationText: string | null = null;
    if (occupationType === 'student') {
      const parts = [degree.trim(), studyYear].filter(Boolean);
      occupationText = parts.length ? `Student — ${parts.join(', ')}` : 'Student';
    } else if (occupationType === 'working') {
      occupationText = jobTitle.trim() || 'Working';
    } else if (occupationType === 'other') {
      occupationText = jobTitle.trim() || null;
    }

    await Promise.all([
      supabase.from('profiles').update({
        occupation: occupationText,
        degree: occupationType === 'student' ? (degree.trim() || null) : null,
        study_year: occupationType === 'student' ? (studyYear || null) : null,
        interests: selectedInterests,
        mbti: selectedMbti,
        fun_question: selectedQuestion !== null ? FUN_QUESTIONS[selectedQuestion] : null,
        fun_question_answer: questionAnswer.trim() || null,
      }).eq('id', user.id),

      gender
        ? supabase.from('private_details').upsert({
            user_id: user.id,
            gender,
          })
        : Promise.resolve(),
    ]);

    setLoading(false);
    router.push('/(auth)/contacts');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => router.replace('/(auth)/profile-setup')} style={styles.back}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.step}>Step 2 of 5</Text>
          <Text style={styles.heading}>About you</Text>
          <Text style={styles.sub}>Help others get to know you before the Hive.</Text>

          {/* ── Occupation ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>What do you do?</Text>
            <View style={styles.chipRow}>
              {OCCUPATION_TYPES.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => setOccupationType(opt.value)}
                  style={[styles.chip, occupationType === opt.value && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, occupationType === opt.value && styles.chipTextSelected]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {occupationType === 'student' && (
              <View style={styles.subFields}>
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
                    <TouchableOpacity
                      key={yr}
                      onPress={() => setStudyYear(studyYear === yr ? '' : yr)}
                      style={[styles.chip, studyYear === yr && styles.chipSelected]}
                    >
                      <Text style={[styles.chipText, studyYear === yr && styles.chipTextSelected]}>
                        {yr}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {(occupationType === 'working' || occupationType === 'other') && (
              <View style={styles.subFields}>
                <Input
                  label={occupationType === 'working' ? 'Job title / industry' : 'What are you up to?'}
                  placeholder={occupationType === 'working' ? 'e.g. Designer at Google' : 'e.g. Travelling, freelancing…'}
                  autoCapitalize="words"
                  value={jobTitle}
                  onChangeText={setJobTitle}
                />
              </View>
            )}
          </View>

          {/* ── Interests ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              Interests{' '}
              <Text style={styles.optional}>(pick up to {MAX_INTERESTS})</Text>
            </Text>
            <View style={styles.chipGrid}>
              {INTERESTS.map((interest) => {
                const selected = selectedInterests.includes(interest);
                const disabled = !selected && selectedInterests.length >= MAX_INTERESTS;
                return (
                  <TouchableOpacity
                    key={interest}
                    onPress={() => toggleInterest(interest)}
                    disabled={disabled}
                    style={[styles.chip, selected && styles.chipSelected, disabled && styles.chipDisabled]}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {interest}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* ── MBTI ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              MBTI type <Text style={styles.optional}>(optional)</Text>
            </Text>
            <View style={styles.mbtiGrid}>
              {MBTI_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  onPress={() => setSelectedMbti(selectedMbti === type ? null : type)}
                  style={[styles.mbtiCell, selectedMbti === type && styles.mbtiCellSelected]}
                >
                  <Text style={[styles.mbtiText, selectedMbti === type && styles.mbtiTextSelected]}>
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* ── Fun question ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              Fun question <Text style={styles.optional}>(optional)</Text>
            </Text>
            {FUN_QUESTIONS.map((q, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => { setSelectedQuestion(selectedQuestion === i ? null : i); setQuestionAnswer(''); }}
                style={[styles.questionOption, selectedQuestion === i && styles.questionOptionSelected]}
              >
                <Text style={[styles.questionText, selectedQuestion === i && styles.questionTextSelected]}>
                  {q}
                </Text>
              </TouchableOpacity>
            ))}
            {selectedQuestion !== null && (
              <TextInput
                style={styles.answerInput}
                placeholder="Your answer…"
                placeholderTextColor={colors.textDisabled}
                value={questionAnswer}
                onChangeText={setQuestionAnswer}
                maxLength={120}
                multiline
              />
            )}
          </View>

          {/* ── Gender ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              Gender <Text style={styles.optional}>(optional)</Text>
            </Text>
            <Text style={styles.genderNote}>
              Private — never shown on your profile. Used only for team matching.
            </Text>
            <View style={styles.chipRow}>
              {GENDER_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => setGender(gender === opt.value ? null : opt.value)}
                  style={[styles.chip, gender === opt.value && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, gender === opt.value && styles.chipTextSelected]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <Button
            label="Continue"
            onPress={save}
            loading={loading}
            fullWidth
            size="lg"
            style={styles.cta}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1 },
  scroll: { padding: spacing[6], gap: spacing[5], paddingBottom: spacing[10] },
  back: { paddingBottom: spacing[2] },
  backText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.primary,
  },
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
  section: { gap: spacing[3] },
  sectionLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  optional: {
    fontFamily: typography.fontFamily.regular,
    color: colors.textDisabled,
  },
  subLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    marginTop: spacing[1],
  },
  subFields: { gap: spacing[3], marginTop: spacing[1] },
  genderNote: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textDisabled,
    marginTop: -spacing[1],
  },

  // Chips
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  chipSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  chipDisabled: { opacity: 0.4 },
  chipText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textPrimary,
  },
  chipTextSelected: {
    fontFamily: typography.fontFamily.semiBold,
    color: colors.primary,
  },

  // MBTI grid
  mbtiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  mbtiCell: {
    width: '22%',
    paddingVertical: spacing[2],
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  mbtiCellSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  mbtiText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textPrimary,
  },
  mbtiTextSelected: {
    fontFamily: typography.fontFamily.bold,
    color: colors.primary,
  },

  // Fun question
  questionOption: {
    padding: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  questionOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  questionText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textPrimary,
  },
  questionTextSelected: {
    fontFamily: typography.fontFamily.semiBold,
    color: colors.primary,
  },
  answerInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing[3],
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
  },

  cta: { marginTop: spacing[2] },
});
