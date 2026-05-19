// ═══════════════════════════════════════════
//  garden.js — SVG botanical hero (no emojis)
// ═══════════════════════════════════════════

const botanicals = [
  {
    label: 'Maths',
    color: '#4a7c59',
    svg: `<svg viewBox="0 0 80 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- stem -->
      <path d="M40 115 C40 115 38 80 40 50" stroke="#5c7a5c" stroke-width="2.5" stroke-linecap="round"/>
      <!-- leaves -->
      <path d="M40 85 C30 75 15 78 18 65 C25 68 35 72 40 85Z" fill="#7a9e7e" opacity="0.85"/>
      <path d="M40 70 C50 60 65 63 62 50 C55 53 45 57 40 70Z" fill="#5c7a5c" opacity="0.8"/>
      <!-- flower head -->
      <circle cx="40" cy="36" r="10" fill="#c9a84c" opacity="0.9"/>
      <ellipse cx="40" cy="18" rx="7" ry="12" fill="#e8d5c4" opacity="0.9"/>
      <ellipse cx="40" cy="18" rx="7" ry="12" fill="#e8d5c4" opacity="0.9" transform="rotate(45 40 36)"/>
      <ellipse cx="40" cy="18" rx="7" ry="12" fill="#ddc8b0" opacity="0.85" transform="rotate(90 40 36)"/>
      <ellipse cx="40" cy="18" rx="7" ry="12" fill="#e8d5c4" opacity="0.9" transform="rotate(135 40 36)"/>
      <ellipse cx="40" cy="18" rx="7" ry="12" fill="#ddc8b0" opacity="0.85" transform="rotate(180 40 36)"/>
      <ellipse cx="40" cy="18" rx="7" ry="12" fill="#e8d5c4" opacity="0.9" transform="rotate(225 40 36)"/>
      <ellipse cx="40" cy="18" rx="7" ry="12" fill="#ddc8b0" opacity="0.85" transform="rotate(270 40 36)"/>
      <ellipse cx="40" cy="18" rx="7" ry="12" fill="#e8d5c4" opacity="0.9" transform="rotate(315 40 36)"/>
      <circle cx="40" cy="36" r="9" fill="#c9a84c"/>
      <circle cx="40" cy="36" r="5" fill="#b8963e"/>
    </svg>`
  },
  {
    label: 'Reading',
    color: '#2c4a35',
    svg: `<svg viewBox="0 0 80 130" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- stem -->
      <path d="M40 125 C40 125 39 90 40 55" stroke="#4a7c59" stroke-width="2.5" stroke-linecap="round"/>
      <!-- large leaves -->
      <path d="M40 100 C25 88 8 92 10 76 C20 80 33 86 40 100Z" fill="#7a9e7e"/>
      <path d="M40 80 C55 68 72 72 70 56 C60 60 47 66 40 80Z" fill="#5c7a5c"/>
      <path d="M40 60 C28 50 14 54 16 40 C24 44 35 50 40 60Z" fill="#7a9e7e" opacity="0.7"/>
      <!-- tulip bud -->
      <path d="M28 40 C28 25 34 18 40 16 C46 18 52 25 52 40 C52 48 46 54 40 54 C34 54 28 48 28 40Z" fill="#8b6f47" opacity="0.85"/>
      <path d="M33 38 C33 26 37 20 40 18 C40 18 40 54 40 54 C36 54 33 47 33 38Z" fill="#a0845c" opacity="0.6"/>
      <path d="M40 16 C40 16 38 8 40 4 C42 8 40 16 40 16Z" fill="#5c7a5c"/>
      <path d="M40 12 C40 12 34 6 32 2 C36 4 40 12 40 12Z" fill="#7a9e7e"/>
      <path d="M40 12 C40 12 46 6 48 2 C44 4 40 12 40 12Z" fill="#7a9e7e"/>
    </svg>`
  },
  {
    label: 'Writing',
    color: '#4a7c59',
    svg: `<svg viewBox="0 0 80 130" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- stem with gentle curve -->
      <path d="M40 125 C40 125 38 95 42 65 C44 50 40 35 40 25" stroke="#5c7a5c" stroke-width="2.5" stroke-linecap="round"/>
      <!-- leaves -->
      <path d="M42 95 C32 82 16 86 18 70 C28 74 38 80 42 95Z" fill="#7a9e7e" opacity="0.9"/>
      <path d="M41 72 C53 62 68 65 65 50 C56 54 44 60 41 72Z" fill="#5c7a5c"/>
      <!-- lavender style flower -->
      <ellipse cx="40" cy="20" rx="5" ry="14" fill="#c4b5d4" opacity="0.7"/>
      <ellipse cx="32" cy="24" rx="4" ry="10" fill="#b8a8cc" opacity="0.65"/>
      <ellipse cx="48" cy="24" rx="4" ry="10" fill="#b8a8cc" opacity="0.65"/>
      <ellipse cx="36" cy="14" rx="3.5" ry="8" fill="#cfc0de" opacity="0.6"/>
      <ellipse cx="44" cy="14" rx="3.5" ry="8" fill="#cfc0de" opacity="0.6"/>
      <!-- small dots on flower -->
      <circle cx="40" cy="10" r="2" fill="#9b8aac" opacity="0.7"/>
      <circle cx="35" cy="16" r="1.5" fill="#9b8aac" opacity="0.6"/>
      <circle cx="45" cy="16" r="1.5" fill="#9b8aac" opacity="0.6"/>
    </svg>`
  },
  {
    label: 'Reasoning',
    color: '#2c4a35',
    svg: `<svg viewBox="0 0 80 130" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- stem -->
      <path d="M40 125 C40 125 40 85 40 50" stroke="#4a7c59" stroke-width="2.5" stroke-linecap="round"/>
      <!-- leaves -->
      <path d="M40 90 C28 78 12 82 14 66 C24 70 36 76 40 90Z" fill="#7a9e7e"/>
      <path d="M40 68 C52 56 68 60 66 44 C56 48 44 54 40 68Z" fill="#5c7a5c"/>
      <!-- poppy style flower -->
      <ellipse cx="40" cy="28" rx="13" ry="9" fill="#c17f6b" opacity="0.85"/>
      <ellipse cx="40" cy="28" rx="13" ry="9" fill="#c17f6b" opacity="0.85" transform="rotate(60 40 28)"/>
      <ellipse cx="40" cy="28" rx="13" ry="9" fill="#b8735f" opacity="0.8" transform="rotate(120 40 28)"/>
      <circle cx="40" cy="28" r="7" fill="#2c4a35"/>
      <circle cx="40" cy="28" r="4" fill="#1a2e20"/>
      <!-- pollen dots -->
      <circle cx="37" cy="25" r="1" fill="#c9a84c" opacity="0.8"/>
      <circle cx="43" cy="25" r="1" fill="#c9a84c" opacity="0.8"/>
      <circle cx="40" cy="22" r="1" fill="#c9a84c" opacity="0.8"/>
      <circle cx="37" cy="31" r="1" fill="#c9a84c" opacity="0.7"/>
      <circle cx="43" cy="31" r="1" fill="#c9a84c" opacity="0.7"/>
    </svg>`
  },
  {
    label: 'Science',
    color: '#4a7c59',
    svg: `<svg viewBox="0 0 80 130" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- stem -->
      <path d="M40 125 C40 125 38 88 40 55" stroke="#5c7a5c" stroke-width="2.5" stroke-linecap="round"/>
      <!-- large botanical leaves -->
      <path d="M40 100 C24 86 6 90 8 72 C20 76 34 82 40 100Z" fill="#7a9e7e"/>
      <path d="M40 78 C56 65 74 68 71 52 C60 56 46 63 40 78Z" fill="#5c7a5c"/>
      <!-- allium / round flower -->
      <circle cx="40" cy="28" r="20" fill="none" stroke="#9b8aac" stroke-width="0.5" opacity="0.3"/>
      <circle cx="40" cy="12" r="3" fill="#b8a8cc" opacity="0.8"/>
      <circle cx="51" cy="16" r="3" fill="#b8a8cc" opacity="0.8"/>
      <circle cx="57" cy="27" r="3" fill="#b8a8cc" opacity="0.75"/>
      <circle cx="52" cy="38" r="3" fill="#b8a8cc" opacity="0.8"/>
      <circle cx="40" cy="44" r="3" fill="#b8a8cc" opacity="0.75"/>
      <circle cx="28" cy="38" r="3" fill="#b8a8cc" opacity="0.8"/>
      <circle cx="23" cy="27" r="3" fill="#b8a8cc" opacity="0.75"/>
      <circle cx="29" cy="16" r="3" fill="#b8a8cc" opacity="0.8"/>
      <!-- inner ring -->
      <circle cx="46" cy="19" r="2" fill="#cfc0de" opacity="0.7"/>
      <circle cx="52" cy="33" r="2" fill="#cfc0de" opacity="0.7"/>
      <circle cx="34" cy="42" r="2" fill="#cfc0de" opacity="0.7"/>
      <circle cx="28" cy="22" r="2" fill="#cfc0de" opacity="0.7"/>
      <!-- centre -->
      <circle cx="40" cy="28" r="5" fill="#7a9e7e" opacity="0.6"/>
    </svg>`
  }
];

function renderHeroGarden() {
  const garden = document.getElementById('heroGarden');
  if (!garden) return;

  garden.style.cssText = `
    position: relative;
    width: 100%;
    min-height: 420px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 0;
  `;

  // ground
  const ground = document.createElement('div');
  ground.style.cssText = `
    position: absolute; bottom: 0; left: 0; right: 0; height: 80px;
    background: linear-gradient(to bottom, #d4e6d4, #c2d9c2);
    border-radius: 20px;
  `;
  garden.appendChild(ground);

  // subtle ground texture lines
  const texture = document.createElement('div');
  texture.style.cssText = `
    position: absolute; bottom: 0; left: 0; right: 0; height: 80px;
    border-radius: 20px; overflow: hidden; opacity: 0.3;
  `;
  texture.innerHTML = `<svg width="100%" height="80" xmlns="http://www.w3.org/2000/svg">
    <path d="M0 40 Q100 30 200 40 T400 40 T600 40" stroke="#4a7c59" stroke-width="1" fill="none" opacity="0.4"/>
    <path d="M0 55 Q150 45 300 55 T600 55" stroke="#4a7c59" stroke-width="1" fill="none" opacity="0.3"/>
  </svg>`;
  garden.appendChild(texture);

  botanicals.forEach((plant, i) => {
    const wrap = document.createElement('div');
    const heights = [140, 120, 155, 130, 145];
    const delays  = [0, 0.15, 0.3, 0.45, 0.6];

    wrap.style.cssText = `
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      flex: 1;
      max-width: 100px;
      cursor: pointer;
      animation: bloomIn 0.7s cubic-bezier(0.34,1.56,0.64,1) ${delays[i]}s both;
      transform-origin: bottom center;
    `;

    wrap.innerHTML = `
      <div style="
        width: 70px;
        height: ${heights[i]}px;
        filter: drop-shadow(0 8px 16px rgba(44,74,53,0.18));
        transition: transform 0.3s cubic-bezier(0.34,1.56,0.64,1);
      ">${plant.svg}</div>
      <span style="
        font-family: 'Inter', sans-serif;
        font-size: .7rem;
        font-weight: 500;
        color: ${plant.color};
        letter-spacing: 0.5px;
        margin-top: 8px;
        background: rgba(247,244,239,0.9);
        padding: 3px 10px;
        border-radius: 50px;
        border: 1px solid rgba(44,74,53,0.12);
        position: relative;
        z-index: 1;
      ">${plant.label}</span>
    `;

    wrap.addEventListener('mouseenter', () => {
      wrap.querySelector('div').style.transform = 'translateY(-10px) scale(1.05)';
    });
    wrap.addEventListener('mouseleave', () => {
      wrap.querySelector('div').style.transform = 'translateY(0) scale(1)';
    });
    wrap.addEventListener('click', () => {
      window.location.href = 'pages/practice.html';
    });

    garden.appendChild(wrap);
  });

  // inject bloom keyframe
  if (!document.getElementById('bloomStyle')) {
    const s = document.createElement('style');
    s.id = 'bloomStyle';
    s.textContent = `
      @keyframes bloomIn {
        0%   { opacity: 0; transform: scaleY(0.2) translateY(20px); }
        100% { opacity: 1; transform: scaleY(1) translateY(0); }
      }
      @keyframes gentleSway {
        0%, 100% { transform: rotate(-1.5deg); }
        50%       { transform: rotate(1.5deg); }
      }
    `;
    document.head.appendChild(s);
  }
}

document.addEventListener('DOMContentLoaded', renderHeroGarden);