import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Switch, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing } from '@hivepop/shared';

export default function PrivacySettingsScreen() {
  const router = useRouter();
  const [isPrivate, setIsPrivate] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from('profiles').select('is_private').eq('id', user.id).single();
    setIsPrivate(data?.is_private ?? false);
    setLoaded(true);
  }

  async function togglePrivacy(value: boolean) {
    setIsPrivate(value);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('profiles').update({ is_private: value }).eq('id', user.id);
  }

  if (!loaded) return null;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.back}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Privacy</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>

        <Text style={styles.sectionTitle}>ACCOUNT PRIVACY</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowLabel}>Private account</Text>
              <Text style={styles.rowSub}>
                Only people you approve can follow you and see your full profile.
              </Text>
            </View>
            <Switch
              value={isPrivate}
              onValueChange={togglePrivacy}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor={colors.white}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>DISCOVERABILITY</Text>
        <View style={styles.card}>
          <View style={[styles.row, styles.rowBorder]}>
            <View style={styles.rowText}>
              <Text style={styles.rowLabel}>Suggest account to contacts</Text>
              <Text style={styles.rowSub}>
                People who have your phone number can find you in suggestions.
              </Text>
            </View>
            <Switch value={true} disabled trackColor={{ true: colors.border, false: colors.border }} thumbColor={colors.white} />
          </View>
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowLabel}>Show mutual connections</Text>
              <Text style={styles.rowSub}>
                Display shared connections on other people's profiles.
              </Text>
            </View>
            <Switch value={true} disabled trackColor={{ true: colors.border, false: colors.border }} thumbColor={colors.white} />
          </View>
        </View>
        <Text style={styles.comingSoon}>Additional privacy controls coming soon.</Text>

        <Text style={styles.sectionTitle}>INTERACTIONS</Text>
        <View style={styles.card}>
          <View style={[styles.row, styles.rowBorder]}>
            <View style={styles.rowText}>
              <Text style={styles.rowLabel}>Follow requests</Text>
              <Text style={styles.rowSub}>
                Who can send you a follow request.
              </Text>
            </View>
            <Text style={styles.rowValueText}>Everyone</Text>
          </View>
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowLabel}>Tagged in photos</Text>
              <Text style={styles.rowSub}>
                Who can tag you in Hive challenge photos.
              </Text>
            </View>
            <Text style={styles.rowValueText}>Everyone</Text>
          </View>
        </View>
        <Text style={styles.comingSoon}>Granular controls coming soon.</Text>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: {
    backgroundColor: colors.white,
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { marginBottom: spacing[1] },
  back: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.primary,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.textPrimary,
  },
  scroll: { paddingVertical: spacing[4], paddingBottom: spacing[12] },
  sectionTitle: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.xs,
    color: colors.textDisabled,
    letterSpacing: 0.7,
    paddingHorizontal: spacing[5],
    paddingBottom: spacing[2],
    paddingTop: spacing[3],
  },
  card: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    gap: spacing[4],
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowText: { flex: 1, gap: 4 },
  rowLabel: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  rowSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  rowValueText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  comingSoon: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textDisabled,
    paddingHorizontal: spacing[5],
    paddingTop: spacing[2],
    paddingBottom: spacing[1],
  },
});
