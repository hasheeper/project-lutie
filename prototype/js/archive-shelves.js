import { esc, stamp, stageNames, captionFor, endingCamera, titleOf, tube, coreCanvas, printCard, printCores, playEnding, renderChronicle, spectrumSummary } from './ending-exhibit.js';
import { spectrumColour } from './spectrum-ink.js';
import { cameraKey, placeNames, endingArt } from './scene-backgrounds.js';

const SHELVES = [
  { id: 'cabinet', zh: '晶核静置柜', en: 'CORE CABINET' },
  { id: 'canon',   zh: '终局手记',   en: 'FINALE FOLIO' },
  { id: 'wild',    zh: '未录余响',   en: 'UNCATALOGUED' },
];
const SHELF_IDS = new Set(SHELVES.map(s => s.id));
const pad2 = n => String(n ?? 0).padStart(2, '0');

export function archiveShelves(game) {
  let left, right, refresh, archiveTab, page = 0, index = 0, volume = 0, section, signature = '';
  let lastEpoch = game.sessionEpoch, lastHead = game.checkpointId ?? '';
  const detailCache = new Map();
  const inFlight = new Map();
  const failedKeys = new Set();

  function clearDetails() {
    detailCache.clear();
    inFlight.clear();
    failedKeys.clear();
    signature = '';
  }
  function syncSession() {
    const epoch = game.sessionEpoch, head = game.checkpointId ?? '';
    if (epoch !== lastEpoch || head !== lastHead) {
      lastEpoch = epoch;
      lastHead = head;
      clearDetails();
    }
  }
  if (typeof game.onSessionReset === 'function') {
    game.onSessionReset(() => {
      lastEpoch = game.sessionEpoch;
      lastHead = game.checkpointId ?? '';
      clearDetails();
    });
  }
  const cacheKeyFor = record => `${game.sessionEpoch}:${game.checkpointId ?? ''}:${record?.id ?? ''}`;
  const isSummary = record => Boolean(record?.replaySummary && record.id && typeof game.readReplay === 'function');
  function fetchDetail(record) {
    if (!isSummary(record)) return Promise.resolve(record);
    syncSession();
    const key = cacheKeyFor(record);
    if (detailCache.has(key)) return Promise.resolve(detailCache.get(key));
    if (inFlight.has(key)) return inFlight.get(key);
    const epoch = game.sessionEpoch, head = game.checkpointId ?? '';
    const req = Promise.resolve(game.readReplay(record.id))
      .then(full => {
        if (game.sessionEpoch !== epoch || (game.checkpointId ?? '') !== head) return null;
        if (full && full.stage) {
          detailCache.set(key, full);
          failedKeys.delete(key);
          signature = '';
          refresh?.();
          return full;
        }
        failedKeys.add(key);
        signature = '';
        refresh?.();
        return null;
      })
      .catch(() => {
        if (game.sessionEpoch === epoch && (game.checkpointId ?? '') === head) {
          failedKeys.add(key);
          signature = '';
          refresh?.();
        }
        return null;
      })
      .finally(() => { inFlight.delete(key); });
    inFlight.set(key, req);
    return req;
  }

  const stagesFor = view => Object.keys(stageNames).filter(id => !['NORLENS','REVERSAL'].includes(id) || view.canonArchive[id]?.length);
  const pageSize = tab => tab === 'cabinet' ? 4 : 5;
  const unlocked = () => game.get().metaUnlocked;

  function shelfTrack(tab) {
    return (
      '<div class="cslot-filter-groove cslot-filter-groove--shelves" role="tablist" aria-label="历代封存分类">' +
        SHELVES.map(s => {
          const on = tab === s.id;
          return (
            `<button type="button" class="cslot-chip cslot-chip--shelf${on ? ' is-on' : ''}" role="tab" aria-selected="${on}" data-arch-tab="${s.id}">` +
              `<span class="cslot-chip__text"><b>${s.zh}</b><i>${s.en}</i></span>` +
            '</button>'
          );
        }).join('') +
      '</div>'
    );
  }

  function detailField(icon, label, valueHtml, detail = '') {
    return (
      `<div class="relic-field"><dt>${window.Lutie.Icons.ui(icon)}${label}</dt>` +
      `<dd class="relic-field__val"><span class="relic-field__value">${valueHtml}</span></dd>` +
      `<dd class="relic-field__sub">${detail ? esc(detail) : ''}</dd></div>`
    );
  }

  function render(tab, head) {
    syncSession();
    if (section !== tab) { section = tab; page = index = volume = 0; signature = ''; }
    if (!unlocked() || !SHELF_IDS.has(tab)) return false;

    const L = window.Lutie;
    const v = game.get();
    const stages = stagesFor(v);
    const size = pageSize(tab);
    const entries = tab === 'cabinet' ? v.cabinet : tab === 'wild' ? v.wildArchive : stages;
    const maxPage = tab === 'canon' ? 0 : Math.max(0, Math.ceil(entries.length / size) - 1);
    page = Math.min(page, maxPage);
    index = Math.min(index, Math.max(0, entries.length - 1));

    const core = tab === 'cabinet' && entries[index];
    const records = tab === 'canon' ? (v.canonArchive[stages[index]] ?? []) : [];
    volume = Math.max(0, Math.min(volume, Math.max(0, records.length - 1)));
    const rawRecord = core
      ? [...Object.values(v.canonArchive).flat(), ...v.wildArchive]
          .find(r => r.runIndex === core.runIndex && r.coreIds.includes(core.id))
      : tab === 'wild' ? entries[index] : records[volume];
    const detailKey = rawRecord ? cacheKeyFor(rawRecord) : '';
    const cachedDetail = rawRecord && isSummary(rawRecord) ? detailCache.get(detailKey) : null;
    const record = cachedDetail ?? rawRecord;
    const loadingDetail = Boolean(!core && rawRecord && isSummary(rawRecord) && !cachedDetail && !failedKeys.has(detailKey));
    const failedDetail = Boolean(!core && rawRecord && isSummary(rawRecord) && !cachedDetail && failedKeys.has(detailKey));
    if (loadingDetail) void fetchDetail(rawRecord);

    const detailState = cachedDetail ? 'full' : failedDetail ? 'err' : loadingDetail ? 'loading' : 'local';
    const key = [game.sessionEpoch, game.checkpointId ?? '', v.runIndex, tab, page, index, volume, entries.length, v.snapshotCount, detailState].join('/');
    if (signature === key && left.querySelector('.shelf-display')) return true;
    signature = key;

    const pick = (i, cls, body) =>
      `<button type="button" class="${cls}" data-shelf-index="${i}" aria-pressed="${index === i}">${body}</button>`;
    const offset = page * size;
    const still = rec => {
      const art = endingArt[rec?.stage?.visualTheme];
      if (art) return `<img src="${esc(art)}" alt="" loading="lazy" decoding="async" data-ending-cg="1">`;
      return L.ConsoleMap.roomPhoto(endingCamera(rec, game))?.outerHTML ?? '';
    };

    let exhibits = '';
    if (tab === 'canon') {
      exhibits = stages.map((id, i) => {
        const list = v.canonArchive[id] ?? [];
        const last = list.at(-1);
        const viewport = last
          ? `<i class="shelf-aperture" data-theme="${esc(last.stage.visualTheme)}">${still(last)}</i>`
          : `<i class="shelf-aperture is-unreached">${L.Icons.ui('archive')}</i>`;
        return pick(i, `canon-card${last ? ' is-reached' : ' is-empty'}`,
          `${viewport}<span class="canon-card__title">${stageNames[id]}</span>` +
          `<small>${last ? stamp(last.runIndex) : '尚未抵达'}</small>`);
      }).join('');
    } else if (tab === 'cabinet') {
      const slice = entries.slice(offset, offset + size);
      exhibits = Array.from({ length: size }, (_, k) => {
        const idx = offset + k;
        const entry = slice[k];
        if (!entry) {
          return (
            '<div class="cabinet-bay cabinet-bay--empty" aria-hidden="true">' +
              `<div class="cabinet-bay__chamber"><em class="cabinet-bay__num">${pad2(idx + 1)}</em><span class="cabinet-bay__vacant"></span></div>` +
              '<div class="cabinet-bay__plinth"><span class="cabinet-bay__dash"></span></div>' +
            '</div>'
          );
        }
        const rgb = (spectrumColour(entry.spectrum) ?? [140, 208, 255]).map(Math.round).join(',');
        return (
          `<button type="button" class="cabinet-bay vitrine-bay${entry.isMind ? ' is-mind' : ''}" data-shelf-index="${idx}" aria-pressed="${index === idx}" style="--tube-rgb:${rgb}">` +
            '<div class="cabinet-bay__chamber">' +
              '<i class="cabinet-bay__spot" aria-hidden="true"></i>' +
              `<em class="cabinet-bay__num">${pad2(idx + 1)}</em>` +
              `<div class="vitrine-bay__vessel">${tube(entry, k)}</div>` +
              '<i class="cabinet-bay__pool" aria-hidden="true"></i>' +
            '</div>' +
            '<div class="cabinet-bay__plinth">' +
              `<b class="vitrine-bay__name">${esc(entry.name)}</b>` +
              `<small>${stamp(entry.runIndex)}</small>` +
            '</div>' +
          '</button>'
        );
      }).join('');
    } else {
      exhibits = entries.slice(offset, offset + size).map((entry, k) => {
        const idx = offset + k;
        return pick(idx, 'wild-card',
          `<i class="shelf-paper">${still(entry)}</i>` +
          '<span class="wild-card__meta">' +
            `<b>${esc(entry.stage.subtitleNode?.name || entry.stage.title)}</b>` +
            `<small>${stamp(entry.runIndex)}</small>` +
          '</span>');
      }).join('');
    }

    const emptyCopy = tab === 'cabinet'
      ? '封存的晶核会沉在这里。'
      : '尚未收录未编目的终局。';

    const pager = maxPage
      ? `<div class="folio-pager"><button type="button" data-page="-1"${!page ? ' disabled' : ''}>上一架</button>` +
        `<span>${pad2(page + 1)} / ${pad2(maxPage + 1)}</span>` +
        `<button type="button" data-page="1"${page === maxPage ? ' disabled' : ''}>下一架</button></div>`
      : '';

    const rackHtml = tab === 'cabinet' && entries.length
      ? '<div class="cabinet-case">' +
          `<div class="shelf-rack shelf-rack--cabinet">${exhibits}</div>` +
        '</div>'
      : `<div class="shelf-rack shelf-rack--${tab}">${exhibits || `<p class="shelf-empty">${emptyCopy}</p>`}</div>`;

    left.innerHTML = head + shelfTrack(tab) +
      `<section class="shelf-display" data-shelf="${tab}">${rackHtml}${pager}</section>`;

    // ── Right Detail Sheet ────────────────────────────────────────────────
    let action = '';
    if (record) {
      action =
        '<div class="archive-cta-cradle"><button class="cslot-cta relic-file__action" type="button" data-ending-play>' +
          L.Icons.ui('play') +
          '<span class="cslot-cta__stack"><span class="cslot-cta__zh">' + (core ? '重温此轮尾声' : '重温尾声') + '</span>' +
          '<span class="cslot-cta__en" lang="en">REPLAY</span></span>' +
          L.Icons.ui('next') +
        '</button></div>';
    }

    if (core) {
      const place = core.snapshot.location && placeNames[cameraKey(core.snapshot.location)];
      const spec = spectrumSummary(core.spectrum);
      const anchors = (core.parentAnchors ?? []).join(' · ');
      const reticle = L.Icons.reticle(coreCanvas(core.id), { seed: core.id, tone: 'cyan', partialScale: true });
      const kindZh = core.isMind ? '心智晶核' : '概念晶核';
      const kindEn = core.isMind ? 'MIND CORE' : 'CONCEPT CORE';
      const quote = core.snapshot.quote || '';
      const fields =
        '<dl class="relic-fields">' +
          detailField('archive', '封存自', esc(stamp(core.runIndex)), place || '') +
          detailField('tide', '光谱质地', esc(spec.label)) +
          (anchors ? detailField('cognition', '源起星辰', esc(anchors)) : '') +
        '</dl>';
      right.innerHTML =
        '<article class="relic-file shelf-detail shelf-detail--core" data-state="recorded" aria-label="晶核详情">' +
          '<div class="relic-file__body">' +
            `<header class="archive-stamp"><span>${kindZh}<i class="archive-stamp__en" lang="en">${kindEn}</i></span><small>${pad2(index + 1)} / ${pad2(entries.length)}</small></header>` +
            '<header class="relic-hero">' +
              `<div class="relic-lens shelf-core-lens" aria-hidden="true">${reticle}</div>` +
              `<div class="relic-name"><h3>${esc(core.name)}</h3>${quote ? `<p>${esc(quote)}</p>` : ''}</div>` +
            '</header>' +
            fields +
          '</div>' + action +
        '</article>';
    } else if (record) {
      const volPager = records.length > 1
        ? `<div class="shelf-vol-pager"><button type="button" data-volume="-1"${!volume ? ' disabled' : ''}>‹</button>` +
          `<span>${volume + 1} / ${records.length}</span>` +
          `<button type="button" data-volume="1"${volume === records.length - 1 ? ' disabled' : ''}>›</button></div>`
        : '';
      const sealedCores = (record.coreIds ?? [])
        .map(id => v.cabinet.find(c => c.id === id))
        .filter(Boolean);
      const sealedRow = sealedCores.length
        ? '<div class="shelf-sealed-line">' +
            `<span class="shelf-sealed-line__label">${L.Icons.ui('cognition')}此轮封存</span>` +
            `<span class="shelf-sealed-line__value">${sealedCores.map(c => esc(c.name)).join(' · ')}</span>` +
          '</div>'
        : '';
      const metaText = record.stage.isWild
        ? `${stamp(record.runIndex)}　·　未归档`
        : stamp(record.runIndex);
      const printsHtml = record.stage.keySnapshots.length
        ? '<div class="ending-prints">' + record.stage.keySnapshots.map(c => printCard(c, record, game)).join('') + '</div>'
        : '';
      const chronicleHtml = renderChronicle(record.runChronicle, { loading: loadingDetail, failed: failedDetail });
      const body =
        '<header class="shelf-detail-head">' +
          `<div class="shelf-detail-head__meta"><small>${metaText}</small>${volPager}</div>` +
          '<h2>'+esc(titleOf(record))+'</h2><p class="ending-caption">'+esc(captionFor(record.stage.stageId))+'</p>' +
        '</header>' +
        printsHtml +
        chronicleHtml +
        sealedRow + (record.gmNote ? '<p class="shelf-provenance">'+esc(record.gmNote)+'</p>' : '');
      right.innerHTML = `<article class="archive-sheet shelf-detail shelf-detail--ending" data-detail="${tab}"><div class="archive-sheet__body">${body}</div>${action}</article>`;
    } else {
      const title = tab === 'canon' ? stageNames[stages[index]] : SHELVES.find(s => s.id === tab)?.zh || '';
      const reticle = L.Icons.reticle(L.Icons.ui('archive'), { seed: title, tone: 'cyan', partialScale: true });
      const body =
        '<div class="shelf-empty-detail">' +
          `<div class="relic-lens" aria-hidden="true">${reticle}</div>` +
          `<h2>${esc(title)}</h2>` +
          '<p class="shelf-provenance">尚无封存记录</p>' +
        '</div>';
      right.innerHTML = `<article class="archive-sheet shelf-detail" data-detail="${tab}"><div class="archive-sheet__body">${body}</div></article>`;
    }

    printCores(left, v.cabinet);
    printCores(right, v.cabinet);

    const trigger = right.querySelector('[data-ending-play]');
    trigger?.addEventListener('click', async () => {
      if (trigger.disabled) return;
      const epoch = game.sessionEpoch, checkpoint = game.checkpointId ?? '';
      let target = record;
      if (isSummary(target)) {
        trigger.disabled = true;
        try { target = await fetchDetail(target); }
        finally { trigger.disabled = false; }
        if (!target || game.sessionEpoch !== epoch || (game.checkpointId ?? '') !== checkpoint) return;
      }
      playEnding(target, game, trigger, () => {
        L.Console.open('archive');
        right.querySelector('[data-ending-play]')?.focus({ preventScroll: true });
      }, '返回档案');
    });
    return true;
  }

  function attach(l, r, draw, getTab) {
    left = l; right = r; refresh = draw; archiveTab = getTab;
    function change(e) {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.page) { page += Number(b.dataset.page); index = page * pageSize(archiveTab()); }
      else if (b.dataset.shelfIndex !== undefined) { index = Number(b.dataset.shelfIndex); volume = 0; }
      else if (b.dataset.volume) volume += Number(b.dataset.volume);
      else return;
      refresh();
      (b.dataset.volume ? right.querySelector('[data-ending-play]') : left.querySelector(`[data-shelf-index="${index}"]`))?.focus({ preventScroll: true });
    }
    left.addEventListener('click', change);
    right.addEventListener('click', change);
    left.addEventListener('keydown', e => {
      if (!e.target.closest('[data-shelf-index]') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const tab = archiveTab();
      const n = tab === 'cabinet' ? game.get().cabinet.length : tab === 'canon' ? stagesFor(game.get()).length : game.get().wildArchive.length;
      index = Math.max(0, Math.min(n - 1, index + (e.key === 'ArrowLeft' ? -1 : 1)));
      page = tab === 'canon' ? 0 : Math.floor(index / pageSize(tab));
      volume = 0;
      e.preventDefault();
      refresh();
      left.querySelector(`[data-shelf-index="${index}"]`)?.focus({ preventScroll: true });
    });
  }

  return { attach, render, nav: () => '', unlocked };
}
