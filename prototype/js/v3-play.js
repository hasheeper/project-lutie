import { FIRST_MEETING } from './runtime/game/nursery-memory.js';
import { installNurseryWindow } from './nursery-window.js';
import './core.js';
import './icons.js';
import './geometry.js';
import './frame.js';
import './blob.js';
import './shapes.js';
import './glass.js';
import './gem.js';
import './crystal.js';
import './liquid.js';
import './water.js';
import './sense.js';
import './hud.js';
import './lobes.js';
import './map.js';
import './console-optics.js';
import './console.js';
import './rig-host.js';
import './passage.js';
import './shore.js';
import { startStage } from './main.js';
import { installVitals } from './vitals.js';
import { installTheatre } from './theatre.js';
import { installConsoleMap } from './console-map.js';
import { installConsoleArchive } from './console-archive.js';
import { installRooms } from './rooms.js';
import { installFeedback } from './feedback.js';
import { installWeb } from './web.js';
import { installInspector } from './web-inspector.js';
import { createTopology } from './web-topology.js';
import { spectrumInk } from './spectrum-ink.js';
import { spectrumProjection } from './spectrum-projection.js';
import './confirm.js';
import {showExposure} from './ending-exhibit.js';
import { installFinale } from './finale-folio.js';
import { installOpening } from './opening.js';
import { installNursery } from './nursery-session.js';
import { installMusicGel } from './music-gel.js';
import { archiveShelves } from './archive-shelves.js';
import { installWhisper } from './whisper.js';
import { installSeason } from './season.js';
import { tideGain } from './settlement-record.js';
import { notices } from './feedback-notes.js';
import { cameraKey, cameraPlace, placeNames, sceneArt } from './scene-backgrounds.js';
import { formatBeatText, replayBeats } from './memory-record.js';
import * as E from './runtime/game/engine-v3.js';
import { createStarWords } from './star-words.js';
import { createSeasonFlow } from './season-flow.js';
import { createHostedFlow } from './hosted-flow.js';
import { sceneLocation } from './runtime/game/scenes-v3.js';
import { setSeasonCalendar } from './season-brief.js';
import { NODES } from './runtime/game/catalog.js';
import { canVisit, ROOM_NAMES } from './runtime/game/state.js';
import { checkOuting, itemTarget, OUTING_MODES } from './runtime/game/outings.js';
import { beads } from './forecast-display.js';

export async function mountChamber(L, { stage, params, game, runPort, sample, preview, showcase, presenceDemo, errorGate }) {
  setSeasonCalendar(E.cycleOfV3);
  if (stage.dataset.title === 'leaving' && !L.reducedMotion) await L.Glass.prepare(stage);
  const localFinale=preview && game.get().phase==='summary' && !sample.endingOpening;
  const flow = game.hosted || (preview && !localFinale) || showcase || presenceDemo ? null : createSeasonFlow(L,game,errorGate,stage);
  const hostedFlow = game.hosted ? createHostedFlow(L,game) : null;
  const words = flow && createStarWords(game,errorGate);
  const chart=spectrumProjection(game);
  const getRun=() => runPort.get();
  let seasonEvents=[];
  runPort.subscribe((run, old, events)=>{
    if (old.slice!==run.slice || events.some(e=>e.type==='replace')) seasonEvents=[];
    seasonEvents.push(...events);
  });
  const catalogNames = new Map(NODES.map(n => [n.id, n.zh]));
  const nodeName=id=>chart.get().readings.get(id)?.name ?? catalogNames.get(id) ?? id;
  const roomAction=(room,itemId)=>({kind:'room',room,itemId});
  const tripAction=(dest,mode)=>({kind:'outing',dest,mode});

  function claimInstrument(id) {
    if (!game.get().instruments.some(tool => tool.id === id && tool.canClaim)) return;
    if (game.hosted) return hostedFlow.run('claimInstrument',{id});
    game.update(s => E.claimInstrument(s,id));
  }
  function estimate(run,action) {
    // Hosted chamber omits the full graph. Candidate identity is validated again on entry.
    const cost=game.hosted && game.get().waning && action.kind==='room' ? roomAction(action.room) : action;
    const result = E.forecastAction({run},cost,game.config?.mode === 'online' ? 'narrative' : undefined);
    if (!result.allowed) return result;
    const {impact}=result;
    return {...result,hydAt:impact.hydrationFill*run.vitals.hydCap,pressAt:impact.pressureFill*run.vitals.pressCap};
  }
  const forecast=(run,room)=>estimate(run,roomAction(room));
  const outingForecast=(run,dest,mode)=>estimate(run,tripAction(dest,mode));
  function sceneText(text,context) {
    return formatBeatText(text,{...context,hydCap:'已收窄'});
  }
  function replay(entry) {
    if (entry.replaySummary && game.hosted) {
      return async () => {
        const record = await game.readReplay(entry.id);
        return replay({...entry, replaySummary: undefined, replay: record});
      };
    }
    if (!entry.replay?.beats.length) return null;
    const {where}=entry.replay;
    const context={cycle:E.cycleOfV3(entry.slice),where};
    const lines=replayBeats(entry.replay).map(b=>({...b,text:sceneText(b.text,context)}));
    return {slice:entry.slice,room:cameraKey(entry.location),where:entry.outing ? where : cameraPlace(entry).place,beats:lines};
  }

  // The saved prelude has no script yet. Resolve its actual shot once, including
  // waning overrides, and use that same scene when the dialogue starts.
  const preparedScenes = new WeakMap();
  function preparePrelude(state) {
    if (!preparedScenes.has(state)) {
      const next = E.playScene(state);
      const room = cameraKey(sceneLocation(next.run.turn, next.run.cycle));
      preparedScenes.set(state, { next, room, load: L.Shore.prepare(room),
        commit: current => current === state ? next : E.playScene(current) });
    }
    return preparedScenes.get(state);
  }

  const ROOM_CODES = { pool: '01', wetdeck: '01', bedroom: '04', office: '02', support: '03', living: '04', dining: '04' };
  const AIR_LABELS = { still: '静水恒温', mist: '漫雾同居', tide: '以太潮汐' };
  const pad2 = n => String(n ?? 0).padStart(2, '0');

  async function depart(action,origin) {
    if (L.Passage.busy()) return;
    const run=getRun(), est=estimate(run,action);
    if (!est.allowed) return;
    const trip=action.kind==='outing', {impact}=est;
    const artKey = trip ? action.dest : action.room;
    const roomCode = ROOM_CODES[action.room] || '01';
    const carried = !trip && action.itemId ? run.items.find(i => i.id === action.itemId) : null;
    const waning=game.get().waning;
    const target=waning?.targets.find(t=>t.id===action.confirmedNodeId);
    const chips = [];
    if (target) chips.push({icon:'shield',label:(target.knot?'直面':'立锚')+' · '+target.name,accent:true});
    if (carried) chips.push({ icon: 'sense-' + carried.kind, label: '携带 · ' + carried.name, accent: true });
    if (AIR_LABELS[run.air]) chips.push({ icon: run.air, label: '工况 · ' + AIR_LABELS[run.air] });

    const riskNote = impact.risk === 'both'
      ? '按当前工况，本季结束后凝润将近干涸且心绪濒临过载。'
      : impact.risk === 'critical'
        ? (est.hydAt <= 0 ? '按当前工况，本季结束后她的凝润将会见底。' : '按当前工况，本季结束后凝润将近干涸。')
        : impact.risk === 'overload'
          ? (trip ? '预计归来后心绪将濒临过载。' : '按当前工况，本季结束后心绪将濒临过载。')
          : '';

    const epoch = game.sessionEpoch;
    const ok=await L.Confirm.ask({
      title: placeNames[artKey],
      caption: trip ? OUTING_MODES[action.mode] : '区域相处',
      stamp: `${trip ? 'FIELD' : roomCode} · CYCLE ${pad2(run.cycle)}`,
      en: trip ? 'QUICK ERRAND' : 'HABITAT ENTRY',
      icon: trip ? 'door' : 'enter',
      artKey,
      badge: trip ? 'OUTING · SOLO' : `HABITAT · ${roomCode}`,
      note: trip
        ? run.cycle >= 7 ? '顺路采买一件新信物，仅供收藏。' : '顺路采买一件新信物，不占本季切面。归来后可立即携物相处。'
        : target ? (target.knot?'直面心结，场内选择挽留或释怀。':'完成本场后生效，护住「'+target.name+'」。')+
          (target.changes.length?'护住后，'+target.changes.join('、')+'。':'') : '留在这里，和她度过这一季的切面。',
      rows: [
        {
          label: '凝润', icon: 'drop',
          from: run.vitals.hyd, to: est.hydAt, cap: run.vitals.hydCap,
          reading: impact.hydration.label, tone: impact.hydration.kind,
          risk: ['critical', 'both'].includes(impact.risk) ? (est.hydAt <= 0 ? '将见底' : '将干涸') : '',
        },
        {
          label: '心绪', icon: 'pressure',
          from: run.vitals.press, to: est.pressAt, cap: run.vitals.pressCap,
          reading: impact.pressure.label, tone: impact.pressure.kind,
          risk: ['overload', 'both'].includes(impact.risk) ? '将过载' : '',
        },
      ],
      chips,
      alert: riskNote,
      accept: trip ? '顺路采买' : '在此相处',
      cancel: '重新选择',
      warning: !!impact.risk,
    });
    const stillCurrent = () => game.sessionEpoch === epoch && getRun().slice === run.slice && getRun().phase === run.phase;
    if (!ok || !stillCurrent() || L.store.get('mode')!=='map') return;
    if (trip) {
      const beforeCount = run.items.length;
      let item = null;
      if (game.hosted) {
        const receipt = await hostedFlow.run('departOuting', { dest: action.dest, mode: 'solo' });
        if (!receipt || game.sessionEpoch !== epoch) return;
        const afterRun = getRun();
        item = receipt.result?.item ?? (afterRun.items.length > beforeCount ? afterRun.items.at(-1) : null);
      } else {
        const current = game.select(s => s);
        const rules = game.config?.mode === 'online' ? 'narrative' : undefined;
        const brought = E.soloOuting(current, action.dest, rules);
        if (brought === current) return;
        game.update(s => s === current ? brought : E.soloOuting(s, action.dest, rules));
        const afterRun = getRun();
        item = afterRun.items.length > beforeCount ? afterRun.items.at(-1) : null;
      }
      L.ConsoleMap.closeOuting?.();
      if (item) {
        L.Rooms.setRoom(run.cycle >= 7 ? 'pool' : item.room);
        if (run.cycle < 7) L.Rooms.selectItem(item.id);
        L.Feedback.banner('map', item.kind ? 'sense-' + item.kind : 'archive', `带回「${item.name}」· ${run.cycle >= 7 ? '已收藏' : run.firstSolo === 'unseen' ? '她在等你，进房看看她' : '已放于' + ROOM_NAMES[item.room]}`);
      }
      return;
    }
    if (game.hosted) {
      const room = cameraKey(sceneLocation({target:action.room}, run.cycle));
      const {kind,...payload}=action;
      return hostedFlow.enterScene(payload, room, origin);
    }
    const current = game.select(s => s);
    const rules = game.config?.mode === 'online' ? 'narrative' : undefined;
    const prelude = E.commitAction(current, action,rules);
    if (prelude === current) return;
    if (showcaseFlow) return showcaseFlow.enterScene(current, prelude, {title:'正在前往'+placeNames[artKey], room:artKey, origin});
    const shot = cameraKey(sceneLocation(prelude.run.turn, prelude.run.cycle));
    const scene = flow?.shouldOpen(prelude.run) ? {room:shot, load:L.Shore.prepare(shot)} : preparePrelude(prelude);
    L.Passage.cross('map', () => {
      if (!stillCurrent()) return;
      L.Map.close();
      game.update(s => s === current ? prelude : E.commitAction(s,action,rules));
    }, { origin, room: scene.room, ready: scene.load });
  }
  function insightPreview(location) {
    const artKey = cameraKey(location);
    const place = location.kind === 'window' ? '观察窗' : placeNames[artKey];
    return { artKey, badge:place };
  }
  async function enterFromWeb(reserve, title, payload, location) {
    const room = cameraKey(location);
    if (game.hosted) return hostedFlow.enterScene(payload, room);
    if (showcaseFlow) {
      const before=game.select(s=>s);
      return showcaseFlow.enterScene(before, reserve(before), {title, room});
    }
    L.Console.close(); game.update(reserve);
  }
  async function listen(id) {
    const epoch=game.sessionEpoch;
    const bud=game.get().buds.find(b=>b.id===id && b.available);
    if (!bud) return;
    const note = bud.fruitId ? '退潮前，花一季陪露缇说完这个念头，果实才会成熟。'
      : '似乎有新的念头正在成形。倾听它，将用去本季的切面。';
    const ok=await L.Confirm.ask({...insightPreview(bud.location),title:bud.title,en:'EMERGENCE',caption:bud.fruitId ? '心智果实 · 酝酿中' : '正在成形的念头',
      icon:'cognition',note,accept:'倾听此刻',cancel:'留在星图'});
    if (!ok || game.sessionEpoch!==epoch || L.store.get('mode')!=='web' || !game.get().buds.some(b=>b.id===id&&b.available)) return;
    return enterFromWeb(s=>E.reserveBud(s,id), '正在感应成形的念头',{budId:id},bud.location);
  }
  let guarding=false;
  async function guard(id) {
    if (guarding || !game.get().waning?.canAct || !game.get().reviewAvailable) return;
    const epoch=game.sessionEpoch;
    guarding=true;
    const banner=text=>L.Feedback.banner(L.store.get('mode'),'shield',text);
    try {
      if (game.hosted) await hostedFlow.run('lingerReview',{nodeId:id});
      else game.update(s=>E.lingerReview(s,id),true);
      if (epoch!==game.sessionEpoch) return;
      if (getRun().review?.nodeId!==id) return banner('续护未写入 · 请再试一次');
      L.Web.showReview(id);
      banner('本潮已护住 · '+nodeName(id));
      if (!game.get().waning?.silent) void L.requestProactiveWhisper?.('anchor_guard');
    } catch {
      if (game.sessionEpoch===epoch) banner('续护未写入 · 请再试一次');
    } finally {
      guarding=false;
    }
  }
  L.Waning={get:()=>game.get().waning,guard,
    carry(id) {
      L.Console.open('map');
      requestAnimationFrame(()=>L.Rooms.selectThought(id,true));
    }};
  async function review(id) {
    if (game.get().waning) return guard(id);
    const before=game.get();
    if (!before.reviewAvailable || !before.decay?.hitNodeIds.includes(id)) return;
    const online = !!words && game.config.mode === 'online';
    if (game.hosted) {
      const epoch=game.sessionEpoch;
      const receipt=await hostedFlow.run('lingerReview',{nodeId:id});
      if (!receipt || epoch!==game.sessionEpoch || getRun().review?.nodeId!==id) return;
    } else if (game.update(s => E.lingerReview(s,id), online) === before) return;
    L.Web.showReview(id);
    const guarded = game.get().decay?.protectedId === id;
    L.Feedback.banner('web','shield',(guarded ? '已蓄一次保护 · ' : '驻留温习 · ')+nodeName(id));
    if (online) words.review(id,getRun().review?.satelliteIds);
  }
  async function reunite(id) {
    const epoch=game.sessionEpoch;
    const slot=game.get().cradle.find(c=>c.coreId===id && c.reunionAvailable);
    if(!slot) return;
    const ok=await L.Confirm.ask({...insightPreview(slot.location),caption:'晶核重逢',title:slot.name,en:'REUNION',icon:'cognition',note:'循着熟悉的星线，与她重逢。将用去本季切面。',accept:'循光重逢',cancel:'留在星图'});
    if(!ok || game.sessionEpoch!==epoch || L.store.get('mode')!=='web' || !game.get().cradle.some(c=>c.coreId===id&&c.reunionAvailable)) return;
    return enterFromWeb(s=>E.reserveReunion(s,id), '正在循光重逢',{coreId:id},slot.location);
  }
  function canEditLinks() {
    const run = getRun();
    return !run.seasonEndRequested && !run.turn?.seasonEndRequested && ['brief','choose','web_step'].includes(run.phase);
  }
  function pendingFull() {
    return (game.hosted || game.config?.mode === 'online') &&
      game.get().edges.filter(edge => edge.status === 'pending').length >= E.PENDING_LINK_LIMIT;
  }
  async function withdraw(edge) {
    const epoch = game.sessionEpoch;
    const ok = await L.Confirm.ask({
      caption:'待印证的星线', icon:'cognition', title:nodeName(edge.from)+' · '+nodeName(edge.to),
      note:'松开后，这条线将不再等待印证。已用的灵感不会返还。', accept:'松开虚线', cancel:'再等等',
    });
    if (!ok || epoch !== game.sessionEpoch || !canEditLinks() || L.store.get('mode') !== 'web') return;
    const before = game.get();
    if (!before.edges.some(e => e.id === edge.id && e.status === 'pending')) return;
    try {
      if (game.hosted) await game.command('withdrawLink', {edgeId:edge.id});
      else if (game.update(s => E.withdrawLink(s, edge.id), true) === before) {
        return L.WebInspector.notify('未能保存，请再试一次。');
      }
      if (epoch === game.sessionEpoch) L.WebInspector.notify('已松开虚线。');
    } catch {
      if (epoch === game.sessionEpoch) L.WebInspector.notify('暂时无法松开这条虚线。');
    }
  }
  const actions={words,season:getRun,listen,reunite,pendingFull,canEditLinks,withdraw,
    inspirationCapacity:run=>Math.max(run.inspiration, E.inspirationSupply(run)-E.openingInspirationDebit(run.slice), E.carryLimit(run)),
    hasSpent:run=>run.inspirationSpent>E.openingInspirationDebit(run.slice),
    canConnect:()=>game.get().inspiration>0 && canEditLinks(),
    async connect(a,b) {
      const before=game.get(), epoch=game.sessionEpoch;
      if (pendingFull()) {
        L.WebInspector.notify('最多同时记挂 ' + E.PENDING_LINK_LIMIT + ' 条虚线。陪她印证，或在相连概念里松开虚线。');
        return false;
      }
      if (actions.canConnect()) {
        if (game.hosted) {
          try { await game.command('addLink',{from:a,to:b}); return epoch===game.sessionEpoch; }
          catch { if (epoch!==game.sessionEpoch) return false; }
        } else {
          const online = game.config.mode === 'online';
          if (game.update(s=>E.addLink(s,a,b,undefined,online ? 'narrative' : undefined),online)!==before) return true;
        }
      }
      L.Feedback.banner('web','cognition',before.inspiration?'此刻无法牵线':'灵感尚未凝聚');
      return false;
    }};
  const changeAir = game.hosted ? air => game.command('selectAir',{air}).catch(()=>L.Feedback.banner('web','cognition','此刻无法调整工况')) : undefined;
  function gains(run) {
    const entry=run.history.at(-1), result=[];
    if(!entry || entry.slice!==run.slice) return result;
    function add(title,icon,names) {if(names.length) result.push({title,icon,names});}
    add('星辰点亮','cognition',entry.gained.map(nodeName));
    const tide = tideGain(run, game.get());
    if (tide) result.push(tide);
    else add('星辰熄灭','cognition',entry.lost.map(nodeName));
    const report = run.lastDecay;
    if (report?.slice === run.slice && report.automatic && tide?.hasLoss) {
      add('保护已用', 'shield', [nodeName(report.blockedId)]);
    }
    const born=seasonEvents.filter(e=>e.type==='graph_changed').flatMap(e=>e.bornSatelliteIds);
    add('伴星凝结','satellites',game.get().satellites.filter(s=>born.includes(s.id)&&s.status==='attached').map(s=>s.name));
    if(entry.itemId) add('带回','archive',run.items.filter(i=>i.id===entry.itemId).map(i=>i.name));
    add('留念','archive',entry.changes.filter(s=>s.startsWith('留念 · ')).map(s=>s.slice(5)));
    add('观测记录','archive',entry.changes.filter(s=>!s.startsWith('带回') && !s.startsWith('留念 · ')));
    return result;
  }
  const showcaseFlow = showcase ? (await import('./v3-showcase.js')).showcaseTransitions(L, game, preparePrelude) : null;
  if(preview || showcase) stage.dataset.preview=params.get('preview');
  stage.querySelector('#demo')?.setAttribute('hidden','');
  for (const [key,name] of Object.entries(placeNames)) if (key!=='pool') L.Shore.register(key,name,sceneArt[key]);
  installWeb(L,{catalog:chart.catalog,game:chart,ink:spectrumInk(chart),spacing:1.075,actions,makeTopology:createTopology});
  installInspector(chart,chart.catalog.NODES,review,listen,actions);
  const showEventCue = () => game.hosted || game.config?.mode === 'online' || getRun().firstSolo === 'pending'
    || (getRun().nurseryMemory && getRun().activeEventCue?.eventId === FIRST_MEETING);
  const mapPorts={forecast,outingForecast,canVisit,checkOuting,changeAir,selectAir:E.selectAir,sceneArt,showEventCue,
    previewAir:(_,air)=>game.hosted ? {...getRun(), air} : game.select(s=>E.selectAir(s,air).run),
    lookbackAvailable:()=>false, instruments:()=>game.get().instruments, claimInstrument};
  installConsoleMap(L,runPort,mapPorts);
  installRooms(L,runPort,{canVisit,forecast,chooseAction:E.chooseAction,depart,outingEstimate:outingForecast,showEventCue});
  const matchingSeeds = (_, { item }) => item.source === 'scene' ? [] : Object.values(getRun().web.satellites).filter(sat =>
    sat.catalyst?.targetId === itemTarget(item) &&
    sat.status === 'attached' && sat.catalyst?.itemTags?.some(tag => item.tags?.includes(tag)))
    .map(sat => ({ targetKnowledgeId: sat.catalyst.targetId, name: sat.name }));
  installConsoleArchive(L,{get:()=>({...getRun(),web:chart.get().web}),subscribe:game.subscribe},{
    shelves:archiveShelves(game),
    nodeName,matchingSeeds,readMemory:replay,cameraPlace,catalogue:chart.catalog.NODES});
  installVitals(L,runPort,{changeAir,selectAir:E.selectAir,forecast});
  installTheatre(L,runPort,{hosted:game.hosted ? game : null,hostedFlow,applyChoice:E.applyChoice,setBeat:E.setBeat,startScene:E.playScene,
    prepareReply:sample.prepareReply, seasonFlow:flow,
    commitAction:(s,room,id)=>E.commitAction(s,roomAction(room,id)),commitOuting:(s,dest,mode)=>E.commitAction(s,tripAction(dest,mode)),
    carryForward:E.carryForward, enterWebStep:E.enterWebStep,finishWebStep:E.advanceSlice,settleWithLedger:sample.settle ?? E.settleSlice,
    closeSeason:showcaseFlow?.finishSeason,
    sceneRoom:run => run.phase !== 'prelude' ? cameraKey(game.get().scene?.location)
      : game.hosted || flow?.shouldOpen(run) ? cameraKey(sceneLocation(run.turn, run.cycle)) : game.select(preparePrelude).room,
    sceneText, gains, prepareScene:()=>game.select(preparePrelude),
    previewChoice:(_,k)=>game.hosted ? getRun() : game.select(s=>E.applyChoice(s,k).run),
    exposeEnding:moment=>{
      const view=game.get();
      if (view.scene?.ending) showExposure({stage:view.scene.ending,runIndex:view.runIndex},game,moment);
    },
    knotMeta: () => game.get().scene?.knot ?? null,
    choiceImpact(host,k) {
      const scene=game.get().scene, c=scene?.choices[k];
      if (!c) {host.replaceChildren();return;}
      const displayHint = c.knot === 'keep' && c.hint === '解开心结，立锚并护住本潮'
        ? '握住眼前，守住这一段记忆'
        : c.knot === 'release' && c.hint === '解锚并永久放生，往后的重负轻一层'
          ? '让它随水散开，轻快一些'
          : c.hint;
      host.textContent=displayHint;
      // Online multi-turn Writer options carry dialogue intent rather than per-choice vital deltas;
      // climate settles once when the scene closes (already previewed on the MAP card).
      if (c.knot || c.tendency || (game.hosted ? !scene.outing : !!getRun().turn?.externalScript)) return;
      const effects = document.createElement('span');
      effects.className = 'choice__effects';
      for (const [key, label] of [['hydration', '凝润'], ['pressure', '心绪']]) {
        const level = c.impact[key + 'Magnitude'];
        if (!level) continue;
        const change = document.createElement('span');
        change.textContent = label + c.impact[key].label;
        change.insertAdjacentHTML('beforeend', beads({level, tone: c.impact[key].kind}));
        effects.append(change);
      }
      if (effects.childElementCount) host.append(effects);
    }});
  const chamber = startStage(L,{watch(fn){
    const draw=()=>{const v=game.get(), r=getRun();
      const hasResonance = v.cycle < 7 && r.items.some(item => matchingSeeds(null, { item }).length > 0);
      fn({selecting:['brief','choose'].includes(v.phase),canAdvance:v.phase==='web_step',
      budReady:v.buds.some(b=>b.available),webPending:v.phase==='web_step',hasResonance});};
    game.subscribe(draw);draw();},finish:()=>L.Theatre.finish()}, { deferLoop: true });
  installFeedback(runPort,(prev,next,events)=>{
    if (prev.runIndex!==next.runIndex || events.some(e=>e.type==='replace')) return [];
    const changes=[...events];
    if(next.slice===prev.slice+1 && next.phase==='brief') changes.push({type:'sliceAdvanced',from:prev.slice,to:next.slice});
    if(next.vitals.hydCap<prev.vitals.hydCap) changes.push({type:'capShrink',hyd:[prev.vitals.hydCap,next.vitals.hydCap]});
    if(prev.vitals.hyd>0 && next.vitals.hyd===0) changes.push({type:'danger',kind:'dry'});
    if(!prev.vitals.overloadTriggered && next.vitals.overloadTriggered) changes.push({type:'danger',kind:'overload'});
    if(next.vitals!==prev.vitals) changes.push({type:'vitals',hyd:next.vitals.hyd-prev.vitals.hyd,press:next.vitals.press-prev.vitals.press});
    if(next.air!==prev.air) changes.push({type:'air',from:prev.air,to:next.air});
    return changes;
  },notices);
  L.Vitals.init(stage); L.Shore.init(stage); L.Theatre.init(stage); L.Rooms.init(stage);
  const readingPort={get:()=>{const v=game.get(); return {...getRun(),web:chart.get().web,
    liveStars:v.nodes.filter(n=>n.alive && !n.frozenSlice).map(n=>({id:n.id,name:n.name})),
    extinguishedStars:v.nodes.filter(n=>!n.alive || n.frozenSlice).map(n=>({id:n.id,name:n.name}))};},subscribe:runPort.subscribe,
    recordWhisper(input,reply) { if (!game.hosted) game.update(s=>E.recordWhisper(s,input,reply)); }};
  installWhisper(readingPort, undefined, {
    enabled: () => game.hosted || game.config.mode === 'online',
    epoch: () => game.sessionEpoch, onReset: game.onSessionReset, gate: errorGate,
    prepareGuard() {
      const run=getRun();
      return async signal=>{
        const {requestGuardReply}=await import('./runtime/llm/writer-fast.js');
        signal.throwIfAborted();
        const {value}=await requestGuardReply(game.config,run,signal);
        return {reply:value};
      };
    },
    commitGuard(text) {
      if (!game.hosted) game.update(s=>E.recordProactiveWhisper(s,'anchor_guard',text),true);
    },
    ...(game.hosted && {
      async recover(error,signal) {
        const result=await hostedFlow.recover(error,signal,'声音没有传回来',{label:'退回输入',silentError:true});
        return result?.mode ? result : result===true;
      },
      prepareRequest(input) {
        const send=game.prepareCommand('whisper',{input});
        return async (signal,fresh) => (await send(signal,fresh)).result;
      },
      prepareProactive(reason) {
        const {runIndex,slice,review}=getRun();
        const send=game.prepareCommand('greetWhisper',{reason,...(reason==='anchor_guard' && {runIndex,slice,nodeId:review?.nodeId})});
        return async (signal) => (await send(signal)).result;
      },
      onExternalReply(fn) {
        return game.onExternalReceipt(receipt=>{
          const reply=receipt.result?.reply;
          if (reply && typeof reply.text==='string') fn(reply);
        });
      },
    }),
    async request(input, place, signal) {
      const config = game.config, run = getRun();
      const { requestWhisperReply } = await import('./runtime/llm/writer-fast.js');
      signal.throwIfAborted();
      return requestWhisperReply(config, run, place, input, signal);
    },
  });
  L.onHoverGlassTouch = () => { void L.requestProactiveWhisper?.('hover_glass'); };
  if(!preview) installSeason(readingPort, { beforeReveal:hostedFlow?.revealSeason ?? showcaseFlow?.revealSeason });
  const nursery = installNursery(L, stage, game);
  installNurseryWindow(L, stage, game, getRun);
  installOpening(L, { stage, preview, showcase, hosted:game.hosted && game, storage: game.hosted || params.has('preview') ? undefined : localStorage });
  if (game.hosted) game.onSessionReset(() => {
    L.Opening.abort(); L.Hud.stopSpeech?.(); L.Passage.clear(); L.Console.close(); L.Shore.restore('');
  });
  installMusicGel(L, { stage });
  const finale = installFinale(game,{nursery,seasonFlow:flow,hostedFlow,cradle:sample.cradle, endingOpening:sample.endingOpening});
  game.subscribe((v,old,events)=>{
    if (v.phase==='prelude') L.Hud.stopSpeech?.();
    for(const e of events) if(e.type==='bud_ready') {
      const fruit=v.buds.find(b=>b.fruitId && e.ids.includes(b.id));
      L.Feedback.banner('web','cognition',fruit ? '「'+fruit.title+'」正在酝酿 · 退潮前可倾听' : '闭环里凝出了一枚晶蕾');
    }
    for(const e of events) if(e.type==='core_resonance') {
      const core=v.cabinet.find(c=>c.id===e.coreId);
      L.Feedback.banner('web','cognition',(e.kind==='awakened'?'晶核浮现 · ':'似曾相识 · ')+(core?.name ?? ''));
    }
    if (preview && v.phase==='brief' && old.phase==='web_step') L.Hud.seasonReaction?.({...getRun(),web:chart.get().web},v.cycle!==old.cycle);
  });
  function scaleHitArea() {
    const scale = stage.getBoundingClientRect().width/stage.clientWidth;
    stage.style.setProperty('--spectrum-hit', (44/scale)+'px');
  }
  window.addEventListener('resize',scaleHitArea); scaleHitArea();

  if(showcase) {
    L.Console.open('map');
    L.Rooms.choose(0);
  } else if(sample.tab) L.Console.open(sample.tab);
  if(sample.shelf) {
    if(!stage.querySelector('[data-arch-tab="'+sample.shelf+'"]')) stage.querySelector('[data-arch-tab="cabinet"]')?.click();
    stage.querySelector('[data-arch-tab="'+sample.shelf+'"]')?.click();
  }
  if (sample.promotion) {
    L.Console.open('web');
    // Let both the ordinary and the on-thread companion occupy their original, visible socket first.
    setTimeout(() => {
      if (getRun() !== sample.initial.run || L.store.get('mode') !== 'web') return;
      game.update(sample.settle); game.update(E.enterWebStep);
    }, 1150);
  }
  const focus=params.get('focus');
  if(focus && game.get().nodes.some(n=>n.alive&&n.id===focus)) L.Web.focus(focus);
  // Read-only evidence for this in-memory acceptance route, including byte-identical replay.
  if(preview || showcase) L.V3Preview = Object.freeze({inspect:() => ({view:structuredClone(game.get()),slice:getRun().slice,save:game.select(E.serializeGame)})});
  if (presenceDemo) presenceDemo.play(stage.dataset.preview, params, L, game);

  return {...chamber, nextObservation: finale.nextObservation, resumeSeason:game.hosted ? finale.resume : flow?.sync};
}
