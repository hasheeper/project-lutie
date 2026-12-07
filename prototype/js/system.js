import './geometry.js';
import './blob.js';
import './shapes.js';
import './glass.js';
import './liquid.js';
import { mountSystemPanel, mountSaveFolio } from './runtime/system-panel.js';
import { parseBackup } from './runtime/browser/store-v3.js';
import { sceneArt, placeNames } from './scene-backgrounds.js';
import { downloadSave } from './save-download.js';

/* Native drawing services for the Vue settings sheet. Glass, liquid and the
   port layout use the same stage coordinates as the observation chamber. */
export function installSystem(L, game, stage, applySettings, enterLoaded) {
  'use strict';

  const BOX = { left: 40, top: 172 };
  const THREAD = { from: 214, to: 722, inset: 44 };
  const TRAVEL = 12;
  const LUTIE = { half: 278, back: 0.93, clear: 20 };
  let panel, folio;

  function createFilm(sheetEl) {
    let base = null;
    const faces = [];

    function face(i) {
      if (faces[i]) return faces[i];
      const shape = L.Shapes.sheet;
      if (!base) base = L.Blob.field(shape, L.Glass.padding(shape.optics), shape.cell);
      const grown = L.Blob.field({ w: shape.w, h: shape.h, parts: [L.Shapes.tongue(i)] }, base.pad, base.cell, base.raw);
      faces[i] = L.Glass.surface(L.Glass.build(`sheet${i}`, shape, grown));
      sheetEl.prepend(faces[i].light);
      sheetEl.prepend(faces[i].body);
      void faces[i].body.offsetWidth;      // so that it fades in rather than appearing
      return faces[i];
    }

    function showFace(i) {
      face(i);
      faces.forEach((f, n) => {
        f.body.classList.toggle('is-on', n === i);
        f.light.classList.toggle('is-on', n === i);
      });
    }

    return { warmFace: face, showFace };
  }

  function createLevel(canvas, index) {
    const tracks = L.Shapes.tracks;
    const shape = tracks[index % tracks.length];
    const channel = L.Liquid.channel(canvas, shape);
    const [cx, cy] = L.Shapes.thumb.centre;
    const travel = channel.length - 2 * TRAVEL;
    return {
      place(value) {
        channel.front = TRAVEL + value * travel;
        const p = channel.at(channel.front);
        return `${(p.x - cx).toFixed(1)}px ${(p.y - cy).toFixed(1)}px`;
      },
      valueAt(fraction) {
        return (fraction * shape.w - channel.line[0][0] - TRAVEL) / travel;
      },
      setLive: channel.setLive,
      dispose: channel.dispose,
    };
  }

  const sheet = L.$('#sheet', stage);
  const entry = L.$('#sysEntry', stage);
  const root = L.$('#saveFolio', stage);
  const records = game.records;
  const folioSurfaces = new Map();
  const host = {
    stage, store: L.store, run: game, records, legacy: !game.records,
    confirm: options => L.Confirm.ask(options),
    notify: message => L.Feedback?.banner('archive','archive',message),
    restore: fn => L.Feedback ? L.Feedback.restore(fn) : fn(), download: downloadSave, applySettings,
    enterLoaded() {
      L.SaveFolio.close(false);
      return enterLoaded();
    },
    inTitleMenu: () => Boolean(L.Title?.inMenu()),
    refreshTitle: () => { if (L.Title?.isOpen()) L.Title.refresh(); },
    validateBackup: parseBackup,
    resolveScene(key) {
      return { src: L.ConsoleMap?.thumbUrl(key) ?? sceneArt[key] ?? sceneArt.pool,
        place: placeNames[key] ?? ({ bedroom:'卧室', wetdeck:'亲水平台' })[key] ?? placeNames.pool };
    },
    openSaveFolio: (mode, options) => L.SaveFolio.open(mode, options),
    bakeFolio(fromTitle) {
      if (folioSurfaces.has(fromTitle)) return folioSurfaces.get(fromTitle);
      const w = 1180, h = 716;
      // Poised architectural quartz-glass plate with subtle organic horizon tension
      // (avoids a sagging flat blob while echoing Console's edge-lit optical glass).
      const outer = fromTitle
        ? 'M52 10 Q590 2 1128 10 Q1172 12 1172 56 L1172 660 Q1172 704 1128 706 Q590 714 52 706 Q8 704 8 660 L8 56 Q8 12 52 10 Z'
        : 'M44 8 Q590 3 1136 8 Q1174 10 1174 48 L1174 668 Q1174 706 1136 708 Q590 713 44 708 Q6 706 6 668 L6 48 Q6 10 44 8 Z';

      function roundedPath(x, y, rw, rh, r) {
        const p = new Path2D();
        p.roundRect(x, y, rw, rh, r);
        return p;
      }

      // Carve a true concave optical glass recess directly into the quartz plate
      // (same light physics as archive-relief.js: dark upper-left inner wall + bright lower-right catch).
      function carveWell(ctx, x, y, rw, rh, r, { depth = 7, fillTop, fillBot, rimTop = 0.11, rimBot = 0.34, glow = 0 } = {}) {
        const well = roundedPath(x, y, rw, rh, r);
        ctx.save();
        ctx.clip(well);

        const body = ctx.createLinearGradient(x, y, x + rw * 0.2, y + rh);
        body.addColorStop(0, fillTop);
        body.addColorStop(1, fillBot);
        ctx.fillStyle = body;
        ctx.fillRect(x, y, rw, rh);

        if (glow > 0) {
          const aura = ctx.createRadialGradient(x + 112, y + rh * 0.5, 6, x + 112, y + rh * 0.5, 290);
          aura.addColorStop(0, `rgba(124, 224, 232, ${glow})`);
          aura.addColorStop(1, 'rgba(124, 224, 232, 0)');
          ctx.fillStyle = aura;
          ctx.fillRect(x, y, rw, rh);
        }

        // Subtle inward shadow wall on top-left; whisper-soft cyan catch on bottom-right
        const wall = ctx.createLinearGradient(x + rw * 0.08, y, x + rw * 0.92, y + rh);
        wall.addColorStop(0, 'rgba(1, 9, 17, 0.42)');
        wall.addColorStop(0.40, 'rgba(2, 14, 24, 0.15)');
        wall.addColorStop(0.76, 'rgba(64, 142, 166, 0.025)');
        wall.addColorStop(1, 'rgba(164, 232, 248, 0.08)');
        ctx.strokeStyle = wall;
        ctx.lineWidth = depth * 2;
        ctx.stroke(well);

        // Delicate inner glass lip
        const innerLip = ctx.createLinearGradient(x, y, x + rw, y + rh);
        innerLip.addColorStop(0, 'rgba(1, 10, 18, 0.26)');
        innerLip.addColorStop(0.62, 'rgba(42, 98, 120, 0.02)');
        innerLip.addColorStop(1, 'rgba(196, 244, 255, 0.09)');
        ctx.strokeStyle = innerLip;
        ctx.lineWidth = 1.5;
        ctx.stroke(well);
        ctx.restore();

        // Whisper-quiet outer grazing rim (nearly invisible top-left; gentle grazing light bottom-right)
        const rim = ctx.createLinearGradient(x + rw * 0.14, y, x + rw * 0.86, y + rh);
        rim.addColorStop(0, `rgba(182, 232, 246, ${rimTop})`);
        rim.addColorStop(0.52, 'rgba(126, 188, 208, 0.015)');
        rim.addColorStop(0.80, 'rgba(144, 212, 232, 0.045)');
        rim.addColorStop(1, `rgba(210, 247, 255, ${rimBot})`);
        ctx.strokeStyle = rim;
        ctx.lineWidth = 0.85;
        ctx.stroke(well);
      }

      const canvas = L.ConsoleOptics.bakePlate({
        w, h, ratio: 2, outer,
        tint: fromTitle
          ? ['rgba(7,34,54,.84)', 'rgba(4,22,38,.82)', 'rgba(3,16,30,.88)']
          : ['rgba(9,35,52,.85)', 'rgba(5,22,35,.82)', 'rgba(4,16,28,.89)'],
        centerClear: 0.09,
        grainAlpha: 0.024,
        drawInterior(ctx, cut) {
          // 1. Thick outer optical glass wall & subtle luminous top crown ledge
          const wall = ctx.createLinearGradient(0, 0, w, h);
          wall.addColorStop(0, 'rgba(206, 246, 255, 0.24)');
          wall.addColorStop(0.18, 'rgba(176, 234, 248, 0.06)');
          wall.addColorStop(0.56, 'transparent');
          wall.addColorStop(1, 'rgba(1, 10, 18, 0.48)');
          ctx.strokeStyle = wall;
          ctx.lineWidth = 16;
          ctx.stroke(cut);

          const crown = ctx.createLinearGradient(0, 0, 0, 86);
          crown.addColorStop(0, 'rgba(186, 240, 255, 0.10)');
          crown.addColorStop(0.68, 'rgba(130, 212, 236, 0.025)');
          crown.addColorStop(1, 'rgba(130, 212, 236, 0)');
          ctx.fillStyle = crown;
          ctx.fill(cut);

          // Soft diagonal key-light caustic wash across upper-left shoulder
          const glint = ctx.createLinearGradient(w * 0.06, 0, w * 0.44, h * 0.36);
          glint.addColorStop(0, 'rgba(206, 246, 255, 0.065)');
          glint.addColorStop(0.55, 'rgba(154, 224, 244, 0.018)');
          glint.addColorStop(1, 'rgba(154, 224, 244, 0)');
          ctx.fillStyle = glint;
          ctx.fill(cut);

          // 2. Stratum B: Single restrained recessed Auto-Exposure strip (y=88..200)
          carveWell(ctx, 44, 88, 1092, 112, 14, {
            depth: 5,
            fillTop: 'rgba(2, 14, 24, 0.30)',
            fillBot: 'rgba(5, 24, 38, 0.11)',
            rimTop: 0.025,
            rimBot: 0.14,
            glow: 0.05,
          });

          // 3. Stratum C: ONE unified calm recessed gallery tray (y=212..644) instead of 6 heavy boxes
          carveWell(ctx, 44, 212, 1092, 432, 15, {
            depth: 5.5,
            fillTop: 'rgba(2, 13, 22, 0.24)',
            fillBot: 'rgba(4, 20, 32, 0.09)',
            rimTop: 0.02,
            rimBot: 0.13,
          });

          // Whisper-thin etched glass hairlines inside the unified gallery tray (1 center vertical, 2 row rules)
          const vRule = ctx.createLinearGradient(590, 228, 590, 628);
          vRule.addColorStop(0, 'rgba(182, 232, 248, 0)');
          vRule.addColorStop(0.14, 'rgba(182, 232, 248, 0.09)');
          vRule.addColorStop(0.86, 'rgba(182, 232, 248, 0.09)');
          vRule.addColorStop(1, 'rgba(182, 232, 248, 0)');
          ctx.strokeStyle = vRule;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(590.5, 228);
          ctx.lineTo(590.5, 628);
          ctx.stroke();

          for (const hy of [354.5, 502.5]) {
            const hRule = ctx.createLinearGradient(64, hy, 1116, hy);
            hRule.addColorStop(0, 'rgba(182, 232, 248, 0)');
            hRule.addColorStop(0.10, 'rgba(182, 232, 248, 0.08)');
            hRule.addColorStop(0.46, 'rgba(182, 232, 248, 0.07)');
            hRule.addColorStop(0.50, 'rgba(182, 232, 248, 0.015)');
            hRule.addColorStop(0.54, 'rgba(182, 232, 248, 0.07)');
            hRule.addColorStop(0.90, 'rgba(182, 232, 248, 0.08)');
            hRule.addColorStop(1, 'rgba(182, 232, 248, 0)');
            ctx.strokeStyle = hRule;
            ctx.beginPath();
            ctx.moveTo(64, hy);
            ctx.lineTo(1116, hy);
            ctx.stroke();
          }
        },
        uniformBevel: { inset: 8, thickness: 0.95, alphaTop: 0.36, alphaMid: 0.08, alphaBot: 0.22 },
        edgeAbsorb: 0.48, edgeWidth: 26, innerEdgeLight: 0.10, sheenAlpha: 0.07,
        shadow: [28, 0, 16, 0.54],
        rimWidth: 1.25, rimStops: [0.76, 0.36, 0.14, 0.26, 0.48], darkRimAlpha: 0.32,
        scatterWidth: 4.2, scatterStrength: 0.68,
        hotspots: [
          { x: 158, y: 8, r: 280, width: 2.1, alpha: 0.86, glow: 0.26 },
          { x: 960, y: 12, r: 170, width: 1.2, alpha: 0.40, glow: 0.09, color: '196, 244, 255' },
          { x: 1018, y: 706, r: 210, width: 1.35, alpha: 0.48, glow: 0.13, color: '186, 244, 255' },
        ],
      });
      canvas.className = 'optics-canvas';
      folioSurfaces.set(fromTitle, canvas);
      return canvas;
    },
    nav: L.Shapes.NAV, lobes: L.Shapes.lobes2,
    mountGlass: () => L.Glass.mountAll(sheet), createLevel, ...createFilm(sheet),
  };
  /** Redraw what follows the port. Called whenever the port is rebuilt. */
  function attach(port) {
    const G = L.geometry;
    const run = port.flank(THREAD.from, THREAD.to, THREAD.inset);
    const etch = L.$('#sysEtch', stage);
    etch.setAttribute('viewBox', `0 0 ${port.width} ${port.height}`);
    etch.innerHTML = `
      <defs>
        <linearGradient id="sys-thread" gradientUnits="userSpaceOnUse" x1="0" y1="${THREAD.from}" x2="0" y2="${THREAD.to}">
          <stop offset="0" stop-color="#c4eefc" stop-opacity="0"/>
          <stop offset=".16" stop-color="#c4eefc" stop-opacity=".42"/>
          <stop offset=".84" stop-color="#c4eefc" stop-opacity=".42"/>
          <stop offset="1" stop-color="#c4eefc" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path class="sys-thread" d="${G.toPath(run, false)}" stroke="url(#sys-thread)"/>`;

    // Where she waits while the sheet is open: midway between the film and the
    // far edge of the port, or as near to that as the port has room for.
    const film = BOX.left + 966;
    const edge = port.width - 22;
    const shift = Math.min((film + edge) / 2 - port.width / 2, port.width / 2 - 22 - LUTIE.clear - LUTIE.half * LUTIE.back);
    stage.style.setProperty('--sys-shift', `${Math.round(shift)}px`);
    stage.style.setProperty('--sys-back', LUTIE.back);
  }

  return {
    attach,
    hasPanel: () => Boolean(panel),
    open(index) {
      if (!panel) {
        L.Glass.mount(entry);
        panel = mountSystemPanel(sheet, host);
      }
      panel.open(index);
    },
    close: () => panel?.close(),
    openFolio(mode = 'save', options) {
      folio ??= mountSaveFolio(root, host);
      folio.open(mode, options);
    },
    closeFolio: returnFocus => folio?.close(returnFocus),
  };
}
