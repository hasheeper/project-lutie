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
export function installSystem(L, game, stage, applySettings, enterLoaded, llmDebug) {
  'use strict';

  const BOX = { left: 40, top: 172 };
  const THREAD = { from: 214, to: 722, inset: 44 };
  const TRAVEL = 12;
  const LUTIE = { half: 278, back: 0.93, clear: 20 };
  let panel, folio;

  function createFilm(sheetEl, shape, tongue, prefix) {
    let base = null;
    const faces = [];

    function face(i) {
      if (faces[i]) return faces[i];
      if (!base) base = L.Blob.field(shape, L.Glass.padding(shape.optics), shape.cell);
      const grown = L.Blob.field({ w: shape.w, h: shape.h, parts: [tongue(i)] }, base.pad, base.cell, base.raw);
      faces[i] = L.Glass.surface(L.Glass.build(`${prefix}${i}`, shape, grown));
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
  const folioEntry = L.$('#folioEntry', stage);
  const film = createFilm(sheet, L.Shapes.sheet, L.Shapes.tongue, 'sheet');
  const folioFilm = createFilm(root, L.Shapes.folioSheet, L.Shapes.folioTongue, 'folio');
  const host = {
    stage, store: L.store, run: game, records, capabilities: records?.capabilities, legacy: !game.records, llmDebug,
    confirm: options => L.Confirm.ask(options),
    choose: options => L.Confirm.choose(options),
    notify: message => L.Feedback?.banner('archive','archive',message),
    restore: fn => L.Feedback ? L.Feedback.restore(fn) : fn(), download: downloadSave, applySettings,
    enterLoaded,
    hostedFolio: records?.hostedFolio, openLauncher: records?.openLauncher,
    inTitleMenu: () => Boolean(L.Title?.inMenu()),
    refreshTitle: () => { if (L.Title?.isOpen()) L.Title.refresh(); },
    validateBackup: parseBackup,
    resolveScene(key) {
      return { src: L.ConsoleMap?.thumbUrl(key) ?? sceneArt[key] ?? sceneArt.pool,
        place: placeNames[key] ?? placeNames.pool };
    },
    folioNav: L.Shapes.FOLIO_NAV,
    mountFolioGlass: () => L.Glass.mountAll(root),
    warmFolioFace: folioFilm.warmFace, showFolioFace: folioFilm.showFace,
    nav: L.Shapes.NAV, lobes: L.Shapes.lobes2,
    mountGlass: () => L.Glass.mountAll(sheet), createLevel, ...film,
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
    const folioBack = 0.88;
    const folioShift = Math.min((36 + 1112 + edge) / 2 - port.width / 2,
      edge - port.width / 2 - LUTIE.clear - LUTIE.half * folioBack);
    stage.style.setProperty('--folio-shift', Math.round(folioShift) + 'px');
    stage.style.setProperty('--folio-back', folioBack);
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
    hasFolio: () => Boolean(folio),
    openFolio(mode = 'save', options) {
      if (records?.capabilities?.manualSaves === false) return;
      if (!folio) {
        L.Glass.mount(folioEntry);
        folio = mountSaveFolio(root, host);
      }
      folio.open(mode, options);
    },
    closeFolio: () => folio?.close(),
  };
}
