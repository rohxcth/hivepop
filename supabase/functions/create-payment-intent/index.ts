import Stripe from 'https://esm.sh/stripe@14.21.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2024-04-10',
  httpClient: Stripe.createFetchHttpClient(),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    // Auth: verify user JWT
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return new Response('Unauthorized', { status: 401, headers: corsHeaders });

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const anonClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
    );

    const { data: { user }, error: authError } = await anonClient.auth.getUser(
      authHeader.replace('Bearer ', '')
    );
    if (authError || !user) return new Response('Unauthorized', { status: 401, headers: corsHeaders });

    const { hive_id } = await req.json();
    if (!hive_id) return new Response('hive_id required', { status: 400, headers: corsHeaders });

    // 1. Load hive
    const { data: hive, error: hiveErr } = await supabase
      .from('hives').select('*').eq('id', hive_id).single();
    if (hiveErr || !hive) return new Response('Hive not found', { status: 404, headers: corsHeaders });
    if (hive.status !== 'on_sale') return new Response('Tickets not on sale', { status: 400, headers: corsHeaders });
    if (new Date(hive.sales_close_at) < new Date()) return new Response('Sales closed', { status: 400, headers: corsHeaders });

    // 2. Check user is 18+ and has at least 1 mutual
    const { data: privateDetails } = await supabase
      .from('private_details').select('age_check_passed').eq('user_id', user.id).single();
    if (!privateDetails?.age_check_passed) {
      return new Response('Age check required', { status: 403, headers: corsHeaders });
    }

    const { count: mutualCount } = await supabase
      .from('mutuals').select('*', { count: 'exact', head: true })
      .or(`user_a.eq.${user.id},user_b.eq.${user.id}`);
    if ((mutualCount ?? 0) === 0) {
      return new Response('Must have at least one mutual', { status: 403, headers: corsHeaders });
    }

    // 3. Check capacity
    const { data: hasCapacity } = await supabase
      .rpc('check_hive_capacity', { p_hive_id: hive_id });
    if (!hasCapacity) return new Response('Sold out', { status: 409, headers: corsHeaders });

    // 4. Check no existing active ticket
    const { data: existingTicket } = await supabase
      .from('tickets')
      .select('id, status')
      .eq('hive_id', hive_id)
      .eq('user_id', user.id)
      .in('status', ['reserved', 'paid'])
      .maybeSingle();

    if (existingTicket?.status === 'paid') {
      return new Response('Already have a ticket', { status: 409, headers: corsHeaders });
    }

    // 5. Load user profile for Stripe customer description
    const { data: profile } = await supabase
      .from('profiles').select('name, username').eq('id', user.id).single();

    // 6. Create Stripe PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: hive.price_aud_cents,
      currency: 'aud',
      description: `Hivepop ticket – ${hive.title}`,
      metadata: {
        hive_id,
        user_id: user.id,
        username: profile?.username ?? '',
      },
    });

    // 7. Upsert reservation (replace expired one if exists)
    if (existingTicket) {
      await supabase.from('tickets').delete()
        .eq('id', existingTicket.id);
    }

    await supabase.from('tickets').insert({
      hive_id,
      user_id: user.id,
      stripe_payment_intent_id: paymentIntent.id,
      status: 'reserved',
    });

    return new Response(
      JSON.stringify({ client_secret: paymentIntent.client_secret }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('create-payment-intent error:', err);
    return new Response('Internal error', { status: 500, headers: corsHeaders });
  }
});
