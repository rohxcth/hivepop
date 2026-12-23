import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Verify caller
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return new Response('Unauthorized', { status: 401, headers: corsHeaders });

    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return new Response('Unauthorized', { status: 401, headers: corsHeaders });

    const { code } = await req.json();
    if (!code) return new Response('Missing invite code', { status: 400, headers: corsHeaders });

    // Look up the invite
    const { data: invite, error: inviteErr } = await supabase
      .from('invites')
      .select('*')
      .eq('code', code.toUpperCase())
      .maybeSingle();

    if (inviteErr || !invite) {
      return new Response('Invalid invite code', { status: 400, headers: corsHeaders });
    }

    if (invite.inviter_id === user.id) {
      return new Response("You can't redeem your own code", { status: 400, headers: corsHeaders });
    }

    if (invite.invited_user_id) {
      return new Response('This code has already been redeemed', { status: 400, headers: corsHeaders });
    }

    // Check this user hasn't already redeemed any code
    const { data: existingRedemption } = await supabase
      .from('invites')
      .select('id')
      .eq('invited_user_id', user.id)
      .maybeSingle();

    if (existingRedemption) {
      return new Response('You have already redeemed an invite code', { status: 400, headers: corsHeaders });
    }

    // Mark invite as redeemed
    await supabase
      .from('invites')
      .update({ invited_user_id: user.id, rewarded_at: new Date().toISOString() })
      .eq('id', invite.id);

    // Award +1 shuffle credit to the inviter
    await supabase.rpc('increment_shuffle_credits', {
      p_user_id: invite.inviter_id,
      p_amount: 1,
    });

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error(err);
    return new Response('Internal server error', { status: 500, headers: corsHeaders });
  }
});
