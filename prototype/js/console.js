import { game } from './runtime/browser/run.js';
import { finishWebStep } from './runtime/game/state.js';
import { instituteYear } from './runtime/game/outings.js';
import { matchingSeeds, readyBud } from './runtime/game/web-engine.js';

/* LUTIE OS — Pure Unified Curved-Glass Console Framework (Stage 1: Frame Only).
   Builds ONLY the cohesive cockpit glass backplane, integrated wave-crest 3-tab bar,
   3D-tilted curved side-wing shells, and clean mode routing — zero bloated business HTML. */
(function (L) {
  'use strict';

  const CONSOLE_MODES = new Set(['map', 'web', 'archive']);
  const TABS = [
    { key: 'map', icon: 'facility', zh: '空间调度', en: 'FACILITY' },
    { key: 'web', icon: 'cognition', zh: '认知概念网', en: 'COGNITION' },
    { key: 'archive', icon: 'archive', zh: '信物与档案', en: 'ARCHIVE' },
  ];
  const pad2 = (n) => String(n).padStart(2, '0');

  let stage = null;
  let backplaneEl = null;
  let consoleEl = null;
  let sliceEl = null;
  let cachedPort = null;
  let webClipPath = '';
  let nextSliceBtn = null;
  let leftWingEl = null;
  let rightWingEl = null;
  let leftWingFrost = null;
  let rightWingFrost = null;
  let leftWingCanvasSlot = null;
  let rightWingCanvasSlot = null;
  let leftWingBody = null;
  let mapRightBody = null;
  let archiveRightBody = null;
  let tabEls = {};
  let mapEntry = null;
  let webEntry = null;
  let archiveEntry = null;
  let lastMode = 'observe';
  let morphTimer = 0;
  const wingCache = new Map();

  /* ── Superellipse-Conforming Organic Curved Glass Backplane + Sculpted Recessed Bays ─── */

  function hullArc(pts, yRightStart, yLeftEnd) {
    const rightDown = [];
    const bottomAndLeftUp = [];
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p.x >= cx && p.y >= yRightStart) rightDown.push(p);
      else if (p.x < cx && p.y >= yLeftEnd) bottomAndLeftUp.push(p);
    }
    rightDown.sort((a, b) => a.y - b.y);
    bottomAndLeftUp.sort((a, b) => b.y - a.y);
    const all = [...rightDown, ...bottomAndLeftUp];
    return all.filter((_, idx) => idx === 0 || idx === all.length - 1 || idx % 2 === 0);
  }

  /** Rounded concave well path (recessed glass bay / "凹槽"). */
  function roundedBay(x0, y0, x1, y1, r, bowX = 6, bowY = 8) {
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    const f = (n) => n.toFixed(1);
    return [
      `M ${f(x0 + r)} ${f(y0)}`,
      `Q ${f(mx)} ${f(y0 - bowY * 0.45)} ${f(x1 - r)} ${f(y0)}`,
      `Q ${f(x1)} ${f(y0)} ${f(x1)} ${f(y0 + r)}`,
      `Q ${f(x1 + bowX)} ${f(my)} ${f(x1)} ${f(y1 - r)}`,
      `Q ${f(x1)} ${f(y1)} ${f(x1 - r)} ${f(y1)}`,
      `Q ${f(mx)} ${f(y1 + bowY)} ${f(x0 + r)} ${f(y1)}`,
      `Q ${f(x0)} ${f(y1)} ${f(x0)} ${f(y1 - r)}`,
      `Q ${f(x0 - bowX)} ${f(my)} ${f(x0)} ${f(y0 + r)}`,
      `Q ${f(x0)} ${f(y0)} ${f(x0 + r)} ${f(y0)}`,
      'Z',
    ].join(' ');
  }

  function backplanePaths(port) {
    const W = port.width;
    const cx = W / 2;

    // Calibrated directly to refs/in-game/console/01..03:
    //  - 3 large, breathable tabs (242×58, gap 28 → total width 782px, x = 519..1301) at y = 82..140
    //  - Outer crest hugs tightly (4px) above the tabs (yCrest = 78) and turns directly off the pill shoulders
    //  - Shallow, ultra-silky 34px ripple down to 100% mirror-symmetric shoulders at yShelf = 112
    //    (passing gracefully across the mid-height of the tabs & clearing VitalsVesicle at scale 0.84!)
    const crestHalf = 384;      // hugs right off the outer rounded shoulders of tab 1 & tab 3 (zero dead ears!)
    const crestL = cx - crestHalf;
    const crestR = cx + crestHalf;
    const yCrest = 76;          // tight 6px glass cushion over top of tabs (y = 82)
    const yShelf = 112;         // ONLY 36px shallow liquid ripple — 100% symmetric Left & Right!
    const dropSpan = 104;       // silky horizontal inflection matching concept art's exact neck curvature

    const outerHull = hullArc(port.inner(10), 206, 206);
    const innerHull = hullArc(port.inner(26), 216, 216);

    const f = (n) => n.toFixed(1);
    const poly = (arr) => arr.map((p) => `L ${f(p.x)} ${f(p.y)}`).join(' ');

    const oR = outerHull[0];
    const oL = outerHull[outerHull.length - 1];

    const outer = [
      `M ${f(crestL)} ${yCrest}`,
      `Q ${f(cx)} ${yCrest - 3.5} ${f(crestR)} ${yCrest}`,
      // Right shallow liquid ripple descending gently by 36px from pill shoulder to right shelf
      `C ${f(crestR + dropSpan * 0.56)} ${yCrest}, ${f(crestR + dropSpan * 0.44)} ${yShelf}, ${f(crestR + dropSpan)} ${yShelf}`,
      // Upper-right rounded shoulder flowing smoothly into right hull superellipse
      `C ${f(oR.x - 110)} ${yShelf}, ${f(oR.x - 16)} ${yShelf + 14}, ${f(oR.x)} ${f(oR.y)}`,
      poly(outerHull.slice(1)),
      // Exact mirror-symmetric upper-left rounded shoulder flowing smoothly out of left hull superellipse
      `C ${f(oL.x + 16)} ${yShelf + 14}, ${f(oL.x + 110)} ${yShelf}, ${f(crestL - dropSpan)} ${yShelf}`,
      // Exact mirror-symmetric left shallow liquid ripple rising gently by 36px to pill shoulder
      `C ${f(crestL - dropSpan * 0.44)} ${yShelf}, ${f(crestL - dropSpan * 0.56)} ${yCrest}, ${f(crestL)} ${yCrest}`,
      'Z',
    ].join(' ');

    // Full-panorama inner optical bevel (used in Concept Web — hugs tightly 8px below tabs at y = 148).
    const iR = innerHull[0];
    const iL = innerHull[innerHull.length - 1];
    const yInnerCenter = 148;   // tight 8px below tabs (tabs end at y = 140 — ZERO fat chin!)
    const yInnerSide = 142;

    const webInner = [
      `M ${f(crestL + 14)} ${yInnerCenter}`,
      `Q ${f(cx)} ${yInnerCenter - 3} ${f(crestR - 14)} ${yInnerCenter}`,
      `C ${f(crestR + 62)} ${yInnerCenter}, ${f(crestR + 82)} ${yInnerSide}, ${f(crestR + 144)} ${yInnerSide}`,
      `C ${f(iR.x - 94)} ${yInnerSide}, ${f(iR.x - 14)} ${yInnerSide + 14}, ${f(iR.x)} ${f(iR.y)}`,
      poly(innerHull.slice(1)),
      `C ${f(iL.x + 14)} ${yInnerSide + 14}, ${f(iL.x + 94)} ${yInnerSide}, ${f(crestL - 144)} ${yInnerSide}`,
      `C ${f(crestL - 82)} ${yInnerSide}, ${f(crestL - 62)} ${yInnerCenter}, ${f(crestL + 14)} ${yInnerCenter}`,
      'Z',
    ].join(' ');

    // Sculpted central recessed bay ("凹槽") for MAP:
    // Generous rounded corners tuck gracefully behind the flared organic lobes of Left & Right 3D Wings
    // (foreground wings softly diffuse the overlapped bay contour via selective frosted blur!).
    const mapBay = roundedBay(344, 152, W - 370, 882, 56, 8, 12);

    const midBot = outerHull[Math.floor(outerHull.length / 2)];
    const botY = midBot ? midBot.y - 3 : 938;

    return {
      outer, webInner, mapBay,
      crestL, crestR, yCrest, yShelf, botY,
    };
  }

  /**
   * Generates ONLY the single exact outer silhouette for a 3D-tilted wing, then bakes it ONCE
   * into a crisp 2x static transparent optical Canvas (0 runtime blur, 0 misaligned secondary paths!).
   */
  function getWingCanvas(side, w, h) {
    const key = `${side}-${w}x${h}`;
    if (wingCache.has(key)) return wingCache.get(key);

    const f = (n) => n.toFixed(1);
    const r = 40;
    const waist = 17;
    const outerBow = 12;

    let outer;
    let hotspots;

    if (side === 'left') {
      const ix = w - 2;
      const wx = w - 2 - waist;
      outer = [
        `M ${r + 8} 6`,
        `C ${f(w * 0.42)} -2, ${f(w * 0.78)} 8, ${f(ix - 22)} 18`,
        `C ${f(ix + 4)} 28, ${f(ix + 3)} 64, ${f(ix - 4)} 104`,
        `C ${f(wx - 4)} ${f(h * 0.34)}, ${f(wx - 4)} ${f(h * 0.66)}, ${f(ix - 4)} ${f(h - 112)}`,
        `C ${f(ix + 3)} ${f(h - 62)}, ${f(ix + 2)} ${f(h - 24)}, ${f(ix - 26)} ${f(h - 14)}`,
        `C ${f(w * 0.68)} ${f(h - 2)}, ${f(w * 0.32)} ${f(h + 2)}, ${r + 8} ${f(h - 10)}`,
        `C 14 ${f(h - 18)}, 10 ${f(h - 44)}, 10 ${f(h - 86)}`,
        `C ${10 - outerBow} ${f(h * 0.5)}, 10 92, 10 86`,
        `C 10 38, 16 14, ${r + 8} 6`,
        'Z',
      ].join(' ');

      hotspots = [
        { x: w * 0.24, y: 14, r: 210, width: 1.75, alpha: 0.94, glow: 0.32 },
        { x: w * 0.84, y: h - 24, r: 170, color: '188, 244, 255', width: 1.35, alpha: 0.54, glow: 0.18 },
      ];
    } else {
      const ix = 2;
      const wx = 2 + waist;
      outer = [
        `M ${f(w - r - 8)} 6`,
        `C ${f(w * 0.58)} -2, ${f(w * 0.22)} 8, ${f(ix + 22)} 18`,
        `C ${f(ix - 4)} 28, ${f(ix - 3)} 64, ${f(ix + 4)} 104`,
        `C ${f(wx + 4)} ${f(h * 0.34)}, ${f(wx + 4)} ${f(h * 0.66)}, ${f(ix + 4)} ${f(h - 112)}`,
        `C ${f(ix - 3)} ${f(h - 62)}, ${f(ix - 2)} ${f(h - 24)}, ${f(ix + 26)} ${f(h - 14)}`,
        `C ${f(w * 0.32)} ${f(h - 2)}, ${f(w * 0.68)} ${f(h + 2)}, ${f(w - r - 8)} ${f(h - 10)}`,
        `C ${f(w - 14)} ${f(h - 18)}, ${f(w - 10)} ${f(h - 44)}, ${f(w - 10)} ${f(h - 86)}`,
        `C ${f(w - 10 + outerBow)} ${f(h * 0.5)}, ${f(w - 10)} 92, ${f(w - 10)} 86`,
        `C ${f(w - 10)} 38, ${f(w - 16)} 14, ${f(w - r - 8)} 6`,
        'Z',
      ].join(' ');

      hotspots = [
        { x: w * 0.22, y: 18, r: 240, width: 1.75, alpha: 0.94, glow: 0.32 },
        { x: w * 0.72, y: h - 18, r: 210, color: '188, 244, 255', width: 1.35, alpha: 0.54, glow: 0.18 },
      ];
    }

    // Luminous marine-teal optical glass paired with selective frosted blur (`.cwing__frost`):
    // airy translucent body + crisp edge-lit rim so overlapped background lines melt into soft depth!
    const canvas = L.ConsoleOptics.bakePlate({
      w,
      h,
      ratio: 2,
      outer,
      uniformBevel: { inset: 9, thickness: 0.9, alphaTop: 0.34, alphaMid: 0.16, alphaBot: 0.26 },
      tint: ['rgba(12, 50, 76, 0.46)', 'rgba(7, 32, 52, 0.40)', 'rgba(6, 28, 46, 0.52)'],
      edgeAbsorb: 0.45,
      edgeWidth: 22,
      innerEdgeLight: 0.12,
      sheenAlpha: 0.11,
      shadow: [18, side === 'left' ? 4 : -4, 8, 0.48],
      rimWidth: 1.35,
      scatterWidth: 5.0,
      scatterStrength: 1.0,
      hotspots,
    });
    canvas.className = 'optics-canvas';
    const entry = { canvas, outer };
    wingCache.set(key, entry);
    return entry;
  }

  function layoutRightWing(mode) {
    const isArchive = mode === 'archive';
    const rw = isArchive ? 568 : 356;
    const rh = isArchive ? 672 : 688;
    if (rightWingEl && rightWingCanvasSlot) {
      rightWingEl.dataset.wingMode = mode;
      rightWingEl.classList.toggle('console-wing--archive', isArchive);
      rightWingEl.style.width = `${rw}px`;
      rightWingEl.style.height = `${rh}px`;
      const { canvas, outer } = getWingCanvas('right', rw, rh);
      if (rightWingFrost) rightWingFrost.style.clipPath = `path('${outer}')`;
      if (rightWingCanvasSlot.firstChild !== canvas) {
        rightWingCanvasSlot.replaceChildren(canvas);
      }
    }
  }

  function layoutWings() {
    const lw = 326;
    const lh = 626;
    if (leftWingEl && leftWingCanvasSlot) {
      leftWingEl.style.width = `${lw}px`;
      leftWingEl.style.height = `${lh}px`;
      const { canvas, outer } = getWingCanvas('left', lw, lh);
      if (leftWingFrost) leftWingFrost.style.clipPath = `path('${outer}')`;
      if (leftWingCanvasSlot.firstChild !== canvas) {
        leftWingCanvasSlot.replaceChildren(canvas);
      }
    }
    layoutRightWing(L.store.get('mode'));
  }

  function renderBackplane(port) {
    if (!backplaneEl || !port) return;
    cachedPort = port;
    const W = port.width;
    const H = port.height;
    const cx = W / 2;
    const p = backplanePaths(port);
    webClipPath = p.webInner;

    // Seal Concept Web canvas & labels strictly inside the curved panoramic inner contour.
    const webCanvas = L.$('.web__canvas', stage);
    const webPrint = L.$('.web__print', stage);
    if (webCanvas) webCanvas.style.clipPath = `path('${p.webInner}')`;
    if (webPrint) webPrint.style.clipPath = `path('${p.webInner}')`;

    // Directional specular hotspots painted directly on `p.outer` (0.00px alignment drift guaranteed!).
    const commonHotspots = [
      // Wave-crest crown + left shoulder key-light catch
      { x: cx - 180, y: p.yCrest + 4, r: 460, width: 1.75, alpha: 0.94, glow: 0.34 },
      // Gentle right-shoulder optical continuity
      { x: cx + 280, y: p.yCrest + 10, r: 340, color: '204, 246, 255', width: 1.45, alpha: 0.62, glow: 0.22 },
      // Subtle lower hull optical caustic bounce
      { x: cx, y: p.botY, r: 440, color: '176, 240, 255', width: 1.4, alpha: 0.56, glow: 0.22 },
    ];

    // Bake 2 static transparent backplane optical plates ONCE (0 runtime backdrop-filter / SVG blur!):
    //  1) MAP plate: luminous clear marine-cyan quartz + decoupled recessed bay ("凹槽") with bottom dock cutout
    const mapCanvas = L.ConsoleOptics.bakePlate({
      w: W,
      h: H,
      ratio: 1.25,
      outer: p.outer,
      tint: ['rgba(10, 44, 68, 0.28)', 'rgba(6, 28, 46, 0.18)', 'rgba(7, 32, 52, 0.28)'],
      edgeAbsorb: 0.42,
      edgeWidth: 30,
      innerEdgeLight: 0.1,
      sheenAlpha: 0.085,
      shadow: [18, 0, 8, 0.44],
      rimWidth: 1.35,
      scatterWidth: 5.5,
      scatterStrength: 1.0,
      hotspots: commonHotspots,
      bay: {
        outer: p.mapBay,
        dockCutout: { x: cx - 252, y: 854, width: 504, height: 68, feather: 34 },
        tickD: `M ${cx - 324} 892 L ${cx - 268} 892 M ${cx + 268} 892 L ${cx + 324} 892`,
        dots: [[cx - 328, 892], [cx + 328, 892]],
      },
    });
    mapCanvas.className = 'optics-canvas bp__plate bp__plate--map';

    //  2) Panorama plate (WEB & ARCHIVE): clear luminous marine-cyan glass + full-width inner optical contour
    const panoCanvas = L.ConsoleOptics.bakePlate({
      w: W,
      h: H,
      ratio: 1.25,
      outer: p.outer,
      inner: p.webInner,
      tint: ['rgba(10, 42, 66, 0.22)', 'rgba(5, 24, 40, 0.14)', 'rgba(6, 28, 46, 0.24)'],
      edgeAbsorb: 0.38,
      edgeWidth: 28,
      innerEdgeLight: 0.09,
      sheenAlpha: 0.075,
      shadow: [18, 0, 8, 0.42],
      rimWidth: 1.35,
      scatterWidth: 5.5,
      scatterStrength: 1.0,
      hotspots: commonHotspots,
    });
    panoCanvas.className = 'optics-canvas bp__plate bp__plate--panorama';

    const etched = document.createElement('div');
    etched.className = 'bp__map-etched';
    etched.setAttribute('aria-hidden', 'true');
    etched.innerHTML = '<div class="bp__map-title"><b>设施空间视图</b><i>FACILITY OVERVIEW</i><span>100 m²</span></div>';

    backplaneEl.replaceChildren(mapCanvas, panoCanvas, etched);
  }

  /* ── Pure Console Framework DOM ───────────────────────── */

  function buildFrame() {
    consoleEl = L.$('#console', stage);
    if (!consoleEl) return;

    consoleEl.innerHTML =
      '<nav class="console-tabs-crest" role="tablist" aria-label="生态舱终端模块">' +
        TABS.map((t) =>
          `<button type="button" class="console-tab" role="tab" data-console-tab="${t.key}" aria-selected="false">` +
            L.Icons.ui(t.icon) +
            `<span class="console-tab__stack"><span class="console-tab__zh">${t.zh}</span><span class="console-tab__en">${t.en}</span></span>` +
            '<i class="console-tab__pip" aria-hidden="true"></i>' +
          '</button>'
        ).join('') +
      '</nav>' +
      '<div class="console-top-right">' +
        '<button type="button" class="console-back" id="consoleBack">' +
          `<span class="console-back__orb" aria-hidden="true">${L.Icons.ui('back')}</span>` +
          '<span class="console-back__stack"><span class="console-back__zh">返回观察窗</span><span class="console-back__en">BACK TO OBSERVATION</span></span>' +
        '</button>' +
      '</div>' +
      '<span class="console-slice" id="consoleSlice">切面 <b>01</b><small>/ 42</small></span>' +
      '<div class="console-cockpit">' +
        '<aside class="console-wing console-wing--left" id="consoleWingLeft" aria-label="左侧控制翼">' +
          '<div class="cwing__frost"></div>' +
          '<div class="cwing__canvas-slot"></div>' +
          '<div class="cwing__body" id="consoleLeftSlot"></div>' +
        '</aside>' +
        '<div class="console-canvas-left" id="consoleArchiveLeft"></div>' +
        '<aside class="console-wing console-wing--right" id="consoleWingRight" aria-label="右侧详情翼">' +
          '<div class="cwing__frost"></div>' +
          '<div class="cwing__canvas-slot"></div>' +
          '<div class="cwing__body cwing__map" id="consoleMapRightSlot"></div>' +
          '<div class="cwing__body cwing__archive" id="consoleArchiveRightSlot"></div>' +
          '<div class="cwing__web" id="consoleWebSlot"></div>' +
        '</aside>' +
      '</div>';

    sliceEl = L.$('#consoleSlice', consoleEl);
    leftWingEl = L.$('#consoleWingLeft', consoleEl);
    rightWingEl = L.$('#consoleWingRight', consoleEl);
    leftWingFrost = L.$('.cwing__frost', leftWingEl);
    rightWingFrost = L.$('.cwing__frost', rightWingEl);
    leftWingCanvasSlot = L.$('.cwing__canvas-slot', leftWingEl);
    rightWingCanvasSlot = L.$('.cwing__canvas-slot', rightWingEl);
    leftWingBody = L.$('#consoleLeftSlot', consoleEl);
    mapRightBody = L.$('#consoleMapRightSlot', consoleEl);
    archiveRightBody = L.$('#consoleArchiveRightSlot', consoleEl);

    TABS.forEach((t) => {
      tabEls[t.key] = L.$(`[data-console-tab="${t.key}"]`, consoleEl);
      tabEls[t.key].addEventListener('click', () => open(t.key));
    });
    L.$('#consoleBack', consoleEl).addEventListener('click', close);
  }

  function renderFrameSlots(mode) {
    if (mode === 'map') L.ConsoleMap?.render?.();
    else if (mode === 'archive') L.ConsoleArchive?.render?.();
  }

  /* ── Mode & State Routing ─────────────────────────────── */

  function isOpen() {
    return CONSOLE_MODES.has(L.store.get('mode'));
  }

  function open(tab = 'map') {
    if (tab === 'map') { L.Map.open(); return; }
    if (tab === 'web') { L.Web.open(); return; }
    if (L.store.get('mode') === 'archive') return;
    L.store.set('view', 'human');
    L.store.set('mode', 'archive');
  }

  function close() {
    if (isOpen()) L.store.set('mode', 'observe');
  }

  function toggle(tab) {
    if (L.store.get('mode') === tab) close();
    else open(tab);
  }

  function prepareWebWing() {
    clearTimeout(morphTimer);
    rightWingEl?.classList.remove('is-morphing');
    if (rightWingEl?.dataset.wingMode !== 'web') {
      layoutRightWing('web');
    }
  }

  function syncMode(mode) {
    const prev = lastMode;
    lastMode = mode;
    const on = CONSOLE_MODES.has(mode);
    clearTimeout(morphTimer);
    stage.dataset.console = on ? 'open' : '';
    stage.dataset.tab = on ? mode : '';
    if (backplaneEl) backplaneEl.setAttribute('aria-hidden', String(!on));
    if (consoleEl) consoleEl.setAttribute('aria-hidden', String(!on));
    if (archiveEntry) archiveEntry.setAttribute('aria-expanded', String(mode === 'archive'));

    Object.entries(tabEls).forEach(([key, btn]) => {
      btn.setAttribute('aria-selected', String(mode === key));
    });

    if (!on) {
      rightWingEl?.classList.remove('is-morphing');
      return;
    }

    const wasVisible = prev === 'map' || prev === 'archive' || (prev === 'web' && stage.dataset.webFocus === 'open');

    // Entering WEB (with no star focused yet): NEVER mutate Right Wing while it is fading out from MAP/ARCHIVE!
    // Let it fade out cleanly as its current shape, then silently prep the 356px WEB shell once invisible.
    if (mode === 'web' && stage.dataset.webFocus !== 'open') {
      rightWingEl?.classList.remove('is-morphing');
      if (wasVisible) {
        morphTimer = setTimeout(() => {
          if (L.store.get('mode') === 'web' && stage.dataset.webFocus !== 'open') layoutRightWing('web');
        }, 250);
      } else {
        layoutRightWing('web');
      }
      return;
    }

    // Switching directly between narrow (MAP 356px) and wide (ARCHIVE 568px): fade out cleanly, swap geometry while invisible, fade back in!
    const willBeVisible = mode === 'map' || mode === 'archive';
    const geometryChanges = (prev === 'archive') !== (mode === 'archive');

    if (rightWingEl && wasVisible && willBeVisible && geometryChanges) {
      rightWingEl.classList.add('is-morphing');
      if (mode === 'map') L.ConsoleMap?.render?.();
      else if (mode === 'archive') L.ConsoleArchive?.render?.();
      morphTimer = setTimeout(() => {
        if (L.store.get('mode') !== mode) return;
        layoutRightWing(mode);
        requestAnimationFrame(() => rightWingEl?.classList.remove('is-morphing'));
      }, 145);
    } else {
      rightWingEl?.classList.remove('is-morphing');
      layoutRightWing(mode);
      renderFrameSlots(mode);
    }
  }

  function syncRun() {
    const run = game.get();
    if (sliceEl) sliceEl.innerHTML = `切面 <b>${pad2(run.slice)}</b><small>/ 42</small>`;

    if (nextSliceBtn) {
      const canAdvance = run.phase === 'web_step';
      nextSliceBtn.hidden = !canAdvance;
      nextSliceBtn.classList.toggle('has-news', canAdvance);
    }

    const selecting = ['brief', 'choose'].includes(run.phase);
    const budReady = !!readyBud(run.web);
    const visitDue = !!instituteYear(run);
    const webPending = run.phase === 'web_step' || run.web.pendingReveal.length > 0 || budReady;
    const hasResonance = run.items.some((it) => matchingSeeds(run.web, { item: it }).length > 0);

    tabEls.map?.classList.toggle('has-pip', selecting || visitDue || budReady);
    tabEls.map?.classList.toggle('has-pip--amber', visitDue || budReady);
    tabEls.web?.classList.toggle('has-pip', webPending);
    tabEls.web?.classList.toggle('has-pip--amber', budReady);
    tabEls.archive?.classList.toggle('has-pip', hasResonance);
    tabEls.archive?.classList.toggle('has-pip--amber', hasResonance);

    mapEntry?.classList.toggle('has-news', selecting || visitDue || budReady);
    mapEntry?.classList.toggle('has-amber', visitDue || budReady);
    webEntry?.classList.toggle('has-amber', budReady);
    archiveEntry?.classList.toggle('has-news', hasResonance);
    archiveEntry?.classList.toggle('has-amber', hasResonance);
  }

  function fit(port) {
    renderBackplane(port);
    layoutWings(port.width);
  }

  function init(stageEl) {
    stage = stageEl;
    backplaneEl = L.$('#consoleBackplane', stage);
    mapEntry = L.$('#mapEntry', stage);
    webEntry = L.$('#webEntry', stage);
    archiveEntry = L.$('#archiveEntry', stage);
    nextSliceBtn = L.$('#nextSliceBtn', stage);

    buildFrame();
    L.ConsoleMap?.attach?.(leftWingBody, mapRightBody);
    L.ConsoleArchive?.attach?.(L.$('#consoleArchiveLeft', consoleEl), archiveRightBody);
    L.WebInspector?.attach?.(L.$('#consoleWebSlot', consoleEl));

    nextSliceBtn?.addEventListener('click', () => {
      if (game.get().phase !== 'web_step') return;
      nextSliceBtn.classList.remove('is-popped');
      void nextSliceBtn.offsetWidth;
      nextSliceBtn.classList.add('is-popped');
      game.update(finishWebStep);
    });

    archiveEntry?.addEventListener('click', () => {
      archiveEntry.classList.remove('is-popped');
      void archiveEntry.offsetWidth;
      archiveEntry.classList.add('is-popped');
      toggle('archive');
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && L.store.get('mode') === 'archive') close();
    });

    L.store.on('mode', syncMode);
    game.subscribe(syncRun);
    syncRun();
  }

  L.Console = {
    init,
    fit,
    open,
    close,
    toggle,
    isOpen,
    prepareWebWing,
    webClip: () => webClipPath,
    tab: () => (isOpen() ? L.store.get('mode') : null),
  };
})(window.Lutie);
