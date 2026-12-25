import { createPlaybackContext } from "./core/playback-context.js";
import { clamp } from "./core/params.js";
const terminalModes = new Set(['map', 'web', 'archive']);
const starCue = { perception: 'web.star.p', knowledge: 'web.star.k', mind: 'web.star.m' };
const dialogueControl = '.dialog-tools button, .dialog-backlog button, .dialog-restore button';
const folioControl = '#saveFolio button';
const titleControl = '.title-btn';
const gelControl = [
    'button.bubble:not(#mapEntry):not(#webEntry):not(#archiveEntry):not(#musicEntry)',
    '#musicEntry[data-can-skip="true"]',
    'button.choice',
    'button[data-glass^="bubble"]',
    '#viewSwitch',
    '#vitalFace',
    '#briefTrigger',
    '#ledgerRead',
    '#ledgerEnter',
    '#sheet button',
    '#openingSkip',
    dialogueControl, folioControl,
].join(',');
const terminalControl = [
    '.web__node[data-state="lit"]', '#console button', '#web button:not(.web__node)',
    'button[data-answer]',
].join(',');
const terminalExitControl = '#consoleBack, [data-console-close], [data-answer="accept"]';
const hydrationCeiling = { critical: 0.25, parched: 0.4, steady: 0.7, brim: 1 };
const pressureRange = { calm: [0, 0.39], lively: [0.4, 0.68], strained: [0.73, 0.94], overload: [0.95, 1] };
export function soundSpace(title, room, mode, view, opening, nursery) {
    const sheet = mode === 'system' || mode === 'folio';
    if (title === 'open' || title === 'leaving' || title === 'system' || title === 'folio') {
        return { base: 'title', overlay: sheet ? 'system_sheet' : 'none', sense: false };
    }
    if (nursery === 'dormant')
        return { base: 'dormant', overlay: 'none', sense: false };
    if (nursery === 'sculpt' || opening === 'scene') {
        return { base: 'opening', overlay: sheet ? 'system_sheet' : 'none', sense: false };
    }
    const base = room === 'living' || room === 'bedroom' ? 'shore_living' : room ? 'shore_other' : 'window';
    const overlay = sheet ? 'system_sheet' : terminalModes.has(mode) ? 'terminal' : 'none';
    return { base, overlay, sense: view === 'sense' };
}
export function soundVitals({ vitals, nodes, cycle, slice, waning }) {
    const [low, high] = pressureRange[vitals.pressure.kind];
    const resolvedSlice = slice ?? waning?.slice;
    return {
        cycle,
        ...(resolvedSlice !== undefined && { slice: resolvedSlice }),
        starCount: nodes.filter((node) => node.alive).length,
        hydration: clamp(vitals.hydrationFill, 0, hydrationCeiling[vitals.hydration.kind]),
        pressure: clamp(vitals.pressureFill, low, high),
    };
}
export function installAudio(L, game, store) {
    const stage = document.querySelector('#stage');
    const params = new URLSearchParams(location.search);
    const nurseryPreview = params.get('preview') === 'nursery';
    const silent = !nurseryPreview && (params.has('preview') || stage.hasAttribute('data-preview'));
    const listeners = new AbortController();
    const { signal } = listeners;
    const unsubs = [];
    const bgmListeners = new Set();
    let unsubDeck;
    let ctx;
    let sound;
    let playing = false;
    let settings = game.settings;
    let space = readSpace();
    let gelPointer;
    let gelDownAt = 0;
    let dragging = false;
    let lastHoverAt = 0;
    let lastConfirmAt = 0;
    let lastTitleEnterAt = 0;
    let hoverMuteUntil = 0;
    let voiceSuppressUntil = 0;
    let hoverArmed = true;
    let lastHovered = null;
    let lastHoveredKey = '';
    let lastActionX = -1;
    let lastActionY = -1;
    let pendingCue;
    const replies = new Set();
    let waitCount = 0;
    let releaseWaitHold;
    let nursery = stage.dataset.nursery;
    function controlKey(el) {
        if (!el)
            return '';
        const d = el.dataset;
        return (d.titleAction ||
            d.archTab ||
            d.archSense ||
            d.archAction ||
            d.consoleTab ||
            d.zone ||
            d.concept ||
            d.relicId ||
            d.snapIdx ||
            d.logIdx ||
            d.mapAction ||
            d.answer ||
            el.id ||
            el.textContent?.trim().slice(0, 32) ||
            '');
    }
    function readSpace() {
        const { title, room, opening, nursery } = stage.dataset;
        return soundSpace(title, room ?? '', store.get('mode'), store.get('view'), opening, nursery);
    }
    function trigger(cue, x, variant) {
        if (playing && !document.hidden)
            sound?.trigger(cue, undefined, x, variant);
    }
    function playOrQueue(play, nursery = false) {
        if (document.hidden || signal.aborted)
            return;
        if (playing)
            play();
        else if (ctx)
            pendingCue = { play, at: performance.now(), nursery };
    }
    function triggerOrQueue(cue, x = 0.5) {
        playOrQueue(() => trigger(cue, x));
    }
    function cancelReplies() {
        for (const timer of replies)
            window.clearTimeout(timer);
        replies.clear();
        if (pendingCue?.nursery)
            pendingCue = undefined;
    }
    function syncWaitHold() {
        if (waitCount > 0 && sound && !releaseWaitHold) {
            releaseWaitHold = sound.holdBackground();
        }
        else if ((waitCount === 0 || !sound) && releaseWaitHold) {
            const release = releaseWaitHold;
            releaseWaitHold = undefined;
            release();
        }
    }
    function nurserySound(cue, x, variant, reply = false) {
        // DOM changes can precede the observer callback by one turn.
        refreshSpace();
        const live = space.base === 'opening';
        const mechanical = cue === 'world.pane.tap' || cue === 'nursery.dial.tick';
        if (!live && !(space.base === 'dormant' && mechanical))
            return;
        playOrQueue(() => {
            const voice = sound?.trigger(cue, undefined, x, variant);
            if (!voice || !live || !reply)
                return;
            const timer = window.setTimeout(() => {
                replies.delete(timer);
                if (readSpace().base === 'opening')
                    trigger('nursery.orb.bloop', x);
            }, 150);
            replies.add(timer);
        }, true);
    }
    function disarmHover(x, y, muteMs = 360) {
        hoverArmed = false;
        hoverMuteUntil = Math.max(hoverMuteUntil, performance.now() + muteMs);
        if (x !== undefined && y !== undefined) {
            lastActionX = x;
            lastActionY = y;
        }
    }
    function refreshSpace() {
        const next = readSpace();
        if (nursery !== stage.dataset.nursery || next.base !== space.base)
            cancelReplies();
        nursery = stage.dataset.nursery;
        if (next.base === space.base && next.overlay === space.overlay && next.sense === space.sense)
            return;
        const wasTerminal = space.overlay === 'terminal';
        const wasTitle = space.base === 'title' && space.overlay === 'none';
        const isTitle = next.base === 'title' && next.overlay === 'none';
        space = next;
        sound?.setSpace(next.base, next.overlay, next.sense);
        if (wasTerminal && next.overlay !== 'terminal') {
            api.stopDrag(false);
            lastHovered = null;
            lastHoveredKey = '';
        }
        if ((!wasTerminal && next.overlay === 'terminal') || (!wasTitle && isTitle)) {
            // Wait for an actual pointer move before hovering controls that slid under a still cursor.
            hoverArmed = false;
            lastHovered = null;
            lastHoveredKey = '';
        }
        if (wasTerminal !== (next.overlay === 'terminal')) {
            const enteringTerminal = !wasTerminal && next.overlay === 'terminal';
            if (!enteringTerminal || performance.now() - lastTitleEnterAt > 600) {
                trigger(wasTerminal ? 'ui.focus.out' : 'ui.focus.in', 0.5);
            }
        }
    }
    function syncRun(view) {
        if (!sound)
            return;
        for (const [key, value] of Object.entries(soundVitals(view)))
            sound.setParam(key, value);
    }
    function applySettings(next) {
        settings = next;
        if (!sound)
            return;
        const { engine } = sound;
        const fade = playing ? 0.12 : 0;
        engine.setVolume('master', next.audioMaster, fade);
        engine.setVolume('bgm', next.audioBgm, fade);
        engine.setVolume('ambience', next.audioAmbience, fade);
        engine.setVolume('sfx_ui', next.audioSfx, fade);
        engine.setVolume('sfx_world', next.audioSfx, fade);
        engine.setVolume('voice', next.audioVoice, fade);
        sound.setHeartbeat(next.heartbeatEcho);
        sound.setPaneFilter(next.paneFilterVivid);
        if (sound.bgmState)
            for (const fn of bgmListeners)
                fn(sound.bgmState);
    }
    async function startPlayback() {
        if (!sound || document.hidden || (playing && sound.engine.ready))
            return;
        await sound.engine.unlock();
        if (!sound?.engine.ready || document.hidden)
            return;
        if (playing) {
            sound.bgm(true);
            return;
        }
        playing = true;
        sound.bed(true);
        sound.bgm(true);
        if (pendingCue) {
            const queued = pendingCue;
            pendingCue = undefined;
            if (performance.now() - queued.at < 1200)
                queued.play();
        }
    }
    async function boot(context) {
        try {
            // Safari needs resume() on the original gesture stack, before loading the worklet.
            await context.resume();
            if (signal.aborted)
                return;
            const { createKomaSound } = await import("./index.js");
            if (signal.aborted)
                return;
            const audio = await createKomaSound({ context, sampleBase: new URL('../references/audio/', document.baseURI) });
            if (signal.aborted) {
                audio.dispose();
                return;
            }
            sound = audio;
            unsubDeck?.();
            unsubDeck = audio.onBgmChange((state) => {
                for (const fn of bgmListeners)
                    fn(state);
            });
            space = readSpace();
            sound.setSpace(space.base, space.overlay, space.sense);
            applySettings(settings);
            syncRun(game.get());
            await startPlayback();
            syncWaitHold();
            void audio.loadSamples()?.catch(() => { });
        }
        catch {
            sound?.dispose();
            sound = undefined;
            playing = false;
            ctx = undefined;
            if (context.state !== 'closed')
                void context.close().catch(() => { });
        }
    }
    function gesture(event) {
        if (!event.isTrusted || document.hidden || typeof AudioContext !== 'function')
            return;
        if (sound) {
            if (!playing)
                void startPlayback();
            return;
        }
        if (event.type === 'keydown') {
            const { key, repeat } = event;
            if (repeat || ['Alt', 'Control', 'Meta', 'Shift', 'Escape'].includes(key))
                return;
        }
        else {
            const pointer = event;
            if (!pointer.isPrimary || pointer.button !== 0 || (pointer.pointerType === 'mouse') !== (event.type === 'pointerdown'))
                return;
        }
        if (navigator.userActivation?.isActive === false)
            return;
        if (ctx) {
            if (ctx.state === 'suspended')
                void ctx.resume().catch(() => { });
            return;
        }
        try {
            ctx = createPlaybackContext();
            void boot(ctx);
        }
        catch {
            // Audio is optional when the browser cannot create a context.
        }
    }
    function pointerX(e) {
        const rect = stage.getBoundingClientRect();
        return rect.width > 0 ? clamp((e.clientX - rect.left) / rect.width) : 0.5;
    }
    const api = {
        get sound() { return sound; },
        bgmState() { return sound?.bgmState ?? null; },
        isBgmMuted() { return settings.audioMaster <= 0.001 || settings.audioBgm <= 0.001; },
        nextBgm() {
            if (!sound || !playing || space.base !== 'window' || space.overlay !== 'none')
                return false;
            return sound.nextBgm(1.4);
        },
        onBgmChange(fn) {
            bgmListeners.add(fn);
            if (sound?.bgmState?.slug)
                fn(sound.bgmState);
            return () => { bgmListeners.delete(fn); };
        },
        applySettings,
        speak(speaker, text, variant) {
            if (speaker !== 'lutie' || store.get('mode') !== 'observe' || space.base === 'title' || space.base === 'dormant')
                return;
            if (performance.now() < voiceSuppressUntil)
                return;
            if (/[^\p{P}\s]/u.test(text))
                trigger('voice.vowel', 0.5, variant);
        },
        paneContact(touch = false) {
            if (space.base !== 'window' || space.overlay !== 'none')
                return;
            // Leave a clean acoustic beat after knocking so Lutie's singing voice never collides with the knock.
            voiceSuppressUntil = Math.max(voiceSuppressUntil, performance.now() + 220);
            trigger(touch ? 'ui.gel.touch' : 'world.pane.tap', 0.5);
        },
        dew() {
            if (space.base === 'window' && space.overlay === 'none')
                trigger('world.dew', 0.5);
        },
        nurseryDial(x, value) {
            nurserySound('nursery.dial.tick', x, String(clamp(value)));
        },
        nurseryDrop(x) {
            nurserySound('nursery.drop', x);
        },
        nurserySubmerge(x, variant) {
            nurserySound('nursery.submerge', x, variant);
        },
        nurseryKnock(x, alive) {
            nurserySound('world.pane.tap', x, undefined, alive === true);
        },
        nurseryStroke(x) {
            nurserySound('nursery.orb.bloop', x);
        },
        nurseryHatch() {
            nurserySound('nursery.hatch', 0.5);
        },
        titleHover(x) {
            if (space.base !== 'title' || space.overlay !== 'none' || !playing || document.hidden)
                return;
            const now = performance.now();
            if (now < hoverMuteUntil || now - lastHoverAt < 85)
                return;
            lastHoverAt = now;
            if (x !== undefined)
                sound?.setParam('pointerX', x);
            trigger('ui.sonar.hover', x);
        },
        titleDew(x = 0.26) {
            if (space.base !== 'title' || space.overlay !== 'none')
                return;
            triggerOrQueue('world.dew', x);
        },
        terminalHover(x) {
            if (space.overlay !== 'terminal' || !hoverArmed)
                return;
            const now = performance.now();
            if (now < hoverMuteUntil || now - lastHoverAt < 85)
                return;
            lastHoverAt = now;
            if (x !== undefined)
                sound?.setParam('pointerX', x);
            trigger('ui.sonar.hover', x);
        },
        terminalConfirm(x) {
            if (space.overlay !== 'terminal')
                return;
            const now = performance.now();
            if (now - lastConfirmAt < 85)
                return;
            lastConfirmAt = now;
            disarmHover(undefined, undefined, 360);
            trigger('ui.sonar.confirm', x);
        },
        selectStar(tier, event) {
            if (space.overlay === 'terminal' && Object.hasOwn(starCue, tier)) {
                disarmHover(event?.clientX, event?.clientY, 260);
                trigger(starCue[tier], event && pointerX(event));
            }
        },
        startDrag() {
            if (!playing || document.hidden || space.overlay !== 'terminal')
                return;
            // Continuous drag drone intentionally muted in live gameplay; only star connection chimes.
            dragging = true;
            disarmHover(undefined, undefined, 260);
            sound?.setParam('dragTension', 0);
        },
        dragTension(tension, event) {
            if (document.hidden)
                return;
            sound?.setParam('dragTension', tension);
            sound?.setParam('pointerX', pointerX(event));
        },
        stopDrag(connected) {
            const wasDragging = dragging;
            dragging = false;
            sound?.stopDrag(connected, undefined, !document.hidden);
            if (wasDragging && connected && !document.hidden && space.overlay === 'terminal') {
                trigger('web.line.connect', 0.5);
            }
        },
        starExtinguished() {
            if (game.get().cycle >= 7 && store.get('mode') === 'web')
                trigger('web.star.dead');
        },
        beginWait(minReadyMs = 1200) {
            const startedAt = performance.now();
            waitCount += 1;
            syncWaitHold();
            let ended = false;
            const finish = (outcome) => {
                if (ended)
                    return;
                ended = true;
                const elapsed = performance.now() - startedAt;
                if (outcome === 'error')
                    api.agentError();
                else if (outcome === 'ready' && (document.hidden || elapsed >= minReadyMs))
                    api.agentReady();
                waitCount = Math.max(0, waitCount - 1);
                syncWaitHold();
            };
            return {
                ready: () => finish('ready'),
                error: () => finish('error'),
                cancel: () => finish('silent'),
            };
        },
        agentReady() {
            if (!playing || !sound || signal.aborted)
                return;
            voiceSuppressUntil = Math.max(voiceSuppressUntil, performance.now() + 260);
            sound.triggerAlert('ui.agent.ready');
        },
        agentError() {
            if (!playing || !sound || signal.aborted)
                return;
            sound.triggerAlert('ui.agent.error');
        },
        dispose() {
            cancelReplies();
            waitCount = 0;
            syncWaitHold();
            listeners.abort();
            for (const unsub of unsubs)
                unsub();
            unsubDeck?.();
            unsubDeck = undefined;
            bgmListeners.clear();
            observer?.disconnect();
            sound?.dispose();
            sound = undefined;
            playing = false;
            dragging = false;
            if (ctx && ctx.state !== 'closed')
                void ctx.close().catch(() => { });
            ctx = undefined;
            if (L.Audio === api)
                delete L.Audio;
        },
    };
    L.Audio = api;
    let observer;
    if (silent)
        return api;
    observer = new MutationObserver(refreshSpace);
    observer.observe(stage, { attributes: true, attributeFilter: ['data-title', 'data-room', 'data-opening', 'data-nursery'] });
    unsubs.push(store.on('mode', refreshSpace, true), store.on('view', refreshSpace, true));
    unsubs.push(game.subscribe(syncRun));
    if (game.onSessionReset)
        unsubs.push(game.onSessionReset(cancelReplies));
    const capture = { signal, capture: true };
    for (const type of ['pointerdown', 'pointerup', 'keydown'])
        document.addEventListener(type, gesture, capture);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            cancelReplies();
            gelPointer = undefined;
            api.stopDrag(false);
        }
        else
            void startPlayback();
    }, { signal });
    window.addEventListener('pagehide', (event) => { if (!event.persisted)
        api.dispose(); }, { signal });
    stage.addEventListener('pointermove', (event) => {
        const inTerminal = space.overlay === 'terminal';
        const inTitle = space.base === 'title' && space.overlay === 'none';
        if ((!inTerminal && !inTitle) || event.buttons)
            return;
        if (!hoverArmed && (lastActionX < 0 || Math.hypot(event.clientX - lastActionX, event.clientY - lastActionY) >= 5)) {
            hoverArmed = true;
            const over = control(event.target, inTerminal ? terminalControl : titleControl);
            const key = controlKey(over);
            if (over && over !== lastHovered && (!key || key !== lastHoveredKey))
                hoverMuteUntil = 0;
        }
    }, capture);
    stage.addEventListener('pointerdown', (event) => {
        if (event.button || !event.isPrimary)
            return;
        lastActionX = event.clientX;
        lastActionY = event.clientY;
        if (space.overlay === 'terminal') {
            const button = control(event.target, terminalControl);
            lastHovered = button;
            lastHoveredKey = controlKey(button);
            if (button && !button.classList.contains('web__node') && !button.matches(terminalExitControl)) {
                disarmHover(event.clientX, event.clientY, 380);
                api.terminalConfirm(pointerX(event));
            }
            else {
                disarmHover(event.clientX, event.clientY, 260);
            }
            return;
        }
        if (space.base === 'title' && space.overlay === 'none') {
            const button = control(event.target, titleControl);
            if (button) {
                lastHovered = button;
                lastHoveredKey = controlKey(button);
                disarmHover(event.clientX, event.clientY, 380);
                const x = pointerX(event);
                if (button.dataset.titleAction === 'enter') {
                    lastTitleEnterAt = performance.now();
                    triggerOrQueue('ui.focus.in', x);
                }
                else {
                    triggerOrQueue('ui.gel.down', x);
                }
                return;
            }
        }
        if ((space.base === 'title' && space.overlay !== 'system_sheet' && !control(event.target, folioControl)) || !control(event.target, gelControl))
            return;
        gelPointer = event.pointerId;
        gelDownAt = performance.now();
        trigger('ui.gel.down', 0.5);
    }, capture);
    window.addEventListener('pointerup', (event) => {
        if (event.pointerId !== gelPointer)
            return;
        gelPointer = undefined;
        // Only play rebound on a deliberate press-and-hold; brisk clicks stay ONE crisp sound.
        if (performance.now() - gelDownAt >= 200)
            trigger('ui.gel.up', 0.5);
    }, capture);
    window.addEventListener('pointercancel', (event) => {
        if (event.pointerId === gelPointer)
            gelPointer = undefined;
    }, capture);
    stage.addEventListener('pointerover', (event) => {
        const inTerminal = space.overlay === 'terminal';
        const inTitle = space.base === 'title' && space.overlay === 'none';
        if ((!inTerminal && !inTitle) || event.buttons)
            return;
        const moved = lastActionX < 0 || Math.hypot(event.clientX - lastActionX, event.clientY - lastActionY) >= 5;
        if (!hoverArmed) {
            if (!moved)
                return;
            hoverArmed = true;
        }
        const button = control(event.target, inTerminal ? terminalControl : titleControl);
        if (!button) {
            lastHovered = null;
            lastHoveredKey = '';
            return;
        }
        const key = controlKey(button);
        if (button === lastHovered || (key && key === lastHoveredKey))
            return;
        if (event.relatedTarget instanceof Node && button.contains(event.relatedTarget))
            return;
        if (moved)
            hoverMuteUntil = 0;
        if (performance.now() < hoverMuteUntil)
            return;
        lastHovered = button;
        lastHoveredKey = key;
        if (inTerminal)
            api.terminalHover(pointerX(event));
        else
            api.titleHover(pointerX(event));
    }, capture);
    stage.addEventListener('click', (event) => {
        if (event.detail === 0 && space.base === 'title' && space.overlay === 'none') {
            const button = control(event.target, titleControl);
            if (button) {
                disarmHover(undefined, undefined, 380);
                if (button.dataset.titleAction === 'enter') {
                    lastTitleEnterAt = performance.now();
                    triggerOrQueue('ui.focus.in', 0.26);
                }
                else {
                    triggerOrQueue('ui.gel.down', 0.26);
                }
                return;
            }
        }
        if (event.detail === 0 && (control(event.target, folioControl) ||
            (space.base !== 'title' && space.overlay === 'none' && control(event.target, dialogueControl)))) {
            trigger('ui.gel.down', 0.5);
            return;
        }
        if (space.overlay !== 'terminal')
            return;
        // Pointer clicks already sounded immediately on pointerdown; keep hover disarmed across DOM innerHTML re-renders.
        if (event.detail !== 0) {
            disarmHover(event.clientX, event.clientY, 380);
            return;
        }
        const button = control(event.target, terminalControl);
        if (button && !button.classList.contains('web__node') && !button.matches(terminalExitControl))
            api.terminalConfirm(0.5);
    }, capture);
    return api;
}
function control(target, selector) {
    const element = target instanceof Element ? target.closest(selector) : null;
    return element && !element.matches(':disabled, [aria-disabled="true"]') ? element : null;
}
