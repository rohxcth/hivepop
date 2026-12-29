import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from '@expo-google-fonts/poppins';
import * as SplashScreen from 'expo-splash-screen';
import { useSession } from '@/hooks/useSession';

SplashScreen.preventAutoHideAsync();

// Stripe has no web support, and requires a valid publishable key on native
const stripeKey = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '';
const hasValidStripeKey = stripeKey.startsWith('pk_test_') && stripeKey !== 'pk_test_placeholder' || stripeKey.startsWith('pk_live_');
const Passthrough = ({ children }: { children: React.ReactNode }) => <>{children}</>;
const StripeProvider: React.ComponentType<any> =
  Platform.OS === 'web' || !hasValidStripeKey
    ? Passthrough
    : require('@stripe/stripe-react-native').StripeProvider;

export default function RootLayout() {
  const { session, loading, profileComplete } = useSession();
  const segments = useSegments();
  const router = useRouter();

  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  const appReady = !loading && fontsLoaded;

  useEffect(() => {
    if (appReady) SplashScreen.hideAsync();
  }, [appReady]);

  useEffect(() => {
    if (!appReady) return;

    const inAuth = segments[0] === '(auth)';

    if (!session && !inAuth) {
      router.replace('/(auth)/welcome');
    } else if (session && profileComplete && inAuth) {
      router.replace('/(tabs)/home');
    } else if (session && !profileComplete && segments[1] === 'welcome') {
      // Google OAuth on web returns to welcome with a session but no completed onboarding
      router.replace('/(auth)/profile-setup');
    }
  }, [session, appReady, segments, profileComplete]);

  if (!appReady) return null;

  return (
    <StripeProvider
      publishableKey={process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY!}
      merchantIdentifier="merchant.com.hivepop.app"
      urlScheme="hivepop"
    >
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="checkout" options={{ presentation: 'modal' }} />
        <Stack.Screen name="ticket-preferences" options={{ presentation: 'modal' }} />
        <Stack.Screen name="team-chat" />
        <Stack.Screen name="safety-help" options={{ presentation: 'modal' }} />
        <Stack.Screen name="blocked-users" />
        <Stack.Screen name="notifications-settings" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="account" />
        <Stack.Screen name="privacy-settings" />
        <Stack.Screen name="terms" options={{ presentation: 'modal' }} />
        <Stack.Screen name="privacy" options={{ presentation: 'modal' }} />
        <Stack.Screen name="user/[id]" />
        <Stack.Screen name="invite" />
        <Stack.Screen name="challenge" />
        <Stack.Screen name="camera" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="leaderboard" />
        <Stack.Screen name="feedback" />
      </Stack>
    </StripeProvider>
  );
}
