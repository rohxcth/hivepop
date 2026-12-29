import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView,
  TouchableOpacity, Alert, Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

interface Row {
  icon: IoniconName;
  label: string;
  onPress: () => void;
  danger?: boolean;
}

interface Section {
  title: string;
  rows: Row[];
}

function SettingRow({ row, last }: { row: Row; last: boolean }) {
  return (
    <TouchableOpacity
      onPress={row.onPress}
      style={[styles.row, !last && styles.rowBorder]}
      activeOpacity={0.55}
    >
      <View style={[styles.iconBox, row.danger && styles.iconBoxDanger]}>
        <Ionicons name={row.icon} size={18} color={row.danger ? colors.error : colors.primary} />
      </View>
      <Text style={[styles.rowLabel, row.danger && styles.rowLabelDanger]}>{row.label}</Text>
      <Ionicons name="chevron-forward" size={15} color={colors.textDisabled} />
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const router = useRouter();

  async function signOut() {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => { await supabase.auth.signOut(); },
      },
    ]);
  }

  async function deleteAccount() {
    Alert.alert(
      'Delete account',
      'This permanently deletes your account and all your data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete permanently',
          style: 'destructive',
          onPress: async () => {
            await supabase.rpc('delete_my_account');
            await supabase.auth.signOut();
          },
        },
      ]
    );
  }

  const SECTIONS: Section[] = [
    {
      title: 'Your account',
      rows: [
        {
          icon: 'person-outline',
          label: 'Edit profile',
          onPress: () => router.push({ pathname: '/(auth)/profile-setup', params: { mode: 'edit' } }),
        },
        {
          icon: 'mail-outline',
          label: 'Account',
          onPress: () => router.push('/account'),
        },
      ],
    },
    {
      title: 'Privacy & safety',
      rows: [
        {
          icon: 'lock-closed-outline',
          label: 'Privacy',
          onPress: () => router.push('/privacy-settings'),
        },
        {
          icon: 'ban-outline',
          label: 'Blocked users',
          onPress: () => router.push('/blocked-users'),
        },
      ],
    },
    {
      title: 'Content',
      rows: [
        {
          icon: 'gift-outline',
          label: 'Invite friends & shuffle credits',
          onPress: () => router.push('/invite'),
        },
      ],
    },
    {
      title: 'Notifications',
      rows: [
        {
          icon: 'notifications-outline',
          label: 'Notification preferences',
          onPress: () => router.push('/notifications-settings'),
        },
      ],
    },
    {
      title: 'Support',
      rows: [
        {
          icon: 'help-circle-outline',
          label: 'Help & support',
          onPress: () => Linking.openURL('mailto:support@hivepop.com.au'),
        },
      ],
    },
    {
      title: 'About',
      rows: [
        {
          icon: 'document-text-outline',
          label: 'Terms of Service',
          onPress: () => router.push('/terms'),
        },
        {
          icon: 'shield-outline',
          label: 'Privacy Policy',
          onPress: () => router.push('/privacy'),
        },
      ],
    },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.back}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {SECTIONS.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title.toUpperCase()}</Text>
            <View style={styles.card}>
              {section.rows.map((row, i) => (
                <SettingRow key={row.label} row={row} last={i === section.rows.length - 1} />
              ))}
            </View>
          </View>
        ))}

        {/* Sign out / Delete */}
        <View style={styles.section}>
          <View style={styles.card}>
            <SettingRow
              row={{ icon: 'log-out-outline', label: 'Sign out', onPress: signOut }}
              last={false}
            />
            <SettingRow
              row={{ icon: 'trash-outline', label: 'Delete account', onPress: deleteAccount, danger: true }}
              last
            />
          </View>
        </View>

        <Text style={styles.version}>Hivepop · v1.0.0</Text>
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
  section: { marginBottom: spacing[1] },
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
    gap: spacing[3],
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    minHeight: 54,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxDanger: { backgroundColor: colors.errorLight },
  rowLabel: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  rowLabelDanger: { color: colors.error },
  version: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textDisabled,
    textAlign: 'center',
    paddingVertical: spacing[6],
  },
});
