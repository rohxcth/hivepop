import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StripeProvider } from '@stripe/stripe-react-native';
import { useSession } from '@/hooks/useSession';

export default function RootLayout() {
  const { session, loading, profileComplete } = useSession();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const inAuth = segments[0] === '(auth)';

    if (!session && !inAuth) {
      router.replace('/(auth)/welcome');
    } else if (session && inAuth && profileComplete) {
      router.replace('/(tabs)/home');
    }
  }, [session, loading, segments, profileComplete]);

  if (loading) return null;

  return (
    <StripeProvider
      publishableKey={process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY!}
      merchantIdentifier="merchant.com.hivepop.app"
      urlScheme="hivepop"
    >
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="checkout" options={{ presentation: 'modal' }} />
        <Stack.Screen name="ticket-preferences" options={{ presentation: 'modal' }} />
        <Stack.Screen name="team-chat" />
        <Stack.Screen name="safety-help" options={{ presentation: 'modal' }} />
        <Stack.Screen name="blocked-users" />
        <Stack.Screen name="notifications-settings" />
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
