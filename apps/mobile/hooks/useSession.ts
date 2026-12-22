import { useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileComplete, setProfileComplete] = useState(false);

  async function checkProfile(userId: string) {
    const { data } = await supabase
      .from('profiles')
      .select('terms_accepted_at')
      .eq('id', userId)
      .single();
    setProfileComplete(!!data?.terms_accepted_at);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        checkProfile(session.user.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
        checkProfile(session.user.id);
      } else {
        setProfileComplete(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  return { session, loading, profileComplete };
}
