import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  TextInput, Alert, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';

export default function AccountScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [provider, setProvider] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);

  // Change-email sub-flow
  const [changingEmail, setChangingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailLoading, setEmailLoading] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setEmail(user.email ?? '');

    const providers: string[] = user.app_metadata?.providers ?? [];
    setProvider(providers.includes('google') ? 'Google' : 'Email (magic link)');

    const { data: profile } = await supabase
      .from('profiles').select('username').eq('id', user.id).single();
    setUsername(profile?.username ?? '');
    setLoading(false);
  }

  async function requestEmailChange() {
    if (!newEmail.includes('@')) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }
    if (newEmail.trim().toLowerCase() === email.toLowerCase()) {
      Alert.alert('Same email', 'The new email is the same as your current one.');
      return;
    }
    setEmailLoading(true);
    const { error } = await supabase.auth.updateUser({ email: newEmail.trim() });
    setEmailLoading(false);
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert(
        'Check your inbox',
        `Confirmation links were sent to ${email} and ${newEmail.trim()}. Click the link in both to complete the change.`,
        [{ text: 'OK', onPress: () => { setChangingEmail(false); setNewEmail(''); } }]
      );
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.back}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Account</Text>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

          {/* Login info */}
          <Text style={styles.sectionTitle}>LOGIN INFO</Text>
          <View style={styles.card}>
            <View style={[styles.row, styles.rowBorder]}>
              <Text style={styles.rowLabel}>Email</Text>
              <Text style={styles.rowValue} numberOfLines={1}>{email}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Sign-in method</Text>
              <Text style={styles.rowValue}>{provider}</Text>
            </View>
          </View>

          {/* Change email */}
          {!changingEmail ? (
            <TouchableOpacity onPress={() => setChangingEmail(true)} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>Change email address</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.changeEmailCard}>
              <Text style={styles.changeEmailHeading}>New email address</Text>
              <Text style={styles.changeEmailSub}>
                We'll send a confirmation link to both your current and new email.
              </Text>
              <TextInput
                style={styles.input}
                placeholder="new@example.com"
                placeholderTextColor={colors.textDisabled}
                value={newEmail}
                onChangeText={setNewEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoFocus
              />
              <View style={styles.btnRow}>
                <TouchableOpacity
                  onPress={() => { setChangingEmail(false); setNewEmail(''); }}
                  style={styles.cancelBtn}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <Button
                  label="Send confirmation"
                  onPress={requestEmailChange}
                  loading={emailLoading}
                  disabled={emailLoading || newEmail.length < 5}
                  size="md"
                  style={styles.confirmBtn}
                />
              </View>
            </View>
          )}

          {/* Profile */}
          <Text style={styles.sectionTitle}>PROFILE</Text>
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.row}
              onPress={() => router.push({ pathname: '/(auth)/profile-setup', params: { mode: 'edit' } })}
              activeOpacity={0.6}
            >
              <Text style={styles.rowLabel}>Username</Text>
              <Text style={styles.rowValue}>@{username}</Text>
              <Text style={styles.rowAction}>Edit ›</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  loader: { flex: 1 },
  flex: { flex: 1 },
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
    gap: spacing[3],
    minHeight: 54,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLabel: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
    minWidth: 100,
  },
  rowValue: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textSecondary,
    textAlign: 'right',
  },
  rowAction: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.primary,
  },
  linkBtn: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
  },
  linkBtnText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.primary,
  },
  changeEmailCard: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    padding: spacing[5],
    gap: spacing[3],
    marginBottom: spacing[1],
  },
  changeEmailHeading: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  changeEmailSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
    height: 48,
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing[3],
    alignItems: 'center',
  },
  cancelBtn: {
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
  },
  cancelBtnText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.textSecondary,
  },
  confirmBtn: { flex: 1 },
});
