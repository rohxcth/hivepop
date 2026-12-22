import React from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, typography, spacing } from '@hivepop/shared';

const LAST_UPDATED = '17 December 2026';

export default function PrivacyScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Privacy Policy</Text>
        <Text style={styles.updated}>Last updated: {LAST_UPDATED}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.intro}>
          Hivepop Pty Ltd is committed to protecting your privacy in accordance with the Australian Privacy Act 1988 and the Australian Privacy Principles. This policy explains what personal information we collect, why we collect it, and how we use it.
        </Text>

        <Section title="1. What We Collect">
          We collect the following personal information:{'\n'}
          • Mobile phone number (for authentication){'\n'}
          • Date of birth (for age verification){'\n'}
          • Name, username, and profile photo{'\n'}
          • Occupation, interests, MBTI type, and fun question answer (profile details you choose to provide){'\n'}
          • University email address (if verifying as a student){'\n'}
          • Government-issued ID details (if verifying as 18+ — processed by our identity provider, not stored by us){'\n'}
          • Device push notification token{'\n'}
          • Hashed phone contacts (never raw phone numbers — see Section 5){'\n'}
          • Location data during active Hive events (if you grant permission){'\n'}
          • Photos and videos submitted as challenge responses
        </Section>

        <Section title="2. Why We Collect It">
          We use your personal information to:{'\n'}
          • Create and manage your account{'\n'}
          • Verify your age or student status{'\n'}
          • Match you with teammates for Hives{'\n'}
          • Process ticket purchases and in-app purchases{'\n'}
          • Send you event and account notifications{'\n'}
          • Review challenge submissions for compliance and scoring{'\n'}
          • Detect and prevent fraud, abuse, and safety violations{'\n'}
          • Improve the platform and user experience
        </Section>

        <Section title="3. Age and Identity Verification">
          If you verify your age as 18+, your identity document is processed by a third-party identity verification provider. We receive only the result (pass/fail) and the method used. We do not receive or store copies of your identity document. For university verification, we confirm your email domain and store the confirmed status.
        </Section>

        <Section title="4. Payment Data">
          Payments are processed by Stripe, Inc. We do not store your credit or debit card details. Stripe's privacy policy applies to payment data. We retain only the payment reference and transaction outcome for accounting purposes.
        </Section>

        <Section title="5. Contact Hashes">
          If you grant contacts permission, phone numbers from your device's contacts are hashed (using a one-way function) on your device before being uploaded. We never see or store the actual phone numbers. These hashes are used solely to suggest people you may know on Hivepop. You can delete your contact hashes at any time from your profile settings.
        </Section>

        <Section title="6. Photos and Videos">
          Challenge submissions are stored securely in our cloud infrastructure. They are reviewed by our AI system and may be reviewed by Hivepop staff for moderation purposes. We do not share your submission content publicly without your consent. Submissions may be retained for up to 90 days after a Hive concludes for moderation and dispute purposes.
        </Section>

        <Section title="7. Push Notifications">
          We store your device push token to send you event updates, team notifications, and in-app alerts. You can disable notifications at any time in the app or in your device settings. Disabling notifications does not affect your ability to use the app.
        </Section>

        <Section title="8. How We Share Your Data">
          We do not sell your personal information. We may share data with:{'\n'}
          • Service providers who help us operate the platform (Supabase, Stripe, identity verification providers, push notification services){'\n'}
          • Law enforcement or regulators where required by law{'\n\n'}
          All service providers are required to handle your data in accordance with applicable privacy laws.
        </Section>

        <Section title="9. Data Retention">
          We retain your personal information for as long as your account is active. If you delete your account, your profile data, contact hashes, and challenge submissions will be deleted within 30 days, except where retention is required by law or for legitimate business purposes (e.g. fraud prevention records).
        </Section>

        <Section title="10. Your Rights">
          Under the Australian Privacy Act 1988, you have the right to:{'\n'}
          • Access the personal information we hold about you{'\n'}
          • Request correction of inaccurate information{'\n'}
          • Request deletion of your account and associated data{'\n'}
          • Complain to the Office of the Australian Information Commissioner (OAIC) if you believe we have mishandled your data{'\n\n'}
          To exercise any of these rights, contact us at support@hivepop.com.au.
        </Section>

        <Section title="11. Security">
          We use industry-standard security measures including encryption at rest and in transit, row-level security on our database, and regular security reviews. However, no system is completely secure. If you believe your account has been compromised, contact us immediately.
        </Section>

        <Section title="12. Changes to This Policy">
          We may update this policy from time to time. We will notify you in-app when material changes are made. The updated policy will be effective from the date posted.
        </Section>

        <Section title="13. Contact">
          Privacy questions or complaints: support@hivepop.com.au{'\n'}
          Hivepop Pty Ltd, Sydney, New South Wales, Australia
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionBody}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  header: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing[1],
  },
  back: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.primary,
    marginBottom: spacing[2],
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.textPrimary,
  },
  updated: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textDisabled,
  },
  body: { padding: spacing[5], gap: spacing[5], paddingBottom: spacing[12] },
  intro: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  section: { gap: spacing[2] },
  sectionTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.base,
    color: colors.textPrimary,
  },
  sectionBody: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
