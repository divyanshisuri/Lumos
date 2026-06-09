// ═══════════════════════════════════════════
//  js/auth.js
//  Add to <head> of any page requiring login
// ═══════════════════════════════════════════
// Supabase must be loaded before this via CDN tag
// Each protected page needs these two script tags in <head>:
//
//   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
//   <script src="../js/supabase.js"></script>
//   <script src="../js/auth.js"></script>

(async function () {
  // Wait for supabase to be available
  if (typeof supabase === 'undefined') return;
  const { createClient } = supabase;
  const sb = createClient(window.SUPABASE_URL, window.SUPABASE_KEY);
  const { data } = await sb.auth.getSession();
  if (!data.session) {
    sessionStorage.setItem('sk_redirect', window.location.href);
    window.location.replace('../pages/login.html');
    return;
  }

  const user = data.session.user;

  // ── FIRST LOGIN DETECTION ──
  const returningKey = `sk_returning_${user.id}`;
  const isFirstLogin = !localStorage.getItem(returningKey);
  if (isFirstLogin) {
    localStorage.setItem(returningKey, 'true');
    localStorage.setItem('sk_first_login', 'true');
  }

  // Store for nav display
  localStorage.setItem('sk_user', JSON.stringify({
    name:     user.user_metadata?.name || 'Student',
    email:    user.email,
    role:     user.user_metadata?.role || 'student',
    loggedIn: true
  }));

  // Expose sb globally so the page can use it
  window._sb = sb;
  window._user = user;
})();