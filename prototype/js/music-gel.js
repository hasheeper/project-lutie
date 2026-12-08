const PEEK_MS = 4200;

export function installMusicGel(L, { stage }) {
  const btn = L.$('#musicEntry', stage);
  const titleEl = L.$('#musicTitle', stage);
  const artistEl = L.$('#musicArtist', stage);
  if (!btn || !titleEl || !artistEl) return null;

  let current = null;
  let lastPeekedSlug = '';
  let pendingPeekSlug = '';
  let peekTimer = 0;
  let openingTimer = 0;
  let hovered = false;
  let focused = false;

  function isHudVisible() {
    const mode = L.store.get('mode');
    return (
      stage.dataset.route === 'play' &&
      !stage.dataset.opening &&
      !stage.hasAttribute('data-memory-replay') &&
      mode !== 'system' &&
      mode !== 'folio'
    );
  }

  function canSkipNow(state) {
    return Boolean(
      state?.playing &&
      state?.canSwitch &&
      state.slotKey === 'window' &&
      L.store.get('mode') === 'observe' &&
      !stage.dataset.room &&
      !stage.dataset.opening &&
      !stage.dataset.modal &&
      !stage.hasAttribute('data-memory-replay'),
    );
  }

  function hidePeek() {
    clearTimeout(peekTimer);
    peekTimer = 0;
    btn.classList.remove('is-peeking');
  }

  function scheduleHide() {
    clearTimeout(peekTimer);
    peekTimer = setTimeout(() => {
      peekTimer = 0;
      if (!hovered && !focused) btn.classList.remove('is-peeking');
    }, PEEK_MS);
  }

  function triggerPeek() {
    if (!btn.dataset.hasTrack || !isHudVisible()) return;
    btn.classList.add('is-peeking');
    scheduleHide();
  }

  function syncAffordance() {
    const muted = Boolean(L.Audio?.isBgmMuted?.());
    btn.dataset.muted = muted ? 'true' : 'false';
    const skippable = canSkipNow(current);
    btn.dataset.canSkip = skippable ? 'true' : 'false';
    if (current?.slug) {
      const base = `正在播放 ${current.title}${current.artist ? ` · ${current.artist}` : ''}`;
      btn.setAttribute('aria-label', skippable ? `${base}，点击切换下一首` : base);
    } else {
      btn.setAttribute('aria-label', '当前音乐');
    }
    if (!isHudVisible()) hidePeek();
  }

  function applyState(state) {
    current = state && state.slug ? state : null;
    if (!current) {
      delete btn.dataset.hasTrack;
      delete btn.dataset.track;
      btn.dataset.playing = 'false';
      titleEl.textContent = '';
      artistEl.textContent = '';
      hidePeek();
      syncAffordance();
      return;
    }

    const isNewTrack = current.slug !== lastPeekedSlug;
    btn.dataset.hasTrack = 'true';
    btn.dataset.track = current.slug;
    btn.dataset.playing = current.playing ? 'true' : 'false';
    titleEl.textContent = current.title;
    artistEl.textContent = current.artist;
    syncAffordance();

    if (current.playing && isNewTrack) {
      if (isHudVisible()) {
        lastPeekedSlug = current.slug;
        pendingPeekSlug = '';
        triggerPeek();
      } else {
        pendingPeekSlug = current.slug;
      }
    }
  }

  function flushPendingPeek() {
    syncAffordance();
    if (!pendingPeekSlug || !current?.playing || current.slug !== pendingPeekSlug || !isHudVisible()) return;
    clearTimeout(openingTimer);
    openingTimer = setTimeout(() => {
      openingTimer = 0;
      if (!pendingPeekSlug || !current?.playing || current.slug !== pendingPeekSlug || !isHudVisible()) return;
      lastPeekedSlug = current.slug;
      pendingPeekSlug = '';
      triggerPeek();
    }, 620);
  }

  btn.addEventListener('pointerenter', () => {
    hovered = true;
    clearTimeout(peekTimer);
    peekTimer = 0;
  });

  btn.addEventListener('pointerleave', () => {
    hovered = false;
    if (!focused && btn.classList.contains('is-peeking')) {
      btn.classList.remove('is-peeking');
    }
  });

  btn.addEventListener('focusin', () => {
    focused = true;
    clearTimeout(peekTimer);
    peekTimer = 0;
  });

  btn.addEventListener('focusout', () => {
    focused = false;
    if (!hovered && btn.classList.contains('is-peeking')) {
      btn.classList.remove('is-peeking');
    }
  });

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (btn.dataset.canSkip !== 'true') return;
    const switched = L.Audio?.nextBgm?.();
    if (!switched) return;
    btn.classList.remove('is-popped');
    void btn.offsetWidth;
    btn.classList.add('is-popped');
  });

  btn.addEventListener('animationend', (e) => {
    if (e.animationName === 'wobble') btn.classList.remove('is-popped');
  });

  const unsubBgm = L.Audio?.onBgmChange?.(applyState);
  const unsubMode = L.store.on('mode', flushPendingPeek, true);
  const observer = new MutationObserver(flushPendingPeek);
  observer.observe(stage, {
    attributes: true,
    attributeFilter: ['data-route', 'data-room', 'data-opening', 'data-modal', 'data-memory-replay'],
  });

  const initial = L.Audio?.bgmState?.();
  if (initial?.slug) applyState(initial);
  else syncAffordance();

  const api = {
    peek: triggerPeek,
    sync: syncAffordance,
    dispose() {
      clearTimeout(peekTimer);
      clearTimeout(openingTimer);
      unsubBgm?.();
      unsubMode?.();
      observer.disconnect();
    },
  };
  L.MusicGel = api;
  return api;
}
