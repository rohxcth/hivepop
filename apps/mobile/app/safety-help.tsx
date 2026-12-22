/**
 * Safety help screen — accessible from every live Hive screen via the Help button.
 * Options: call 000, message Hivepop staff, leave the team.
 * Per spec section 15: help button on every live screen.
 */
import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Linking, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function SafetyHelpScreen() {
  const router = useRouter();
  const { team_id, hive_id } = useLocalSearchParams<{ team_id: string; hive_id: string }>();
  const [leaving, setLeaving] = useState(false);

  async function leaveTeam() {
    Alert.alert(
      'Leave the team?',
      'This will remove you from the team, stop your access to team chat, and alert Hivepop staff. This cannot be undone.',
      [
        { text: 'Stay', style: 'cancel' },
        {
          text: 'Leave team',
          style: 'destructive',
          onPress: async () => {
            setLeaving(true);
            const user = (await supabase.auth.getUser()).data.user!;

            // Mark member as left
            await supabase
              .from('team_members')
              .update({ status: 'left' })
              .eq('team_id', team_id)
              .eq('user_id', user.id);

            // Create a report/alert for admin
            await supabase.from('reports').insert({
              reporter_id: user.id,
              target_type: 'team',
              target_id: team_id,
              reason: 'Player left team during live Hive',
              status: 'open',
            });

            setLeaving(false);
            router.replace('/(tabs)/hive');
          },
        },
      ]
    );
  }

  async function messageStaff() {
    const user = (await supabase.auth.getUser()).data.user!;
    await supabase.from('reports').insert({
      reporter_id: user.id,
      target_type: 'team',
      target_id: team_id,
      reason: 'Player requested staff help during live Hive',
      status: 'open',
    });
    Alert.alert('Staff alerted', 'A Hivepop staff member will respond shortly. For immediate emergencies, call 000.');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back to game</Text>
        </TouchableOpacity>

        <Text style={styles.heading}>Need help?</Text>
        <Text style={styles.body}>Your safety is the priority. Use these options any time.</Text>

        <View style={styles.options}>
          {/* Emergency */}
          <Card variant="default" style={styles.option}>
            <Text style={styles.optionTitle}>🚨 Emergency</Text>
            <Text style={styles.optionDesc}>For any immediate danger — injury, threat, or crime.</Text>
            <Button
              label="Call 000"
              variant="danger"
              onPress={() => Linking.openURL('tel:000')}
              fullWidth
              size="lg"
            />
          </Card>

          {/* Staff */}
          <Card variant="default" style={styles.option}>
            <Text style={styles.optionTitle}>💬 Message Hivepop staff</Text>
            <Text style={styles.optionDesc}>Contact our on-the-ground team. We'll respond within minutes.</Text>
            <Button
              label="Alert staff"
              variant="secondary"
              onPress={messageStaff}
              fullWidth
            />
          </Card>

          {/* Leave team */}
          <Card variant="default" style={styles.option}>
            <Text style={styles.optionTitle}>🚪 Leave the team</Text>
            <Text style={styles.optionDesc}>
              Removes you from the team privately. Chat access will stop. Staff will be notified.
            </Text>
            <Button
              label={leaving ? 'Leaving…' : 'Leave team'}
              variant="ghost"
              onPress={leaveTeam}
              fullWidth
              disabled={leaving}
            />
          </Card>
        </View>

        <Text style={styles.footer}>
          Hivepop · support@hivepop.com.au{'\n'}Always keep your personal safety first.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  container: { flex: 1, padding: spacing[5], gap: spacing[4] },
  backBtn: { paddingVertical: spacing[2] },
  backText: { fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.sm, color: colors.primary },
  heading: { fontFamily: typography.fontFamily.bold, fontSize: typography.size['2xl'], color: colors.textPrimary },
  body: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.base, color: colors.textSecondary },
  options: { gap: spacing[3] },
  option: { gap: spacing[3] },
  optionTitle: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.base, color: colors.textPrimary },
  optionDesc: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textSecondary, lineHeight: 20 },
  footer: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textDisabled,
    textAlign: 'center',
    marginTop: 'auto',
    lineHeight: 18,
  },
});
