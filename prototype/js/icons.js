/* Monoline optical SVG icons, semantic relic matcher & procedural optical reticle.
   Unified 1.35px round-cap stroke language (MIT-clean geometric paths, zero external CDN). */
(function (L) {
  'use strict';

  const UI_PATHS = {
    facility:
      '<path d="M12 1.6L21 6.8v10.4L12 22.4 3 17.2V6.8z" opacity=".48"/>' +
      '<path d="M12 6.2L17.4 9.3v5.4L12 17.8 6.6 14.7V9.3z"/>' +
      '<path d="M6.6 9.3L12 12.4l5.4-3.1M12 12.4v5.4"/>',
    cognition:
      '<circle cx="12" cy="12" r="8.6" opacity=".46"/>' +
      '<path d="M12 7.2L15.6 12 12 16.8 8.4 12z"/>' +
      '<circle cx="12" cy="3.4" r="1.35" class="ico__fill"/>' +
      '<circle cx="19.4" cy="7.7" r="1.2" class="ico__fill"/>' +
      '<circle cx="19.4" cy="16.3" r="1.2" class="ico__fill"/>' +
      '<circle cx="12" cy="20.6" r="1.35" class="ico__fill"/>' +
      '<circle cx="4.6" cy="16.3" r="1.2" class="ico__fill"/>' +
      '<circle cx="4.6" cy="7.7" r="1.2" class="ico__fill"/>',
    archive:
      '<path d="M6.2 2.8h8.2L19.8 8v11.8a1.6 1.6 0 0 1-1.6 1.6H6.2a1.6 1.6 0 0 1-1.6-1.6V4.4a1.6 1.6 0 0 1 1.6-1.6z"/>' +
      '<path d="M14.2 2.8v5.4h5.6" opacity=".68"/>' +
      '<path d="M8.4 12h7.2M8.4 16h5" opacity=".82"/>',
    settings:
      '<circle cx="12" cy="12" r="3.4"/>' +
      '<path d="M12 2.4v2.4M12 19.2v2.4M3.7 7.2l2.1 1.2M18.2 15.6l2.1 1.2M3.7 16.8l2.1-1.2M18.2 8.4l2.1-1.2"/>' +
      '<circle cx="12" cy="12" r="7.4" stroke-dasharray="2.6 2.8" opacity=".62"/>',
    back: '<path d="M15.4 5.4L8.6 12l6.8 6.6"/>',
    next: '<path d="M8.6 5.4L15.4 12l-6.8 6.6"/>',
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

  // Curated MIT-clean monoline SVG silhouettes (unified 1.35px stroke, zero fills except tiny glints).
  const RELIC_PATHS = {
    pudding:
      '<path d="M7.2 15.8l1.2-6.2c.3-1.4 1.7-2.4 3.6-2.4s3.3 1 3.6 2.4l1.2 6.2"/>' +
      '<path d="M7.8 11.4q2.1 1.4 4.2 0t4.2 0" opacity=".7"/>' +
      '<path d="M4.8 16.4q7.2 2.4 14.4 0"/>' +
      '<circle cx="12" cy="5.4" r="1.1"/>',
    spoon:
      '<ellipse cx="15.4" cy="8.2" rx="3.1" ry="4.1" transform="rotate(34 15.4 8.2)"/>' +
      '<path d="M13 11.4L6.4 18.8"/>',
    prism:
      '<path d="M12 3.8L19.2 12 12 20.2 4.8 12z"/>' +
      '<path d="M12 3.8L14.4 12 12 20.2M4.8 12h14.4" opacity=".52"/>',
    book:
      '<path d="M12 6.6c-2.2-1.4-5-1.5-7.4-.6v11.6c2.4-.9 5.2-.8 7.4.6"/>' +
      '<path d="M12 6.6c2.2-1.4 5-1.5 7.4-.6v11.6c-2.4-.9-5.2-.8-7.4.6V6.6z"/>',
    bell:
      '<path d="M7.2 15.6c0-4.2 1.8-8.2 4.8-8.2s4.8 4 4.8 8.2l1.4 1.6H5.8z"/>' +
      '<path d="M12 5v2.4M10.4 18.8a1.8 1.8 0 0 0 3.2 0"/>',
    shard:
      '<path d="M8.6 5.6l6.8-.8 3.6 5.4-2.2 7.2-6.8 1.6-4.8-4.4 1-6.2z"/>' +
      '<path d="M9.6 8.8l3.8 1.4-1.4 4.4" opacity=".48"/>',
    shell:
      '<path d="M12 18.6c-4.6 0-7.8-3.4-7.8-7.4 0-3.4 3.4-6 7.8-6s7.8 2.6 7.8 6c0 4-3.2 7.4-7.8 7.4z"/>' +
      '<path d="M12 5.4v13.2M8.4 6.6L11 18.4M15.6 6.6L13 18.4M5.4 9.8L10 18.2M18.6 9.8L14 18.2" opacity=".62"/>',
    mirror:
      '<ellipse cx="12" cy="11.2" rx="5.8" ry="6.8"/>' +
      '<path d="M9.4 8.6l2.4-2.4M10 12.2l4.4-4.4" opacity=".6"/>' +
      '<path d="M8.4 20h7.2"/>',
    etherSand:
      '<path d="M12 4.4q1 6.6 7.6 7.6-6.6 1-7.6 7.6-1-6.6-7.6-7.6 6.6-1 7.6-7.6z"/>' +
      '<circle cx="17.8" cy="6.6" r=".95" class="ico__fill"/>' +
      '<circle cx="6.6" cy="17.6" r=".85" class="ico__fill"/>',
    conch:
      '<path d="M14.2 18.6c-5 0-8.6-3-8.6-6.8 0-3.4 3.2-6.2 7.2-6.2 3.2 0 5.6 2.1 5.6 4.8 0 2.2-1.8 3.8-4 3.8-1.8 0-3-1.2-3-2.6 0-1.1.9-1.9 2-1.9"/>' +
      '<path d="M14.2 18.6l4.6-2.4"/>',
    slide:
      '<rect x="4.4" y="7.6" width="15.2" height="8.8" rx="1.2"/>' +
      '<circle cx="12" cy="12" r="2.2"/>' +
      '<path d="M7.2 7.6v2.2M16.8 7.6v2.2" opacity=".6"/>',
    key:
      '<circle cx="8.4" cy="12" r="3.4"/>' +
      '<path d="M11.8 12h8.2M16.4 12v3M19 12v2.2"/>',
    flask:
      '<path d="M7.2 5.4h3.6M13.2 5.4h3.6"/>' +
      '<rect x="6.4" y="5.4" width="4.8" height="13.2" rx="2.4"/>' +
      '<rect x="12.8" y="5.4" width="4.8" height="13.2" rx="2.4"/>' +
      '<path d="M6.6 12.6h4.4M13 10.6h4.4" opacity=".6"/>',
    scope:
      '<circle cx="12" cy="12" r="6.4"/>' +
      '<circle cx="12" cy="12" r="2.8" opacity=".62"/>' +
      '<path d="M12 3.8v2.2M12 18v2.2M3.8 12H6M18 12h2.2"/>',
    lamp:
      '<path d="M9.6 5h4.8M12 3.4V5M8.2 7.4h7.6l1.2 8.2H7z"/>' +
      '<path d="M8.8 15.6L10 19h4l1.2-3.4M12 10.2v2.4"/>',
    clock:
      '<circle cx="12" cy="12.4" r="6.8"/>' +
      '<path d="M12 8.6v3.8l2.8 1.8M10 3.6h4"/>',
    leaf:
      '<path d="M6.4 18.2C6.8 10.2 11.4 6 18.4 5.6c-.4 7-4.6 11.6-12 12.6z"/>' +
      '<path d="M6.4 18.2l7.6-7.6" opacity=".65"/>',
    feather:
      '<path d="M18.6 5.4c-5.4.6-9.8 4.4-12.2 12.8"/>' +
      '<path d="M8.8 14.4c4.8.4 8.6-2.8 9.8-9-5.8.6-9.4 4.2-9.8 9z"/>',
    letter:
      '<rect x="4.4" y="6.6" width="15.2" height="10.8" rx="1.4"/>' +
      '<path d="M5 7.4l7 5.2 7-5.2"/>',
    tea:
      '<path d="M5.6 10h10.2v4.6a4.4 4.4 0 0 1-4.4 4.4H10a4.4 4.4 0 0 1-4.4-4.4z"/>' +
      '<path d="M15.8 11.2h1.8a2.2 2.2 0 0 1 0 4.4h-1.8M8.8 6.4c0-1 .8-1.4.8-2.2M12.2 6.4c0-1 .8-1.4.8-2.2" opacity=".65"/>',
    bottle:
      '<path d="M10 4.2h4v3.4l2.8 3.2v7.4a1.8 1.8 0 0 1-1.8 1.8H9a1.8 1.8 0 0 1-1.8-1.8v-7.4L10 7.6z"/>' +
      '<path d="M7.6 14h8.8" opacity=".58"/>',
    compass:
      '<circle cx="12" cy="12" r="7.4"/>' +
      '<path d="M15.2 8.8l-1.8 4.6-4.6 1.8 1.8-4.6z"/>',
    flower:
      '<circle cx="12" cy="12" r="2.2"/>' +
      '<path d="M12 5.4c1.6 0 2.2 2.4 0 4.4-2.2-2-1.6-4.4 0-4.4zM18.6 12c0 1.6-2.4 2.2-4.4 0 2-2.2 4.4-1.6 4.4 0zM12 18.6c-1.6 0-2.2-2.4 0-4.4 2.2 2 1.6 4.4 0 4.4zM5.4 12c0-1.6 2.4-2.2 4.4 0-2 2.2-4.4 1.6-4.4 0z"/>',
    ticket:
      '<path d="M4.6 8.2h14.8v2.4a1.6 1.6 0 0 0 0 3.2v2.4H4.6v-2.4a1.6 1.6 0 0 0 0-3.2z"/>' +
      '<path d="M14.2 8.4v7.2" stroke-dasharray="1.6 1.8" opacity=".6"/>',
    candle:
      '<path d="M12 4.4c1.6 1.8 1.6 3.2 0 4.2-1.6-1-1.6-2.4 0-4.2z"/>' +
      '<rect x="9.4" y="10.4" width="5.2" height="9.2" rx="1"/>',
    music:
      '<path d="M10.4 17V7.4l7.6-1.8v9.6"/>' +
      '<circle cx="8.2" cy="17.2" r="2.2"/>' +
      '<circle cx="15.8" cy="15.4" r="2.2"/>',
    wave:
      '<path d="M4.2 13.4c2.4-3.6 5.2-3.6 7.6 0s5.2 3.6 8 0"/>' +
      '<path d="M4.2 17.6c2.4-2.8 5.2-2.8 7.6 0s5.2 2.8 8 0" opacity=".55"/>',
    moon:
      '<path d="M15.8 15.6a6.4 6.4 0 0 1-7.4-9.8 7.2 7.2 0 1 0 9.6 9.6c-.7.2-1.4.2-2.2.2z"/>',
    sun:
      '<circle cx="12" cy="12" r="3.6"/>' +
      '<path d="M12 4.2v2M12 17.8v2M4.2 12h2M17.8 12h2M6.5 6.5l1.4 1.4M16.1 16.1l1.4 1.4M17.5 6.5l-1.4 1.4M7.9 16.1l-1.4 1.4"/>',
    ribbon:
      '<path d="M12 11.4c-2.6-3.2-6-3-6-.4s3.4 2.8 6 .4c2.6 2.4 6 2.2 6-.4s-3.4-2.8-6 .4z"/>' +
      '<path d="M11.2 12.6L8.2 19M12.8 12.6L15.8 19"/>',
    coin:
      '<circle cx="12" cy="12" r="7"/>' +
      '<path d="M12 8.2L14.6 12 12 15.8 9.4 12z" opacity=".68"/>',
    cloud:
      '<path d="M7.2 16.2h9.4a3.2 3.2 0 0 0 .4-6.4 4.6 4.6 0 0 0-8.8-1 3 3 0 0 0-1 7.4z"/>',
  };

  // Direct mapping for preset templates in src/game/outings.ts.
  const TEMPLATE_MAP = {
    'caramel-cup': 'pudding',
    'silver-spoon': 'spoon',
    'lamp-prism': 'prism',
    'picture-leaf': 'book',
    'market-bell': 'bell',
    'sand-glass': 'shard',
    'shell-chime': 'shell',
    'tide-mirror': 'mirror',
    'ether-sand': 'etherSand',
    'ocean-shell': 'conch',
    'mimic-sample': 'slide',
    'clock-key': 'key',
    'sample-slide': 'slide',
    'twin-sample': 'flask',
    'field-scope': 'scope',
  };

  // Semantic keyword matching for future LLM-generated keepsakes.
  const SEMANTIC_RULES = [
    ['pudding', /布丁|甜品|焦糖|蛋糕|甜食|果冻|糖|pudding|caramel|sweet|cake/i],
    ['spoon', /勺|叉|餐具|器皿|银勺|spoon|fork|cutlery/i],
    ['prism', /棱镜|七色|彩虹|折光|晶棱|prism|rainbow|facet/i],
    ['book', /绘本|书|折页|画册|笔记|纸页|book|page|diary/i],
    ['bell', /铜铃|风铃|铃铛|铃|bell|chime/i],
    ['conch', /深湾螺|海螺|螺|conch|spiral/i],
    ['shell', /贝壳|贝|壳|shell/i],
    ['mirror', /水镜|镜子|倒影|镜|mirror|reflection/i],
    ['shard', /碎玻璃|玻璃|碎片|砾|石|shard|glass|pebble/i],
    ['etherSand', /以太砂|以太|星砂|星尘|微光|光尘|ether|sand|spark/i],
    ['key', /钥匙|锁|黄铜|key|lock/i],
    ['flask', /双生样本|样本缸|培育|试管|瓶|flask|vial|sample/i],
    ['slide', /玻片|样片|刻度|切片|slide|specimen/i],
    ['scope', /观天|镜片|望远|目镜|透镜|scope|lens/i],
    ['lamp', /灯|提灯|烛台|lamp|lantern/i],
    ['clock', /钟|表|怀表|时间|clock|watch/i],
    ['tea', /茶|杯|热饮|奶|tea|cup/i],
    ['bottle', /漂流瓶|水壶|瓶|bottle/i],
    ['letter', /信|明信片|笺|letter|card/i],
    ['ticket', /车票|票|船票|ticket/i],
    ['leaf', /水草|叶|海藻|枝|leaf|kelp/i],
    ['flower', /花|蕾|瓣|flower|petal/i],
    ['feather', /羽|毛|feather/i],
    ['candle', /蜡烛|烛|火|candle/i],
    ['compass', /罗盘|指南|航向|compass/i],
    ['music', /八音|歌|音|琴|笛|music|melody/i],
    ['wave', /浪|潮|海|水纹|wave|tide|sea/i],
    ['moon', /月|夜|moon/i],
    ['sun', /日|晨|太阳|暖阳|sun/i],
    ['ribbon', /丝带|缎带|发带|结|ribbon/i],
    ['coin', /硬币|币|徽章|证券|coin|token/i],
    ['cloud', /雾|云|霜|cloud|mist|fog/i],
  ];

  function wrap(inner, cls = '') {
    return `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${inner}</svg>`;
  }

  function ui(name, cls = '') {
    return wrap(UI_PATHS[name] || UI_PATHS.facility, `ico--${name} ${cls}`.trim());
  }

  function sense(kind, cls = '') {
    return wrap(SENSE_PATHS[kind] || SENSE_PATHS.all, `ico--sense-${kind} ${cls}`.trim());
  }

  function relicKey(item) {
    if (!item) return null;
    if (item.iconId && RELIC_PATHS[item.iconId]) return item.iconId;
    if (item.templateId && TEMPLATE_MAP[item.templateId]) return TEMPLATE_MAP[item.templateId];
    const hay = `${item.name || ''} ${(item.tags || []).join(' ')}`;
    for (const [key, pattern] of SEMANTIC_RULES) {
      if (pattern.test(hay)) return key;
    }
    return null;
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
