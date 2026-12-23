import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useSession } from '@/hooks/useSession';

export default function Index() {
  const { session, loading, profileComplete } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.replace('/(auth)/welcome');
    } else if (profileComplete) {
      router.replace('/(tabs)/home');
    } else {
      // New user (incl. Google OAuth redirect) — go through onboarding
      router.replace('/(auth)/profile-setup');
    }
  }, [session, loading, profileComplete]);

  return null;
}
