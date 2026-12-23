import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  // Admin-only: must pass service role key
  const authHeader = req.headers.get('Authorization') ?? '';
  if (authHeader !== `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`) {
    return new Response('Unauthorized', { status: 401, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { hive_id, title, body } = await req.json();
    if (!hive_id || !title || !body) {
      return new Response('Missing hive_id, title, or body', { status: 400, headers: corsHeaders });
    }

    // Get all paid ticket holders who have push tokens
    const { data: tickets } = await supabase
      .from('tickets')
      .select('user_id')
      .eq('hive_id', hive_id)
      .eq('status', 'paid');

    if (!tickets?.length) {
      return new Response(JSON.stringify({ sent: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userIds = tickets.map((t: any) => t.user_id);

    const { data: tokens } = await supabase
      .from('push_tokens')
      .select('token')
      .in('user_id', userIds)
      .eq('platform', 'expo');

    const pushTokens = (tokens ?? []).map((t: any) => t.token);

    if (!pushTokens.length) {
      return new Response(JSON.stringify({ sent: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Batch into chunks of 100 (Expo limit)
    const chunks: string[][] = [];
    for (let i = 0; i < pushTokens.length; i += 100) {
      chunks.push(pushTokens.slice(i, i + 100));
    }

    let sent = 0;
    for (const chunk of chunks) {
      const messages = chunk.map((token) => ({ to: token, title, body, sound: 'default' }));
      const res = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(messages),
      });
      if (res.ok) sent += chunk.length;
    }

    // Log the announcement in admin_log
    await supabase.from('admin_log').insert({
      action: 'announcement_sent',
      target_id: hive_id,
      target_type: 'hive',
      metadata: { title, body, recipients: sent },
    });

    return new Response(JSON.stringify({ sent }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error(err);
    return new Response('Internal server error', { status: 500, headers: corsHeaders });
  }
});
