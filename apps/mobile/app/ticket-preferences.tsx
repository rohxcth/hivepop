/**
 * Shown immediately after payment succeeds.
 * Lets the user set gender preference for team matching.
 * Optional — can skip. Editable until sales close.
 */
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import type { GenderPreference } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

const OPTIONS: { value: GenderPreference; label: string; desc: string }[] = [
  { value: 'none', label: 'No preference', desc: 'Match me with anyone.' },
  { value: 'at_least_one_same', label: 'At least one person my gender', desc: 'At least one teammate shares my gender.' },
  { value: 'only_same', label: 'Only people my gender', desc: "All teammates share my gender. May result in a refund if we can't match." },
];

export default function TicketPreferencesScreen() {
  const router = useRouter();
  const { hive_id, hive_title } = useLocalSearchParams<{ hive_id: string; hive_title: string }>();
  const [preference, setPreference] = useState<GenderPreference>('none');
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const user = (await supabase.auth.getUser()).data.user!;
    await supabase
      .from('tickets')
      .update({ gender_preference: preference })
      .eq('hive_id', hive_id)
      .eq('user_id', user.id)
      .eq('status', 'paid');
    setSaving(false);
    router.replace('/(tabs)/hive');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.badge}>You're in! 🎉</Text>
        <Text style={styles.heading}>One last thing</Text>
        <Text style={styles.body}>
          Your ticket for <Text style={styles.bold}>{hive_title}</Text> is confirmed.
          Do you have a gender preference for your team?
        </Text>
        <Text style={styles.note}>
          Gender is optional and never shown on your profile. Used only for matching.
        </Text>

        <View style={styles.options}>
          {OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              onPress={() => setPreference(opt.value)}
              style={[styles.option, preference === opt.value && styles.optionActive]}
            >
              <View style={styles.optionInner}>
                <View style={[styles.radio, preference === opt.value && styles.radioActive]}>
                  {preference === opt.value && <View style={styles.radioDot} />}
                </View>
                <View style={styles.optionText}>
                  <Text style={[styles.optionLabel, preference === opt.value && styles.optionLabelActive]}>
                    {opt.label}
                  </Text>
                  <Text style={styles.optionDesc}>{opt.desc}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.actions}>
          <Button
            label={saving ? 'Saving…' : 'Save preference'}
            onPress={save}
            fullWidth
            size="lg"
            disabled={saving}
          />
          <Button
            label="Skip"
            onPress={() => router.replace('/(tabs)/hive')}
            variant="ghost"
            fullWidth
            size="lg"
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  container: { flex: 1, padding: spacing[5], gap: spacing[4] },
  badge: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.base,
    color: colors.success,
  },
  heading: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.textPrimary,
  },
  body: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  bold: { fontFamily: typography.fontFamily.semiBold, color: colors.textPrimary },
  note: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textDisabled,
    lineHeight: 18,
  },
  options: { gap: spacing[3] },
  option: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing[4],
  },
  optionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  optionInner: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[3] },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  optionText: { flex: 1 },
  optionLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  optionLabelActive: { color: colors.primary },
  optionDesc: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  actions: { gap: spacing[3], marginTop: 'auto' },
});
