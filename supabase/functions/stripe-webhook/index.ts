/**
 * Stripe webhook handler.
 * Handles:
 *   payment_intent.succeeded  → mark ticket paid
 *   payment_intent.payment_failed → cancel reserved ticket
 *   charge.refunded → mark ticket refunded
 *
 * Idempotent: uses stripe_event_id unique constraint to skip duplicate events.
 */
import Stripe from 'https://esm.sh/stripe@14.21.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2024-04-10',
  httpClient: Stripe.createFetchHttpClient(),
});

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

Deno.serve(async (req) => {
  const signature = req.headers.get('stripe-signature');
  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature!,
      Deno.env.get('STRIPE_WEBHOOK_SECRET')!,
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return new Response('Bad signature', { status: 400 });
  }

  // Idempotency check
  const { data: existing } = await supabase
    .from('tickets')
    .select('id')
    .eq('stripe_event_id', event.id)
    .maybeSingle();
  if (existing) {
    return new Response('Already processed', { status: 200 });
  }

  if (event.type === 'payment_intent.succeeded') {
    const pi = event.data.object as Stripe.PaymentIntent;
    const { error } = await supabase
      .from('tickets')
      .update({
        status: 'paid',
        paid_at: new Date().toISOString(),
        stripe_event_id: event.id,
      })
      .eq('stripe_payment_intent_id', pi.id)
      .eq('status', 'reserved');

    if (error) {
      console.error('Failed to mark ticket paid:', error);
      return new Response('DB error', { status: 500 });
    }

    // Log admin action
    await supabase.from('admin_log').insert({
      action: 'ticket_paid',
      target_id: pi.id,
      target_type: 'payment_intent',
      details: { event_id: event.id, amount: pi.amount },
    });
  }

  if (event.type === 'payment_intent.payment_failed') {
    const pi = event.data.object as Stripe.PaymentIntent;
    await supabase
      .from('tickets')
      .update({ status: 'cancelled', stripe_event_id: event.id })
      .eq('stripe_payment_intent_id', pi.id)
      .eq('status', 'reserved');
  }

  if (event.type === 'charge.refunded') {
    const charge = event.data.object as Stripe.Charge;
    if (charge.payment_intent) {
      await supabase
        .from('tickets')
        .update({
          status: 'refunded',
          refunded_at: new Date().toISOString(),
          stripe_event_id: event.id,
        })
        .eq('stripe_payment_intent_id', charge.payment_intent as string)
        .eq('status', 'paid');
    }
  }

  return new Response('ok', { status: 200 });
});
