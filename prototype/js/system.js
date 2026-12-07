import { mountSystemPanel } from './runtime/system-panel.js';
import { createGame } from './runtime/browser/store-v3.js';
import { downloadSave } from './save-download.js';

/* Native drawing services for the Vue settings sheet. Glass, liquid and the
   port layout use the same stage coordinates as the observation chamber. */
export function installSystem(L, game) {
  'use strict';

  const BOX = { left: 40, top: 172 };
  const THREAD = { from: 214, to: 722, inset: 44 };
  const TRAVEL = 12;
  const LUTIE = { half: 278, back: 0.93, clear: 20 };
  let stage;
  let panel;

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
      setLive(on) { channel.live = on; },
      dispose: channel.dispose,
    };
  }

  function init(stageEl) {
    stage = stageEl;
    const sheet = L.$('#sheet', stage);
    const records = game.records ?? createGame(); // Legacy preview fixtures stay in memory.
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    function applySettings() {
      const p = records.settings;
      stage.style.setProperty('--fx-caustics', String(p.caustics / 0.7));
      stage.style.setProperty('--fx-motes', String(p.motes));
      stage.dataset.raster = p.raster ? 'on' : 'off';
      stage.dataset.senseStyle = p.vivid ? 'vivid' : 'soft';
      stage.dataset.fontScale = p.largeFont ? 'large' : 'normal';
      L.reducedMotion = p.reducedMotion || motion.matches;
      stage.toggleAttribute('data-reduced-motion', L.reducedMotion);
      L.store.set('parallax', L.reducedMotion ? 0 : p.parallax / 0.5);
      L.store.set('pace', Math.pow(2, 1 - p.pace * 2));
      L.store.set('autoAdvance', p.autoAdvance);
      L.store.set('dwellMs', (1 + p.dwell * 5) * 1000);
      L.store.set('shortSeason', p.shortSeason);
    }
    applySettings();
    motion.addEventListener('change',applySettings);
    panel = mountSystemPanel(sheet, {
      stage, store: L.store, run: game, records, legacy: !game.records,
      confirm: options => L.Confirm.ask(options),
      notify: message => L.Feedback?.banner('archive','archive',message),
      restore: fn => L.Feedback.restore(fn), download: downloadSave, applySettings,
      enterLoaded: () => { L.Title?.enterLoaded(); panel.close(); L.Theatre.restorePlace(); },
      nav: L.Shapes.NAV, lobes: L.Shapes.lobes2,
      mountGlass: () => L.Glass.mountAll(sheet), createLevel, ...createFilm(sheet),
    });
  }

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

  L.System = { init, attach, open: index => panel.open(index), close: () => panel.close(), toggle: () => panel.toggle() };
}
