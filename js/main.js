// ═══════════════════════════════════════════
//  SMARTKART — main.js
//  Global nav, transitions, localStorage XP
// ═══════════════════════════════════════════

// ── THEME / FONT / MOTION: apply immediately on every page load ──
(function() {
  const theme = localStorage.getItem('sk-theme') || 'light';
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
  document.documentElement.classList.toggle('theme-dark', isDark);
  document.documentElement.classList.toggle('theme-light', !isDark);

  const fs = localStorage.getItem('sk-fontsize') || 'medium';
  document.documentElement.classList.add('fontsize-' + fs);

  if (localStorage.getItem('sk-reducemotion') === 'true') {
    document.documentElement.classList.add('reduce-motion');
  }
})();

// ── MOBILE MENU ──
function toggleMenu() {
  const nav = document.querySelector('.nav-links');
  nav.classList.toggle('open');
}

// Close menu when clicking outside
document.addEventListener('click', (e) => {
  const nav = document.querySelector('.nav-links');
  const hamburger = document.querySelector('.hamburger');
  if (nav && hamburger && !nav.contains(e.target) && !hamburger.contains(e.target)) {
    nav.classList.remove('open');
  }
});

// ── PAGE TRANSITION ──
document.addEventListener('DOMContentLoaded', () => {
  document.body.style.opacity = '0';
  document.body.style.transform = 'translateY(10px)';
  document.body.style.transition = 'opacity .4s ease, transform .4s ease';
  requestAnimationFrame(() => {
    document.body.style.opacity = '1';
    document.body.style.transform = 'translateY(0)';
  });
});

// Fade out on link click
document.addEventListener('click', (e) => {
  const link = e.target.closest('a');
  if (
    link &&
    link.href &&
    !link.href.startsWith('javascript') &&
    !link.href.includes('#') &&
    link.target !== '_blank' &&
    link.origin === location.origin
  ) {
    e.preventDefault();
    document.body.style.opacity = '0';
    document.body.style.transform = 'translateY(-6px)';
    setTimeout(() => { window.location.href = link.href; }, 180);
  }
});

// ── SCROLL ANIMATIONS ──
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.style.opacity = '1';
      e.target.style.transform = 'translateY(0)';
      observer.unobserve(e.target);
    }
  });
}, { threshold: 0.08 });

document.querySelectorAll(
  '.feature-card, .price-card, .subject-pill, .book-card, .section-card, .h-stat'
).forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(24px)';
  el.style.transition = 'opacity .5s ease, transform .5s ease';
  observer.observe(el);
});

// ── BACK TO TOP ──
const topBtn = document.createElement('button');
topBtn.id = 'backToTop';
topBtn.textContent = '↑'; topBtn.setAttribute('aria-label','Back to top');
topBtn.title = 'Back to top';
topBtn.style.cssText = `
  position: fixed; bottom: 28px; right: 28px;
  width: 48px; height: 48px; border-radius: 50%;
  background: #2d6a4f; color: white; border: none;
  font-size: 1.3rem; cursor: pointer; z-index: 300;
  box-shadow: 0 4px 16px rgba(0,0,0,0.18);
  opacity: 0; transform: translateY(20px);
  transition: opacity .3s, transform .3s;
  display: flex; align-items: center; justify-content: center;
`;
document.body.appendChild(topBtn);
topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

window.addEventListener('scroll', () => {
  if (window.scrollY > 300) {
    topBtn.style.opacity = '1';
    topBtn.style.transform = 'translateY(0)';
  } else {
    topBtn.style.opacity = '0';
    topBtn.style.transform = 'translateY(20px)';
  }
});

// ── NAVBAR: AUTH STATE ──
document.addEventListener('DOMContentLoaded', async function() {
  const navBtn = document.getElementById('navAuthBtn');
  if (!navBtn) return;

  if (!window._supabase) {
    console.error('window._supabase is undefined — supabase.js may not have loaded');
    return;
  }

  try {
    const { data: { session } } = await window._supabase.auth.getSession();
    if (session?.user) {
      const meta = session.user.user_metadata;
      const name = meta?.full_name || meta?.name || session.user.email.split('@')[0];
      const firstName = name.split(' ')[0];
      navBtn.outerHTML = `<li style="display:flex;align-items:center;gap:12px;list-style:none;">
 <a href="/pages/profile.html" style="color:#1e2d1a;font-weight:600;text-decoration:none;"> ${firstName}</a>
 <a href="#" id="logoutBtn" style="font-size:.82rem;color:#999;text-decoration:none;">Log out</a>
 </li>`;
      document.getElementById('logoutBtn')?.addEventListener('click', async (e) => {
        e.preventDefault();
        await window._supabase.auth.signOut();
        window.location.href = '/index.html';
      });
    }
  } catch(e) {
    console.error('Auth check failed', e);
  }
});

// ── NAVBAR: ACTIVE PAGE ──
document.addEventListener('DOMContentLoaded', function() {
  const path = window.location.pathname;
  document.querySelectorAll('.nav-links a:not(.btn-nav)').forEach(a => {
    const href = a.getAttribute('href') || '';
    if (!href || href === '#') return;
    const isHome = href === '/index.html' && (path === '/' || path === '/index.html');
    const isMatch = path === href || path.endsWith(href);
    if (isHome || isMatch) {
      a.style.color = '#c9a96e';
      a.style.fontWeight = '700';
    }
  });
});

// ══════════════════════════════════════════════
//  GLOBAL XP STORE  (shared across all pages)
// ══════════════════════════════════════════════
const SK = {
  save(data) {
    try { localStorage.setItem('smartkart_data', JSON.stringify(data)); } catch(e) {}
  },
  load() {
    try {
      const raw = localStorage.getItem('smartkart_data');
      return raw ? JSON.parse(raw) : null;
    } catch(e) { return null; }
  },
  default() {
    return {
      xp: 0, streak: 0, correct: 0, wrong: 0,
      plantsGrown: 0, plantLevel: 0, waterPct: 0,
      lastSeen: new Date().toDateString(),
      subjects: { maths:0, reading:0, reasoning:0, writing:0, vocabulary:0, science:0 },
      streakDays: [],
      totalSessions: 0
    };
  },
  get() {
    return this.load() || this.default();
  },
  update(patch) {
    const d = this.get();
    Object.assign(d, patch);
    this.save(d);
    return d;
  }
};

// Expose globally
window.SK = SK;

