// ═══════════════════════════════════════════
//  js/supabase.js  — load in <head> on every page
// ═══════════════════════════════════════════

const SUPABASE_URL = 'https://rwhnfzoiersajyqkcnxs.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ3aG5mem9pZXJzYWp5cWtjbnhzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkxNTcxOTYsImV4cCI6MjA5NDczMzE5Nn0.PFiMT4h_REyKY2ui39nftODaLqFY8o12pjH0SwU1Vi8';

window.SUPABASE_URL = SUPABASE_URL;
window.SUPABASE_KEY = SUPABASE_KEY;

// Create shared client used by main.js and all page scripts
if (typeof supabase === 'undefined') {
  console.error('Supabase CDN failed to load — window._supabase will be unavailable');
} else {
  window._supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}

