import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { hashPhone, colors, typography, spacing } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';

export default function ContactsScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function allowContacts() {
    setLoading(true);
    try {
      // On a real device, use expo-contacts to get contact list
      // Here we import and request permission
      const Contacts = await import('expo-contacts');
      const { status } = await Contacts.requestPermissionsAsync();

      if (status === 'granted') {
        const { data } = await Contacts.getContactsAsync({
          fields: [Contacts.Fields.PhoneNumbers],
        });

        const user = (await supabase.auth.getUser()).data.user!;

        // Hash each phone number before uploading — raw numbers never leave device
        const hashes: { user_id: string; phone_hash: string }[] = [];
        for (const contact of data) {
          for (const ph of contact.phoneNumbers ?? []) {
            if (ph.number) {
              const hash = await hashPhone(ph.number);
              hashes.push({ user_id: user.id, phone_hash: hash });
            }
          }
        }

        // Upload in batches of 100
        for (let i = 0; i < hashes.length; i += 100) {
          await supabase.from('contact_hashes').upsert(hashes.slice(i, i + 100));
        }
      }
    } catch (_err) {
      // Non-critical — skip silently
    }

    setLoading(false);
    router.push('/(auth)/suggestions');
  }

  function skip() {
    router.push('/(auth)/suggestions');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.step}>Step 3 of 5</Text>
        <Text style={styles.heading}>Find people you know</Text>
        <Text style={styles.sub}>
          Hivepop can suggest people from your contacts. Your phone numbers are{' '}
          <Text style={styles.bold}>hashed on your device</Text> — we never see the actual numbers, and you can delete them any time.
        </Text>

        <View style={styles.actions}>
          <Button
            label="Allow contacts"
            onPress={allowContacts}
            loading={loading}
            fullWidth
            size="lg"
          />
          <Button
            label="Skip for now"
            onPress={skip}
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
  container: {
    flex: 1,
    paddingHorizontal: spacing[6],
    justifyContent: 'center',
    gap: spacing[5],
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
    lineHeight: typography.size.base * 1.5,
  },
  bold: { fontFamily: typography.fontFamily.bold, color: colors.textPrimary },
  actions: { gap: spacing[3], marginTop: spacing[4] },
});
