import { mountSystemPanel } from './runtime/system-panel.js';
import { yearStamp } from './season-brief.js';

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
    // Keep the settings sheet open until the player has confirmed the reset.
    sheet.addEventListener('click', async e => {
      if (!e.target.closest('.row__restart')) return;
      e.stopImmediatePropagation();
      const run = game.get();
      if (await L.Confirm.restart('返回设置', game.demoStart) && game.get() === run) {
        L.Feedback.restore(() => game.reset());
        panel.close();
      }
    }, true);
    panel = mountSystemPanel(sheet, {
      stage, store: L.store, run: game, nav: L.Shapes.NAV, lobes: L.Shapes.lobes2,
      mountGlass: () => L.Glass.mountAll(sheet), createLevel, ...createFilm(sheet),
    });

    // The shared settings panel owns its controls. This game's save row uses the archive stamp.
    const sharedRecord = sheet.querySelector('.row--record .row__note');
    const record = document.createElement('p');
    record.className = 'row__note';
    sharedRecord.hidden = true;
    sharedRecord.after(record);
    const clock = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeStyle: 'medium' });
    function printRecord(run) {
      const reset = sheet.querySelector('.row__restart');
      if (reset) {
        if (game.canReset !== undefined) reset.disabled = !game.canReset;
        if (game.demoStart !== undefined) reset.textContent = game.demoStart ? '重置本轮 · 返回 CYCLE 02' : '重置本轮 · 返回 CYCLE 01';
      }
      const saved = game.savedAt === null ? '尚未保存' : '保存于 ' + clock.format(game.savedAt);
      record.textContent = `${yearStamp(run.slice)} · 快照 ${run.snapshots.length} 段 · ${saved}`;
    }
    printRecord(game.get());
    game.subscribe(printRecord);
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

  L.System = { init, attach, open: index => panel.open(index === 2 ? 3 : index), close: () => panel.close(), toggle: () => panel.toggle() };
}
