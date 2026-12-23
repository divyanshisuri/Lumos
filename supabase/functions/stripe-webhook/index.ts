// Stripe webhook: marks plans paid. Secrets: STRIPE_SECRET_KEY (test key),
// STRIPE_WEBHOOK_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (server only).
import Stripe from 'https://esm.sh/stripe@14.25.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
  apiVersion: '2024-06-20',
  httpClient: Stripe.createFetchHttpClient(),
});

Deno.serve(async (req) => {
  const sig = req.headers.get('stripe-signature');
  const secret = Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '';
  if (!sig || !secret) return new Response('Missing signature', { status: 400 });
  const raw = await req.text();
  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(raw, sig, secret);
  } catch {
    return new Response('Bad signature', { status: 400 });
  }
  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  );
  const obj0: any = event.data.object;
  const isPaidEvent = event.type === 'checkout.session.completed'
    || (event.type === 'customer.subscription.updated' && ['active', 'trialing'].includes(obj0.status));
  if (isPaidEvent) {
    const obj: any = event.data.object;
    const userId = obj.metadata?.user_id;
    if (userId) {
      await admin.from('profiles').update({
        plan: 'paid',
        plan_status: obj.status || 'active',
        stripe_customer_id: typeof obj.customer === 'string' ? obj.customer : null,
        stripe_subscription_id: typeof obj.subscription === 'string' ? obj.subscription : null,
        plan_updated_at: new Date().toISOString(),
      }).eq('user_id', userId);
    }
  }
  if (event.type === 'customer.subscription.deleted') {
    const obj: any = event.data.object;
    const userId = obj.metadata?.user_id;
    if (userId) {
      await admin.from('profiles').update({
        plan: 'free', plan_status: 'cancelled', plan_updated_at: new Date().toISOString(),
      }).eq('user_id', userId);
    }
  }
  return Response.json({ received: true });
});
