/* LUTIE OS — Pure Unified Curved-Glass Console Framework (Stage 1: Frame Only).
   Builds ONLY the cohesive cockpit glass backplane, integrated wave-crest 3-tab bar,
   3D-tilted curved side-wing shells, and clean mode routing — zero bloated business HTML. */
(function (L) {
  'use strict';

  const CONSOLE_MODES = new Set(['map', 'web', 'archive']);
  const rightWingSizes = {
    map: { w: 436, h: 752 },
    web: { w: 452, h: 756, sillInset: 62 },
    archive: { w: 624, h: 696 },
  };
  const TABS = [
    { key: 'map', icon: 'facility', zh: '空间调度', en: 'FACILITY' },
    { key: 'web', icon: 'cognition', zh: '认知概念网', en: 'COGNITION' },
    { key: 'archive', icon: 'archive', zh: '信物与档案', en: 'ARCHIVE' },
  ];

  let stage = null;
  let backplaneEl = null;
  let consoleEl = null;
  let webClipPath = '';
  let nextSliceBtn = null;
  const pages = {};
  let pageRevision = 0;
  let tabEls = {};
  let mapEntry = null;
  let webEntry = null;
  let archiveEntry = null;
  const wingCache = new Map();
  const wingContours = new WeakMap();
  let platePort, retirePlates;
  const preparedPlates = new Set();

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

    // The wings overlap the rim at their shoulders and recede beside the model.
    const mapBay = roundedBay(400, 154, W - 436, 880, 72, 10, 12);

    const midBot = outerHull[Math.floor(outerHull.length / 2)];
    const botY = midBot ? midBot.y - 3 : 938;

    return { outer, webInner, mapBay, yCrest, botY };
  }

  /**
   * Generates ONLY the single exact outer silhouette for a 3D-tilted wing, then bakes it ONCE
   * into a crisp 2x static transparent optical Canvas (0 runtime blur, 0 misaligned secondary paths!).
   */
  function getWingCanvas(side, w, h, sillInset = 0, mode = 'map') {
    const key = `${side}-${w}x${h}-${sillInset}-${mode}`;
    if (wingCache.has(key)) return wingCache.get(key);

    const f = (n) => n.toFixed(1);
    const r = 40;
    const waist = mode === 'map' ? 48 : 17;
    const outerBow = mode === 'map' ? 17 : 12;

    let outer;

    if (side === 'left') {
      const ix = w - 2;
      const wx = w - 2 - waist;
      outer = [
        'M 79 32',
        `C ${f(w * .43)} 24, ${f(w * .74)} -8, ${ix - 52} 8`,
        `C ${ix + 8} 24, ${ix + 8} 82, ${ix - 9} 159`,
        `C ${wx - 8} ${f(h * .52)}, ${wx} ${f(h * .62)}, ${ix - 14} ${h - 144}`,
        `C ${ix + 5} ${h - 58}, ${ix - 6} ${h - 3}, ${ix - 70} ${h - 7}`,
        `C ${f(w * .51)} ${h - 13}, 132 ${h - 26}, 80 ${h - 39}`,
        `C 28 ${h - 52}, 14 ${h - 94}, 9 ${h - 164}`,
        `C -2 ${f(h * .54)}, 4 212, 12 120`,
        'C 17 62, 35 36, 79 32',
        'Z',
      ].join(' ');
    } else if (mode === 'map') {
      // A high shoulder over the picture, with the lower lip reaching in under the actions.
      outer = [
        `M ${w - 88} 10`,
        `C ${f(w * .6)} -5, 170 21, 72 29`,
        'C 3 35, -6 80, 12 165',
        `C ${waist + 5} ${f(h * .47)}, ${waist + 5} ${f(h * .59)}, 10 ${h - 155}`,
        `C -6 ${h - 73}, 2 ${h - 2}, 71 ${h - 6}`,
        `C 178 ${h - 12}, ${w - 144} ${h - 22}, ${w - 85} ${h - 42}`,
        `C ${w - 26} ${h - 62}, ${w - 20} ${h - 105}, ${w - 13} ${h - 174}`,
        `C ${w - 10 + outerBow} ${f(h * .48)}, ${w - 8} 172, ${w - 14} 104`,
        `C ${w - 19} 40, ${w - 43} 16, ${w - 88} 10`,
        'Z',
      ].join(' ');
    } else {
      const ix = 2;
      const wx = 2 + waist;
      outer = [
        `M ${f(w - r - 8)} 6`,
        `C ${f(w * 0.58)} -2, ${f(w * 0.22)} 8, ${f(ix + 22)} 18`,
        `C ${f(ix - 4)} 28, ${f(ix - 3)} 64, ${f(ix + 4)} 104`,
        // The wide web plate curves around the season key on the instrument sill.
        `C ${f(wx + 4)} ${f(h * 0.34)}, ${f(wx + 4)} ${f(h * 0.66)}, ${f(ix + 4 + sillInset * .5)} ${f(h - 112)}`,
        `C ${f(ix - 3 + sillInset * .8)} ${f(h - 62)}, ${f(ix - 2 + sillInset)} ${f(h - 24)}, ${f(ix + 26 + sillInset)} ${f(h - 14)}`,
        `C ${f(w * 0.32)} ${f(h - 2)}, ${f(w * 0.68)} ${f(h + 2)}, ${f(w - r - 8)} ${f(h - 10)}`,
        `C ${f(w - 14)} ${f(h - 18)}, ${f(w - 10)} ${f(h - 44)}, ${f(w - 10)} ${f(h - 86)}`,
        `C ${f(w - 10 + outerBow)} ${f(h * 0.5)}, ${f(w - 10)} 92, ${f(w - 10)} 86`,
        `C ${f(w - 10)} 38, ${f(w - 16)} 14, ${f(w - r - 8)} 6`,
        'Z',
      ].join(' ');
    }

    const left = side === 'left';
    const canvas = L.ConsoleOptics.bakePlate({
      w,
      h,
      ratio: 2,
      outer,
      tint: mode === 'web'
        ? ['rgba(11,36,52,.74)', 'rgba(6,24,38,.70)', 'rgba(5,20,33,.78)']
        : ['rgba(12,40,58,.58)', 'rgba(7,27,41,.52)', 'rgba(6,23,36,.62)'],
      centerClear: mode === 'web' ? .05 : .09,
      grainAlpha: .018,
      drawInterior(ctx, cut) {
        const wall = ctx.createLinearGradient(0, 0, w, h);
        wall.addColorStop(0, 'rgba(190,238,248,.20)');
        wall.addColorStop(.22, 'rgba(176,230,244,.04)');
        wall.addColorStop(.52, 'transparent');
        wall.addColorStop(1, 'rgba(2,16,26,.42)');
        ctx.strokeStyle = wall;
        ctx.lineWidth = 14; // The outer clip leaves 7 stage pixels of glass inside the cut.
        ctx.stroke(cut);

        const glint = ctx.createLinearGradient(w * .18, 0, w * .26, h * .15);
        glint.addColorStop(0, 'rgba(188,232,242,.035)');
        glint.addColorStop(1, 'rgba(188,232,242,0)');
        ctx.fillStyle = glint;
        ctx.fill(cut);

        if (mode === 'map') {
          // Keep the original water tint along the lower lip.
          const shade = ctx.createLinearGradient(0, h * .59, 0, h);
          shade.addColorStop(0, 'rgba(5,22,34,0)');
          shade.addColorStop(.64, 'rgba(5,22,34,.63)');
          shade.addColorStop(1, 'rgba(5,22,34,.85)');
          ctx.fillStyle = shade;
          ctx.fill(cut);
        }
      },
      uniformBevel: { inset: 7, thickness: .85, alphaTop: .22, alphaMid: .04, alphaBot: .13 },
      edgeAbsorb: .42, edgeWidth: 24, innerEdgeLight: .045, sheenAlpha: .055,
      shadow: [22, left ? 5 : -5, 10, .38],
      rimWidth: 1.05, rimStops: [.54, .26, .11, .20, .34], darkRimAlpha: .26,
      scatterWidth: 2.8, scatterStrength: .34,
      hotspots: [
        { x: w * (left ? .24 : .22), y: 16, r: 164, width: 1.45, alpha: .58, glow: .10 },
        { x: w * (left ? .84 : .72), y: h - 22, r: 134, width: 1.1, alpha: .32, glow: .05, color: '188, 244, 255' },
      ],
    });
    canvas.className = 'optics-canvas';
    const entry = { canvas, outer };
    wingCache.set(key, entry);
    return entry;
  }

  function sampleWing(outer) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', outer);
    const length = path.getTotalLength();
    const points = [];
    for (let distance = 0; distance < length; distance += 8) {
      points.push(path.getPointAtLength(distance));
    }
    return points;
  }

  // Project the glass perimeter onto the fixed stage once, before the page slides in.
  // A mask leaves the bevel's own clip-path intact and lets the water show through.
  function wingSilhouette(wing, contour) {
    const cockpit = getComputedStyle(wing.parentElement);
    const depth = parseFloat(cockpit.perspective);
    const [cx, cy] = cockpit.perspectiveOrigin.split(' ').map(parseFloat);
    const style = getComputedStyle(wing);
    const [ox, oy] = style.transformOrigin.split(' ').map(parseFloat);
    const rotation = new DOMMatrixReadOnly(style.transform);
    const left = wing.offsetLeft + ox;
    const top = wing.offsetTop + oy;
    const points = contour.map(p => {
      const q = rotation.transformPoint({ x: p.x - ox, y: p.y - oy });
      const scale = depth / (depth - q.z);
      return { x: cx + (left + q.x - cx) * scale, y: cy + (top + q.y - cy) * scale };
    });
    return L.geometry.toPath(points);
  }

  // Photos share the unprojected rim. The wing's perspective then moves both together.
  function edgesAt(contour, y) {
    const crossings = [];
    let a = contour.at(-1);
    for (const b of contour) {
      if ((a.y > y) !== (b.y > y)) {
        crossings.push(a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y));
      }
      a = b;
    }
    return [Math.min(...crossings), Math.max(...crossings)];
  }

  function fitWingPhoto(frame) {
    const body = frame.closest('.cwing__body');
    const wing = body?.parentElement;
    const contour = wingContours.get(wing);
    if (!contour || !frame.offsetHeight) return;
    const zoom = wing.offsetWidth / body.offsetWidth;
    let x = 0, y = 0;
    for (let el = frame; el && el !== body; el = el.offsetParent) {
      x += el.offsetLeft;
      y += el.offsetTop;
    }

    const h = frame.offsetHeight;
    const inset = 28 / zoom;
    const span = dy => {
      const [left, right] = edgesAt(contour, (y + dy) * zoom);
      return [left / zoom + inset, right / zoom - inset];
    };
    const radius = Math.min(26, h * .21);
    const rise = Math.min(10, h * .06);
    const [topLeft, topRight] = span(radius);
    const [midLeft, midRight] = span(h / 2);
    const [bottomLeft, bottomRight] = span(h - radius);
    const start = Math.min(topLeft, midLeft, bottomLeft);
    const end = Math.max(topRight, midRight, bottomRight);
    const photo = frame.querySelector('wing-photo');
    photo.style.left = (start - x) + 'px';
    photo.style.width = (end - start) + 'px';
    const local = u => L.geometry.fix(u - start);
    const cut = [
      `M${local(topLeft + radius)} ${rise}`,
      `C${local(midLeft + 4 * radius)} ${rise} ${local(midRight - 4 * radius)} 0 ${local(topRight - radius)} 0`,
      `Q${local(topRight)} 0 ${local(topRight)} ${radius}`,
      `Q${local(midRight)} ${h / 2} ${local(bottomRight)} ${h - radius}`,
      `Q${local(bottomRight)} ${h} ${local(bottomRight - radius)} ${h}`,
      `H${local(bottomLeft + radius)}`,
      `Q${local(bottomLeft)} ${h} ${local(bottomLeft)} ${h - radius}`,
      `Q${local(midLeft)} ${h / 2} ${local(topLeft)} ${radius + rise}`,
      `Q${local(topLeft)} ${rise} ${local(topLeft + radius)} ${rise}Z`,
    ];
    photo.style.clipPath = `path('${cut.join(' ')}')`;
  }

  const photoSizes = new ResizeObserver(entries => {
    for (const { target } of entries) fitWingPhoto(target);
  });
  customElements.define('wing-photo', class extends HTMLElement {
    connectedCallback() {
      this.frame = this.parentElement;
      photoSizes.observe(this.frame);
    }
    disconnectedCallback() {
      photoSizes.unobserve(this.frame);
    }
  });

  function mountWing(wing, side, { w, h, sillInset }, mode) {
    const { canvas, outer } = getWingCanvas(side, w, h, sillInset, mode);
    wing.style.width = w + 'px';
    wing.style.height = h + 'px';
    wing.style.setProperty('--wing-outline', `path('${outer}')`);
    wing.prepend(canvas);
    return outer;
  }

  function layoutWings(mode) {
    const maskName = `--${mode}-wing-mask`;
    const needMask = mode !== 'archive' && !stage.style.getPropertyValue(maskName);
    const cutouts = [];
    for (const wing of pages[mode].querySelectorAll('.console-wing')) {
      const left = wing.classList.contains('console-wing--left');
      const size = left ? { w: 398, h: 704 } : rightWingSizes[wing.dataset.wingMode];
      const outer = mountWing(wing, left ? 'left' : 'right', size, wing.dataset.wingMode);
      if (needMask) {
        const contour = sampleWing(outer);
        wingContours.set(wing, contour);
        cutouts.push(wingSilhouette(wing, contour));
      }
    }
    if (cutouts.length) {
      const { width, height } = platePort;
      const outline = `M0 0H${width}V${height}H0Z` + cutouts.join('');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><path fill-rule="evenodd" d="${outline}"/></svg>`;
      stage.style.setProperty(maskName, `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
    }
  }

  function ensureConsolePlates(mode) {
    if (!backplaneEl || !platePort || preparedPlates.has(mode)) return;
    const { width: W, height: H } = platePort;
    const cx = W / 2;
    const p = backplanePaths(platePort);
    if (!backplaneEl.firstElementChild) bakeBackplane(W, H, cx, p);
    const inset = pages[mode].querySelector('.console-page__inset');
    if (mode === 'map') {
      const mapInset = L.ConsoleOptics.bakeInset({
        w: W, h: H, ratio: 1.25,
        bay: {
          outer: p.mapBay,
          dockCutout: { x: cx - 252, y: 854, width: 504, height: 68, feather: 34 },
          tickD: `M ${cx - 324} 892 L ${cx + 324} 892`,
          dots: [[cx - 328, 892], [cx + 328, 892]],
        },
      });
      mapInset.className = 'optics-canvas';
      const etched = document.createElement('div');
      etched.className = 'bp__map-etched';
      etched.setAttribute('aria-hidden', 'true');
      etched.innerHTML = '<div class="bp__map-title"><b>设施空间视图</b><i>OVERVIEW</i><span>100 m²</span></div>';
      inset.replaceChildren(mapInset, etched);
    } else {
      const rim = L.ConsoleOptics.bakeInset({ w: W, h: H, ratio: 1.25, inner: p.webInner });
      rim.className = 'optics-canvas';
      inset.replaceChildren(rim);
    }
    layoutWings(mode);
    preparedPlates.add(mode);
  }

  function bakeBackplane(W, H, cx, p) {
    // Directional specular hotspots painted directly on `p.outer` (0.00px alignment drift guaranteed!).
    const commonHotspots = [
      // Wave-crest crown + left shoulder key-light catch
      { x: cx - 180, y: p.yCrest + 4, r: 460, width: 1.75, alpha: 0.94, glow: 0.34 },
      // Gentle right-shoulder optical continuity
      { x: cx + 280, y: p.yCrest + 10, r: 340, color: '204, 246, 255', width: 1.45, alpha: 0.62, glow: 0.22 },
      // Subtle lower hull optical caustic bounce
      { x: cx, y: p.botY, r: 440, color: '176, 240, 255', width: 1.4, alpha: 0.56, glow: 0.22 },
    ];

    const glass = L.ConsoleOptics.bakePlate({
      w: W,
      h: H,
      ratio: 1.25,
      outer: p.outer,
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
    glass.className = 'optics-canvas bp__plate';

    backplaneEl.replaceChildren(glass);
  }

  /* ── Pure Console Framework DOM ───────────────────────── */

  function buildFrame(navigate, back) {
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
      '</div>';

    // Each tab keeps its own artwork, controls and opaque wing, including during exit.
    // Only page content moves. Navigation and the shared outer glass stay on the hull.
    const slots = {
      map: '<aside class="console-wing console-wing--left" id="consoleWingLeft" aria-label="左侧控制翼"><div class="cwing__body" id="consoleLeftSlot"></div></aside>' +
        '<aside class="console-wing console-wing--right" data-wing-mode="map" id="consoleWingRight" aria-label="区域详情"><div class="cwing__body" id="consoleMapRightSlot"></div></aside>',
      web: '<aside class="console-wing console-wing--right" data-wing-mode="web" aria-label="概念详情"><div class="cwing__web" id="consoleWebSlot"></div></aside>',
      archive: '<div class="console-canvas-left" id="consoleArchiveLeft"></div>' +
        '<aside class="console-wing console-wing--right console-wing--archive" data-wing-mode="archive" aria-label="档案详情"><div class="cwing__body" id="consoleArchiveRightSlot"></div></aside>',
    };
    for (const { key } of TABS) {
      const page = document.createElement('div');
      page.className = 'console-page';
      page.dataset.consolePage = key;
      page.inert = true;
      page.innerHTML = '<div class="console-page__inset" aria-hidden="true"></div><div class="console-cockpit">' + slots[key] + '</div>';
      const display = L.$('#' + key, stage);
      if (display) page.querySelector('.console-cockpit').before(display);
      if (key === 'map') {
        const views = L.$('#mapViews', stage);
        if (views) page.append(views);
      }
      consoleEl.append(page);
      pages[key] = page;
    }

    TABS.forEach((t) => {
      tabEls[t.key] = L.$(`[data-console-tab="${t.key}"]`, consoleEl);
      tabEls[t.key].addEventListener('click', () => navigate(t.key));
    });
    L.$('#consoleBack', consoleEl).addEventListener('click', back);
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

  async function syncMode(mode) {
    const on = CONSOLE_MODES.has(mode);
    stage.dataset.console = on ? 'open' : '';
    stage.dataset.tab = on ? mode : '';
    if (backplaneEl) backplaneEl.setAttribute('aria-hidden', String(!on));
    if (consoleEl) consoleEl.setAttribute('aria-hidden', String(!on));
    if (archiveEntry) archiveEntry.setAttribute('aria-expanded', String(mode === 'archive'));

    Object.entries(tabEls).forEach(([key, btn]) => {
      btn.setAttribute('aria-selected', String(mode === key));
    });

    const revision = ++pageRevision;
    clearTimeout(retirePlates);
    if (!on && preparedPlates.size) retirePlates = setTimeout(clearPlates, 460);
    for (const [key, page] of Object.entries(pages)) if (key !== mode) page.inert = true;
    try {
      renderFrameSlots(mode);
    } catch (error) {
      console.error('Console: renderFrameSlots failed.', error);
    }
    if (on) {
      ensureConsolePlates(mode);
    }
    if (mode === 'web') {
      const sky = stage.querySelector('.scene__web');
      if (!sky.hasAttribute('src')) sky.src = new URL('../../references/game-hud/backgrounds/terminal-web.webp', import.meta.url).href;
      void sky.decode().then(() => {
        if (revision === pageRevision) stage.setAttribute('data-web-sky', '');
      }).catch(() => {});
    } else stage.removeAttribute('data-web-sky');

    if (on && (mode !== 'web' || !L.reducedMotion)) {
      // Other mode subscribers may select a room and replace its thumbnail in this turn.
      await Promise.resolve();
      if (revision !== pageRevision) return;
      const images = [...pages[mode].querySelectorAll('img')];
      const ready = images.map(img => img.decode());
      if (mode === 'map' && L.Map.ready) ready.push(L.Map.ready);
      await Promise.allSettled(ready);
      if (revision !== pageRevision) return;
      // Give the map or chart a frame to draw its canvas before its first visible pixel.
      if (!document.hidden && (mode === 'map' || mode === 'web')) await new Promise(requestAnimationFrame);
      if (revision !== pageRevision) return;
    }
    const index = TABS.findIndex(tab => tab.key === mode);
    for (const [i, { key }] of TABS.entries()) {
      if (i !== index) pages[key].style.setProperty('--page-offset', i < index ? '-22px' : '22px');
      pages[key].inert = key !== mode;
      pages[key].classList.toggle('is-current', key === mode);
    }
  }

  function indicate({ canAdvance, selecting, budReady, webPending, hasResonance }) {
    if (nextSliceBtn) {
      // Hidden glass is built on idle. Its first visible frame needs the full hit area.
      if (canAdvance && nextSliceBtn.hidden) L.Glass.mount(nextSliceBtn);
      nextSliceBtn.hidden = !canAdvance;
      nextSliceBtn.classList.toggle('has-news', canAdvance);
    }
    tabEls.map?.classList.toggle('has-pip', selecting || budReady);
    tabEls.map?.classList.toggle('has-pip--amber', budReady);
    tabEls.web?.classList.toggle('has-pip', webPending);
    tabEls.web?.classList.toggle('has-pip--amber', budReady);
    tabEls.archive?.classList.toggle('has-pip', hasResonance);
    tabEls.archive?.classList.toggle('has-pip--amber', hasResonance);

    mapEntry?.classList.toggle('has-news', selecting || budReady);
    mapEntry?.classList.toggle('has-amber', budReady);
    webEntry?.classList.toggle('has-amber', budReady);
    archiveEntry?.classList.toggle('has-news', hasResonance);
    archiveEntry?.classList.toggle('has-amber', hasResonance);
  }

  function clearPlates() {
    preparedPlates.clear();
    wingCache.clear();
    backplaneEl.replaceChildren();
    for (const page of Object.values(pages)) {
      page.querySelector('.console-page__inset').replaceChildren();
      for (const canvas of page.querySelectorAll('.console-wing > canvas')) canvas.remove();
    }
  }

  function fit(port) {
    if (platePort !== port) {
      platePort = port;
      stage.style.removeProperty('--map-wing-mask');
      stage.style.removeProperty('--web-wing-mask');
      clearPlates();
    }
    const { webInner } = backplanePaths(port);
    webClipPath = webInner;
    for (const el of L.$$('.web__canvas, .web__print', stage)) el.style.clipPath = `path('${webInner}')`;
    const mode = L.store.get('mode');
    if (CONSOLE_MODES.has(mode)) ensureConsolePlates(mode);
  }

  function init(stageEl, { navigate = open, back = close, watch, finish } = {}) {
    stage = stageEl;
    stage.style.setProperty('--web-wing-width', rightWingSizes.web.w + 'px');
    stage.style.setProperty('--map-wing-width', rightWingSizes.map.w + 'px');
    stage.style.setProperty('--map-wing-height', rightWingSizes.map.h + 'px');
    backplaneEl = L.$('#consoleBackplane', stage);
    mapEntry = L.$('#mapEntry', stage);
    webEntry = L.$('#webEntry', stage);
    archiveEntry = L.$('#archiveEntry', stage);
    nextSliceBtn = L.$('#nextSliceBtn', stage);

    buildFrame(navigate, back);
    L.ConsoleMap?.attach?.(L.$('#consoleLeftSlot', consoleEl), L.$('#consoleMapRightSlot', consoleEl));
    L.ConsoleArchive?.attach?.(L.$('#consoleArchiveLeft', consoleEl), L.$('#consoleArchiveRightSlot', consoleEl));
    L.WebInspector?.attach?.(L.$('#consoleWebSlot', consoleEl));

    nextSliceBtn?.addEventListener('click', () => {
      if (nextSliceBtn.hidden || !finish) return;
      nextSliceBtn.classList.remove('is-popped');
      void nextSliceBtn.offsetWidth;
      nextSliceBtn.classList.add('is-popped');
      finish();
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
    watch?.(indicate);
  }

  L.Console = {
    init,
    fit,
    mountWing,
    open,
    close,
    toggle,
    isOpen,
    webClip: () => webClipPath,
    tab: () => (isOpen() ? L.store.get('mode') : null),
  };
})(window.Lutie);
