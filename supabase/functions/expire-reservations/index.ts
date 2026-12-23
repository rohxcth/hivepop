/**
 * Cron Edge Function: expires stale ticket reservations (older than 10 min).
 * Schedule: every 2 minutes via Supabase cron job.
 * Setup in Supabase dashboard: Database → Cron Jobs → "expire_reservations" → every 2 min
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

Deno.serve(async (_req) => {
  const { error } = await supabase.rpc('expire_reservations');
  if (error) {
    console.error('expire_reservations error:', error);
    return new Response('error', { status: 500 });
  }
  return new Response('ok', { status: 200 });
});
