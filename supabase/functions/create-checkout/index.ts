// Stripe Checkout in test mode. Secrets: STRIPE_SECRET_KEY (test key),
// STRIPE_PRICE_ID, SITE_URL. The browser never sees the secret key.
import Stripe from 'https://esm.sh/stripe@14.25.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
  apiVersion: '2024-06-20',
  httpClient: Stripe.createFetchHttpClient(),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type' } });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const auth = req.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return new Response('Log in first', { status: 401 });
  let body: { priceId?: string; userId?: string; email?: string };
  try { body = await req.json(); } catch { return new Response('Bad JSON', { status: 400 }); }
  const priceId = body.priceId || Deno.env.get('STRIPE_PRICE_ID') || '';
  if (!priceId) return new Response('No price configured', { status: 500 });
  const tokenClient = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
    global: { headers: { Authorization: auth } },
  });
  const { data: tokenUser } = await tokenClient.auth.getUser();
  if (!tokenUser.user) return new Response('Log in first', { status: 401 });
  if (body.userId && body.userId !== tokenUser.user.id) return new Response('User mismatch', { status: 403 });
  body.userId = tokenUser.user.id;
  const userClient = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
    global: { headers: { Authorization: auth } },
  });
  const { data: ok } = await userClient.rpc('allow_action', { p_action: 'checkout', p_limit: 10, p_minutes: 60 });
  if (ok === false) return new Response('Rate limited', { status: 429 });
  const site = Deno.env.get('SITE_URL') || 'http://localhost:8000';
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    line_items: [{ price: priceId, quantity: 1 }],
    customer_email: body.email || undefined,
    metadata: { user_id: body.userId },
    subscription_data: { metadata: { user_id: body.userId } },
    success_url: `${site}/pages/plans.html?checkout=success`,
    cancel_url: `${site}/pages/plans.html?checkout=cancelled`,
  });
  return Response.json({ url: session.url });
});
