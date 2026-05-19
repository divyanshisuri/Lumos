// ═══════════════════════════════════════════
//  js/supabase.js
//  Paste YOUR details from supabase.com/dashboard
// ═══════════════════════════════════════════

const SUPABASE_URL = 'https://rwhnfzoiersajyqkcnxs.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ3aG5mem9pZXJzYWp5cWtjbnhzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkxNTcxOTYsImV4cCI6MjA5NDczMzE5Nn0.PFiMT4h_REyKY2ui39nftODaLqFY8o12pjH0SwU1Vi8';

// Load Supabase from CDN — no npm needed
// This file just holds config. The client is
// created per-page after the CDN script loads.
window.SUPABASE_URL = SUPABASE_URL;
window.SUPABASE_KEY = SUPABASE_KEY;