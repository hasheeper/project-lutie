import { relicKey, RELIC_PATHS } from './relic-match.js';
/* Monoline optical SVG icons, semantic relic matcher & procedural optical reticle.
   Unified 1.35px round-cap stroke language (MIT-clean geometric paths, zero external CDN). */
(function (L) {
  'use strict';

  // Primary console & HUD icons: Vector-slimmed MingCute Line (Apache-2.0) with soft optical sheath.
  let mcUid = 0;
  const MC_UI = {
    facility: 'M11.741 12.966a1 1 0 0 1-.607-.466c-.439-.76.29-1.69 1.127-1.466c.254.068.475.238.607.466c.439.76-.29 1.69-1.127 1.466m-4.187 4.277a1.2 1.2 0 0 1-.797-.796c-.266-.867.251-2.662.51-3.51c.391-1.277.925-2.739 1.863-3.721c1.022-1.07 2.891-1.704 4.289-2.089c.85-.234 2.681-.765 3.449-.15c.179.143.308.359.375.577c.266.867-.251 2.662-.51 3.509c-.391 1.277-.925 2.74-1.863 3.721c-1.018 1.067-2.872 1.696-4.265 2.082c-.768.214-2.272.617-3.051.377m1.21-2.007c1.269-.218 3.734-.907 4.649-1.823s1.605-3.38 1.823-4.649c-1.269.219-3.733.908-4.649 1.823c-.915.916-1.604 3.38-1.823 4.649m2.494 6.736c-1.75-.119-3.446-.731-4.895-1.712C1.054 16.668.538 9.075 5.166 4.701a9.8 9.8 0 0 1 3.148-1.999a10.2 10.2 0 0 1 4.428-.674c1.75.119 3.446.731 4.895 1.712c5.309 3.592 5.825 11.185 1.197 15.559a9.8 9.8 0 0 1-3.148 1.999a10.2 10.2 0 0 1-4.428.674m.116-17.947a8 8 0 0 0-4.377 1.733C2.03 9.744 3.51 17.709 9.585 19.629a8 8 0 0 0 7.418-1.387c4.967-3.985 3.487-11.951-2.588-13.871a8.1 8.1 0 0 0-3.041-.346',
    cognition: 'M15.885 11.5h1.328c.571-1.203 1.875-1.824 3.16-1.347c.403.15.765.405 1.042.734c.378.449.589 1.025.589 1.613s-.211 1.164-.589 1.613a2.5 2.5 0 0 1-1.042.734c-1.285.477-2.589-.144-3.16-1.347h-1.328c-.173.756-.527 1.366-1.002 1.968l.703.704c.325-.106.568-.176.914-.176c1.364 0 2.504 1.14 2.504 2.504c0 .588-.211 1.164-.589 1.613a2.5 2.5 0 0 1-1.467.851c-1.514.273-2.952-.924-2.952-2.464c0-.346.07-.589.176-.914l-.937-.937c-1.217.513-2.527.432-3.714-.112l-.874 1.049c.215.459.356.9.356 1.414c0 1.844-1.669 3.26-3.488 2.964a3 3 0 0 1-1.638-.841a3.03 3.03 0 0 1-.3-3.897a3.01 3.01 0 0 1 3.587-.985l.803-.963c-1.144-1.451-1.232-3.171-.476-4.818l-.875-.728c-1.857.882-3.952-.62-3.58-2.68a2.5 2.5 0 0 1 1.591-1.899c1.946-.723 3.808 1.078 3.269 3.042l.878.731c.913-.72 2.021-.972 3.163-.901l.221-.661c-.337-.288-.619-.584-.826-.984c-.843-1.629-.021-3.652 1.72-4.23a3.03 3.03 0 0 1 1.896 0a3 3 0 0 1 1.475 1.076c1.084 1.479.584 3.599-1.043 4.442c-.429.222-.852.293-1.326.331l-.22.66a4.5 4.5 0 0 1 2.051 2.841M5.836 18.016c-1.286.211-.967 2.18.328 1.968c1.286-.211.967-2.18-.328-1.968m10.573-.004c-.645.168-.449 1.091.182.976c.659-.121.425-1.134-.182-.976m-5.224-7.991a2.5 2.5 0 0 0-1.553.82c-1.524 1.714-.087 4.421 2.183 4.138a2.5 2.5 0 0 0 1.553-.82c1.524-1.714.087-4.421-2.183-4.138m8.224 1.991c-.645.168-.449 1.091.182.976c.659-.121.425-1.134-.182-.976m-14-5c-.645.168-.449 1.091.182.976c.659-.121.425-1.134-.182-.976m8.427-2.996c-1.286.211-.967 2.18.328 1.968c1.286-.211.967-2.18-.328-1.968',
    archive: 'M6.92 21.997C5.253 21.885 4.051 20.684 4 19V5a3.16 3.16 0 0 1 .536-1.709C5.092 2.471 6.025 2.029 7 2h11c.343.013.675.089.976.258c.639.358.997 1.021 1.024 1.742v13c-.037.64-.55 1.124-.722 1.729c-.282.992 1.371 2.045.429 2.978c-.194.192-.439.276-.707.293H7ZM17.416 20a3 3 0 0 1 0-2H7.05c-.557.022-1.037.411-1.037 1s.48.978 1.037 1ZM10 4H7.04c-.622.025-1.015.418-1.04 1.04v11.137A3.5 3.5 0 0 1 7.01 16H18l-.006-11.994L16 4v7c-.06.914-1.019 1.311-1.707.707L13 10.414l-1.293 1.293c-.688.604-1.647.207-1.707-.707Zm2 0v4.586c.129-.129.326-.351.5-.452a1.01 1.01 0 0 1 1 0c.174.101.371.323.5.452V4Z',
    settings: 'M12.474 8.03a3.9 3.9 0 0 1 2.02.845c3.12 2.54 1.029 7.522-2.968 7.096a3.9 3.9 0 0 1-2.02-.845c-3.12-2.54-1.029-7.522 2.968-7.096m-.747 1.991c-.43.058-.833.26-1.14.567c-1.345 1.345-.195 3.646 1.686 3.392c.43-.058.833-.26 1.14-.567c1.345-1.345.195-3.646-1.686-3.392m3.375-7.488c.414.054.809.251 1.178.429c.526.254.938.493 1.42.823c.36.246.813.538 1.046.937c.245.421.18.833.177 1.296a3.4 3.4 0 0 0 .44 1.732c.241.418.576.773.97 1.051c.605.427 1.234.519 1.474 1.309c.258.851.281 3.12-.057 3.938c-.083.2-.217.387-.379.532c-.213.189-.484.286-.728.425a3.4 3.4 0 0 0-1.28 1.247a3.4 3.4 0 0 0-.44 1.732c.002.28.053.563-.005.842a1.5 1.5 0 0 1-.269.592c-.542.707-2.515 1.821-3.384 2.023c-.803.187-1.198-.313-1.87-.623A3.3 3.3 0 0 0 12 20.503c-.482 0-.958.113-1.395.315c-.792.366-1.134.895-2.082.561c-.789-.279-1.535-.69-2.223-1.161c-.484-.331-.987-.668-1.176-1.244c-.108-.331-.049-.648-.047-.99a3.4 3.4 0 0 0-.44-1.732a3.3 3.3 0 0 0-.97-1.05c-.605-.427-1.234-.52-1.474-1.309c-.263-.868-.263-2.916 0-3.784c.067-.219.176-.404.329-.574c.232-.261.537-.368.834-.537c.42-.239.795-.556 1.083-.945a3.3 3.3 0 0 0 .623-1.667c.058-.637-.132-1.252.289-1.802c.252-.328.614-.57.949-.799c.482-.33.894-.569 1.42-.823c.396-.191.88-.442 1.347-.444c.487-.002.812.261 1.212.495A3.4 3.4 0 0 0 12 3.5c.482 0 .958-.114 1.395-.316c.581-.268 1.019-.741 1.707-.651M7.064 5.715c.119 2.215-.998 4.151-2.977 5.155a8.7 8.7 0 0 0 0 2.263c1.979 1.003 3.096 2.939 2.977 5.154c.61.468 1.248.838 1.958 1.133c1.86-1.212 4.096-1.212 5.956 0a8.6 8.6 0 0 0 1.958-1.133c-.119-2.215.998-4.15 2.977-5.154a8.7 8.7 0 0 0 0-2.263c-1.979-1.004-3.096-2.94-2.977-5.155a8.6 8.6 0 0 0-1.959-1.133c-1.859 1.212-4.095 1.212-5.954 0a8.6 8.6 0 0 0-1.959 1.133',
  };
  function mcSlim(d, erode = 0.62) {
    const id = 'mci' + (++mcUid);
    return `<defs><path id="${id}p" d="${d}"/><mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><use href="#${id}p" fill="#fff" stroke="#000" stroke-width="${erode}" stroke-linejoin="round" stroke-linecap="round"/></mask></defs><use class="mc-sheath" href="#${id}p"/><use class="mc-core" href="#${id}p" mask="url(#${id}m)"/>`;
  }
  const UI_PATHS = {
    back: '<path d="M15.4 5.4L8.6 12l6.8 6.6"/>',
    next: '<path d="M8.6 5.4L15.4 12l-6.8 6.6"/>',
    return: '<path d="M9.5 3.8 3.6 9.5l5.9 5.7M4 9.5h10.2a6.2 6.2 0 0 1 6.2 6.2v3.6"/>',
    skip: '<path d="m3.5 5.6 6.3 6.4-6.3 6.4M10.5 5.6l6.3 6.4-6.3 6.4M20 5.6v12.8"/>',
    play: '<path d="M8 5.8L18.4 12 8 18.2z"/>',
    enter:
      '<path d="M5.2 2.8h9v18.4h-9z" opacity=".52"/>' +
      '<path d="M14.2 2.8l5 1.9v14.6l-5 1.9"/>' +
      '<path d="M10.4 12h4.8"/>',
    door:
      '<path d="M6.2 21V3.4h9.6V21M3.8 21h16.4"/>' +
      '<circle cx="13.2" cy="12.2" r="1.05" class="ico__fill"/>',
    still:
      '<path d="M2.6 8.6q4.7-3.2 9.4 0t9.4 0M2.6 15.4q4.7-3.2 9.4 0t9.4 0"/>',
    mist:
      '<path d="M6 16.4h11.6a3.9 3.9 0 0 0 .5-7.8 5.6 5.6 0 0 0-10.8-1.2 3.8 3.8 0 0 0-1.3 9z"/>' +
      '<path d="M5.4 20.4h13.2" opacity=".58"/>',
    tide:
      '<path d="M12 3.4a8.6 8.6 0 1 1-7.6 12.6"/>' +
      '<path d="M12 7.6a4.4 4.4 0 1 1-3.9 6.4"/>' +
      '<circle cx="12" cy="12" r="1.35" class="ico__fill"/>',
    shield:
      '<path d="M12 2.4l7.8 3v6c0 5.2-3.3 8.8-7.8 10.6-4.5-1.8-7.8-5.4-7.8-10.6v-6z"/>',
    satellites:
      '<circle cx="12" cy="12" r="2.4"/>' +
      '<circle cx="12" cy="4.2" r="1.35"/>' +
      '<circle cx="18.8" cy="15.8" r="1.35"/>' +
      '<circle cx="5.2" cy="15.8" r="1.35"/>' +
      '<circle cx="12" cy="12" r="7.8" stroke-dasharray="2 3.4" opacity=".46"/>',
    drop:
      '<path d="M12 2.4C12 2.4 5.4 10.4 5.4 15a6.6 6.6 0 0 0 13.2 0C18.6 10.4 12 2.4 12 2.4z"/>',
    pressure:
      '<path d="M4.4 17.8a8.6 8.6 0 1 1 15.2 0"/>' +
      '<path d="M12 13.8l4.2-5"/>' +
      '<circle cx="12" cy="13.8" r="1.4" class="ico__fill"/>',
    locate:
      '<circle cx="12" cy="12" r="6.4"/>' +
      '<circle cx="12" cy="12" r="1.8" class="ico__fill"/>' +
      '<path d="M12 2.2v2.8M12 19v2.8M2.2 12h2.8M19 12h2.8"/>',
  };

  /* Bold, generous optical glyphs filling ~82% of the 24×24 viewBox (zero tiny stingy dots!). */
  const SENSE_PATHS = {
    all: '<circle cx="12" cy="12" r="9.2"/>',
    touch: '<path d="M12 2.4L21.6 12 12 21.6 2.4 12z"/>',
    light: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.2" class="ico__fill"/>',
    taste: '<path d="M12 2.8L21.4 20H2.6z"/>',
    sound: '<path d="M2.6 8.8q4.7-4.2 9.4 0t9.4 0M2.6 15.6q4.7-4.2 9.4 0t9.4 0"/>',
    ether: '<path d="M12 2q1.4 8.6 10 10-8.6 1.4-10 10-1.4-8.6-10-10 8.6-1.4 10-10z"/>',
  };

  function wrap(inner, cls = '') {
    return `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${inner}</svg>`;
  }

  function ui(name, cls = '') {
    if (MC_UI[name]) return wrap(mcSlim(MC_UI[name]), `ico--${name} ${cls}`.trim());
    return wrap(UI_PATHS[name] || mcSlim(MC_UI.facility), `ico--${name} ${cls}`.trim());
  }

  function sense(kind, cls = '') {
    return wrap(SENSE_PATHS[kind] || SENSE_PATHS.all, `ico--sense-${kind} ${cls}`.trim());
  }

  function forItem(item, cls = '') {
    const key = relicKey(item);
    if (key) return wrap(RELIC_PATHS[key], `ico--relic ico--${key} ${cls}`.trim());
    return sense(item?.kind || 'touch', `ico--relic ${cls}`.trim());
  }

  function hashSeed(str) {
    let h = 2166136261;
    const s = String(str || 'lutie');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % 360;
  }

  /**
   * Procedural optical astrolabe reticle (matches 03-archive-relics.png).
   * Zero image assets; deterministically varies orbital bead angles per seed.
   */
  function reticle(centerSvg, opts = {}) {
    const deg = hashSeed(opts.seed || 'lutie');
    const a1 = ((deg * 1.3) % 360) * (Math.PI / 180);
    const a2 = (((deg * 1.3) + 138) % 360) * (Math.PI / 180);
    const a3 = (((deg * 1.3) + 252) % 360) * (Math.PI / 180);
    const p = (r, a) => [100 + Math.cos(a) * r, 100 + Math.sin(a) * r];
    const [b1x, b1y] = p(84, a1);
    const [b2x, b2y] = p(64, a2);
    const [b3x, b3y] = p(84, a3);

    let ticks = '';
    const divisions = opts.partialScale ? 45 : 36;
    for (let i = 0; i < divisions; i++) {
      const ang = ((opts.partialScale ? -42 + 6 * i : i * 10) * Math.PI) / 180;
      const major = i % 9 === 0;
      const r0 = opts.partialScale ? (i % 5 === 0 ? 57 : i % 2 === 0 ? 60 : 63) : major ? 58 : 61;
      const r1 = 66;
      ticks += `M${(100 + Math.cos(ang) * r0).toFixed(1)} ${(100 + Math.sin(ang) * r0).toFixed(1)}` +
        `L${(100 + Math.cos(ang) * r1).toFixed(1)} ${(100 + Math.sin(ang) * r1).toFixed(1)}`;
    }

    const tone = opts.tone || 'cyan';
    return (
      `<div class="console-reticle console-reticle--${tone}">` +
      '<svg class="console-reticle__dial" viewBox="0 0 200 200" aria-hidden="true">' +
      '<circle class="reticle__outer" cx="100" cy="100" r="84"/>' +
      '<path class="reticle__cross" d="M100 6v14M100 180v14M6 100h14M180 100h14"/>' +
      `<g class="reticle__spin" style="--spin-offset:${deg}deg">` +
      '<circle class="reticle__mid" cx="100" cy="100" r="64"/>' +
      `<path class="reticle__ticks" d="${ticks}"/>` +
      `<circle class="reticle__bead" cx="${b1x.toFixed(1)}" cy="${b1y.toFixed(1)}" r="2.2"/>` +
      `<circle class="reticle__bead reticle__bead--dim" cx="${b2x.toFixed(1)}" cy="${b2y.toFixed(1)}" r="1.6"/>` +
      `<circle class="reticle__bead reticle__bead--dim" cx="${b3x.toFixed(1)}" cy="${b3y.toFixed(1)}" r="1.5"/>` +
      '</g>' +
      '<circle class="reticle__inner" cx="100" cy="100" r="36"/>' +
      '</svg>' +
      `<div class="console-reticle__core">${centerSvg}</div>` +
      '</div>'
    );
  }

  L.Icons = {
    ui,
    sense,
    forItem,
    relicKey,
    reticle,
    RELIC_KEYS: Object.keys(RELIC_PATHS),
  };
})(window.Lutie);
