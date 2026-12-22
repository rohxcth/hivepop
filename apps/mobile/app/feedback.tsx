import React, { useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, TextInput, Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

const RETURN_OPTIONS = [
  { key: 'yes', label: 'Definitely' },
  { key: 'maybe', label: 'Maybe' },
  { key: 'no', label: 'No' },
];

function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <View style={starStyles.row}>
      {[1, 2, 3, 4, 5].map((star) => (
        <TouchableOpacity key={star} onPress={() => onChange(star)}>
          <Text style={[starStyles.star, star <= value && starStyles.starFilled]}>★</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const starStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing[1] },
  star: { fontSize: 36, color: colors.border },
  starFilled: { color: colors.pop },
});

export default function FeedbackScreen() {
  const router = useRouter();
  const { hive_id } = useLocalSearchParams<{ hive_id: string }>();

  const [overall, setOverall] = useState(0);
  const [challenges, setChallenges] = useState(0);
  const [team, setTeam] = useState(0);
  const [wouldReturn, setWouldReturn] = useState<string | null>(null);
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (!overall) {
      Alert.alert('Rate your experience', 'Please give an overall star rating before submitting.');
      return;
    }

    setSubmitting(true);
    const user = (await supabase.auth.getUser()).data.user!;

    const { error } = await supabase.from('feedback').upsert({
      user_id: user.id,
      hive_id,
      overall_rating: overall,
      challenges_rating: challenges || null,
      team_rating: team || null,
      would_return: wouldReturn,
      comments: comments.trim() || null,
    }, { onConflict: 'user_id,hive_id' });

    setSubmitting(false);

    if (error) {
      Alert.alert('Error', 'Could not submit feedback. Please try again.');
      return;
    }

    Alert.alert('Thanks!', 'Your feedback helps us make Hivepop better.', [
      { text: 'Done', onPress: () => router.replace('/(tabs)/home') },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>How was your Hive?</Text>
        <Text style={styles.sub}>Takes 1 minute — your feedback shapes the next one.</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Card variant="outlined" style={styles.ratingCard}>
          <Text style={styles.questionLabel}>Overall experience *</Text>
          <StarRating value={overall} onChange={setOverall} />
        </Card>

        <Card variant="outlined" style={styles.ratingCard}>
          <Text style={styles.questionLabel}>How enjoyable were the challenges?</Text>
          <StarRating value={challenges} onChange={setChallenges} />
        </Card>

        <Card variant="outlined" style={styles.ratingCard}>
          <Text style={styles.questionLabel}>How well did your team work together?</Text>
          <StarRating value={team} onChange={setTeam} />
        </Card>

        <Card variant="outlined" style={styles.ratingCard}>
          <Text style={styles.questionLabel}>Would you come to the next Hive?</Text>
          <View style={styles.optionRow}>
            {RETURN_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.key}
                onPress={() => setWouldReturn(opt.key)}
                style={[styles.optionBtn, wouldReturn === opt.key && styles.optionBtnSelected]}
              >
                <Text style={[styles.optionText, wouldReturn === opt.key && styles.optionTextSelected]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        <Card variant="outlined" style={styles.ratingCard}>
          <Text style={styles.questionLabel}>Any other feedback?</Text>
          <TextInput
            style={styles.textArea}
            placeholder="What worked well? What could be better?"
            placeholderTextColor={colors.textDisabled}
            value={comments}
            onChangeText={setComments}
            multiline
            maxLength={500}
            textAlignVertical="top"
          />
        </Card>

        <Button
          label={submitting ? 'Submitting…' : 'Submit feedback'}
          onPress={submit}
          loading={submitting}
          disabled={!overall}
          fullWidth
          size="lg"
        />

        <TouchableOpacity onPress={() => router.replace('/(tabs)/home')}>
          <Text style={styles.skipLink}>Skip for now</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  header: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[6],
    paddingBottom: spacing[4],
    gap: spacing[2],
  },
  title: { fontFamily: typography.fontFamily.bold, fontSize: typography.size['2xl'], color: colors.textPrimary },
  sub: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.base, color: colors.textSecondary },
  scroll: { padding: spacing[5], gap: spacing[4], paddingBottom: spacing[12] },
  ratingCard: { gap: spacing[3] },
  questionLabel: { fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.base, color: colors.textPrimary },
  optionRow: { flexDirection: 'row', gap: spacing[2] },
  optionBtn: {
    flex: 1,
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  optionBtnSelected: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  optionText: { fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.sm, color: colors.textSecondary },
  optionTextSelected: { color: colors.primary },
  textArea: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing[3],
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
    minHeight: 100,
  },
  skipLink: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textDisabled,
    textAlign: 'center',
    paddingVertical: spacing[2],
  },
});
