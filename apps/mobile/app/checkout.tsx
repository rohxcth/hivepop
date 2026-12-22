import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ActivityIndicator, Alert
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useStripe } from '@stripe/stripe-react-native';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export default function CheckoutScreen() {
  const router = useRouter();
  const { hive_id, hive_title, price_cents } = useLocalSearchParams<{
    hive_id: string;
    hive_title: string;
    price_cents: string;
  }>();
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => { initSheet(); }, []);

  async function initSheet() {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const res = await fetch(
        `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/create-payment-intent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ hive_id }),
        }
      );

      if (!res.ok) {
        const text = await res.text();
        Alert.alert('Cannot purchase', text);
        router.back();
        return;
      }

      const { client_secret } = await res.json();

      const { error } = await initPaymentSheet({
        paymentIntentClientSecret: client_secret,
        merchantDisplayName: 'Hivepop',
        style: 'alwaysLight',
        primaryButtonLabel: `Pay $${(parseInt(price_cents) / 100).toFixed(0)}`,
        applePay: { merchantCountryCode: 'AU' },
        googlePay: { merchantCountryCode: 'AU', testEnv: __DEV__ },
      });

      if (error) {
        Alert.alert('Setup error', error.message);
        router.back();
        return;
      }

      setReady(true);
    } catch (err) {
      console.error('initSheet error:', err);
      Alert.alert('Error', 'Could not set up payment. Try again.');
      router.back();
    } finally {
      setLoading(false);
    }
  }

  async function pay() {
    if (!ready) return;
    setPaying(true);
    const { error } = await presentPaymentSheet();
    setPaying(false);

    if (error) {
      if (error.code !== 'Canceled') {
        Alert.alert('Payment failed', error.message);
      }
      return;
    }

    // Payment succeeded — navigate to ticket preferences
    router.replace({
      pathname: '/ticket-preferences',
      params: { hive_id, hive_title },
    });
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 100 }} />
      </SafeAreaView>
    );
  }

  const price = parseInt(price_cents);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.heading}>Confirm purchase</Text>

        <Card variant="elevated" style={styles.card}>
          <Text style={styles.eventTitle}>{hive_title}</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Ticket</Text>
            <Text style={styles.price}>${(price / 100).toFixed(0)} AUD</Text>
          </View>
          <View style={styles.divider} />
          <Text style={styles.note}>
            Non-transferable. If we can't place you in a team, you'll receive a full refund automatically.
          </Text>
        </Card>

        <Card variant="default" style={styles.refundCard}>
          <Text style={styles.refundTitle}>Refund policy</Text>
          <Text style={styles.refundText}>Full refund if you cancel 7+ days before. No refund for later cancellations unless required by Australian Consumer Law.</Text>
        </Card>

        <View style={styles.actions}>
          <Button
            label={paying ? 'Processing…' : `Pay $${(price / 100).toFixed(0)}`}
            onPress={pay}
            fullWidth
            size="lg"
            disabled={paying || !ready}
          />
          <Button
            label="Cancel"
            onPress={() => router.back()}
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
  heading: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.textPrimary,
    marginBottom: spacing[2],
  },
  card: { gap: spacing[3] },
  eventTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xl,
    color: colors.textPrimary,
  },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceLabel: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textSecondary,
  },
  price: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['2xl'],
    color: colors.primary,
  },
  divider: { height: 1, backgroundColor: colors.border },
  note: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  refundCard: { gap: spacing[2] },
  refundTitle: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.textPrimary,
  },
  refundText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  actions: { gap: spacing[3], marginTop: 'auto' },
});
