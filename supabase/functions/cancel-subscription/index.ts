// Cancel a practice plan at period end. Secrets: STRIPE_SECRET_KEY (test key),
// SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (server only).
import Stripe from 'https://esm.sh/stripe@14.25.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
  apiVersion: '2024-06-20',
  httpClient: Stripe.createFetchHttpClient(),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type' } });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
    global: { headers: { Authorization: req.headers.get('Authorization') || '' } },
  });
  const { data: userData } = await userClient.auth.getUser();
  if (!userData.user) return new Response('Log in first', { status: 401 });
  const { data: ok } = await userClient.rpc('allow_action', {
    p_action: 'cancel_plan', p_limit: 5, p_minutes: 60,
  });
  if (ok === false) return new Response('Rate limited', { status: 429 });
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
  const { data: prof } = await admin
    .from('profiles')
    .select('stripe_subscription_id')
    .eq('user_id', userData.user.id)
    .maybeSingle();
  if (!prof?.stripe_subscription_id) {
    return Response.json({ cancelled: false, reason: 'no_active_subscription' });
  }
  await stripe.subscriptions.update(prof.stripe_subscription_id, {
    cancel_at_period_end: true,
  });
  await admin.from('profiles').update({
    plan_status: 'cancelling', plan_updated_at: new Date().toISOString(),
  }).eq('user_id', userData.user.id);
  return Response.json({ cancelled: true, at_period_end: true });
});
