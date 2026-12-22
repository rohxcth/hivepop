import React from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, typography, spacing } from '@hivepop/shared';

const LAST_UPDATED = '17 December 2026';

export default function TermsScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Terms of Service</Text>
        <Text style={styles.updated}>Last updated: {LAST_UPDATED}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.note}>
          Please read these terms carefully. By creating an account or using Hivepop, you agree to be bound by them.{'\n\n'}
          Note: This document is a working draft. Hivepop Pty Ltd recommends seeking independent legal advice before the app's commercial launch.
        </Text>

        <Section title="1. About Hivepop">
          Hivepop is a social event platform operated by Hivepop Pty Ltd (ABN to be registered), based in New South Wales, Australia. The platform enables users to purchase tickets to social events ("Hives"), be matched into teams, and participate in real-world challenges.
        </Section>

        <Section title="2. Eligibility">
          You must be at least 18 years old, or an enrolled student at an Australian university, to use Hivepop. By creating an account you confirm that you meet this requirement. We verify eligibility through age verification (via a third-party identity provider) or university email confirmation. Accounts found to be ineligible will be immediately suspended.
        </Section>

        <Section title="3. Your Account">
          You may only hold one Hivepop account. You are responsible for maintaining the security of your account and for all activity that occurs under it. You must not share your account with anyone or allow others to access it. If you suspect unauthorised access, contact us immediately at support@hivepop.com.au.
        </Section>

        <Section title="4. User Content">
          By submitting photos, videos, or other content through the Hivepop platform (including during challenges), you grant Hivepop Pty Ltd a non-exclusive, worldwide, royalty-free licence to store, display, and use that content for the purposes of operating the platform. This licence does not extend to selling your content or sharing it with unaffiliated third parties for commercial purposes. You retain ownership of your content. You must not submit content that is illegal, defamatory, sexually explicit, or depicts minors.
        </Section>

        <Section title="5. Acceptable Use">
          You agree not to:{'\n'}
          • Harass, threaten, or intimidate other users;{'\n'}
          • Create fake profiles or impersonate others;{'\n'}
          • Attempt to manipulate matching, scoring, or leaderboards;{'\n'}
          • Use the platform for any unlawful purpose;{'\n'}
          • Interfere with or disrupt the platform's infrastructure.{'\n\n'}
          Violation of these rules may result in immediate suspension or permanent ban without refund.
        </Section>

        <Section title="6. Tickets and Payments">
          Ticket purchases are final. We do not offer refunds unless a Hive is cancelled or significantly altered by Hivepop. If a Hive is cancelled by us, you will receive a full refund to your original payment method within 10 business days. Payments are processed by Stripe. We do not store your payment card details.
        </Section>

        <Section title="7. In-App Purchases">
          Hivepop offers virtual credits ("Shuffle Credits") that can be purchased through the app or earned through the invite programme. Shuffle Credits have no monetary value, cannot be transferred, and are non-refundable. Credits expire if your account is closed.
        </Section>

        <Section title="8. Participation in Hives">
          Participation in Hivepop events is entirely at your own risk. Challenges may involve movement through public spaces. You are responsible for your own safety and for complying with all applicable laws during events. Hivepop Pty Ltd is not liable for any injury, loss, or damage arising from your participation, to the extent permitted by law. Nothing in these terms limits your rights under the Australian Consumer Law.
        </Section>

        <Section title="9. AI Processing">
          Challenge submissions (photos and videos) are processed by an automated AI system that determines whether the submission meets the challenge criteria. Decisions may be reviewed by Hivepop staff. We do not use your submission content to train AI models without your separate consent.
        </Section>

        <Section title="10. Suspension and Termination">
          We may suspend or terminate your account at any time if we reasonably believe you have breached these terms, engaged in abusive behaviour, or for any other reason at our discretion. We will endeavour to notify you unless doing so would compromise an ongoing investigation.
        </Section>

        <Section title="11. Limitation of Liability">
          To the maximum extent permitted by law, Hivepop Pty Ltd is not liable for any indirect, incidental, or consequential damages arising from your use of the platform. Our total liability to you in connection with the platform will not exceed the amount you paid for your most recent ticket.
        </Section>

        <Section title="12. Changes to These Terms">
          We may update these terms from time to time. We will notify you in-app when material changes are made. Continued use of the platform after such notification constitutes acceptance of the updated terms.
        </Section>

        <Section title="13. Governing Law">
          These terms are governed by the laws of New South Wales, Australia. Any disputes will be subject to the exclusive jurisdiction of the courts of New South Wales.
        </Section>

        <Section title="14. Contact">
          Questions about these terms? Email us at support@hivepop.com.au.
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
  note: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    backgroundColor: colors.accentLight,
    padding: spacing[4],
    borderRadius: 12,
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
