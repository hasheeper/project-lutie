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
import { createGame } from './runtime/browser/store-v3.js';
import './confirm.js';
import { downloadSave } from './save-download.js';
import { installFinale } from './finale-folio.js';
import { archiveShelves } from './archive-shelves.js';
import { installSystem } from './system.js';
import { installTitle } from './title.js';
import { installWhisper } from './whisper.js';
import { installSeason } from './season.js';
import { installAgentPresence } from './agent-presence.js';
import { notices } from './feedback-notes.js';
import { cameraKey, cameraPlace, placeNames, sceneArt } from './scene-backgrounds.js';
import { formatBeatText } from './memory-record.js';
import * as E from './runtime/game/engine-v3.js';
import { sceneLocation } from './runtime/game/scenes-v3.js';
import { setSeasonCalendar } from './season-brief.js';
import { NODES } from './runtime/game/catalog.js';
import { canVisit } from './runtime/game/state.js';
import { checkOuting, instituteYear, OUTING_MODES } from './runtime/game/outings.js';
import { beads } from './forecast-display.js';

const L=window.Lutie, stage=L.$('#stage');
const params=new URLSearchParams(location.search);
const presencePreview = stage.dataset.preview;
const presenceDemo = presencePreview ? await import('./agent-presence-preview.js') : null;
const preview=params.get('preview')==='v3-play';
const showcase=params.get('preview')==='v3-showcase';
const sample=presenceDemo ? presenceDemo.sample(presencePreview, params) :
  preview || showcase ? (await import('./v3-play-samples.js')).playSample(showcase ? 'archive' : params.get('scenario')) : {};
const storage=params.has('preview') ? undefined : localStorage;
setSeasonCalendar(E.cycleOfV3);
const game=createGame({initial:sample.initial,storage,onError:message=>queueMicrotask(()=>{
  if (L.Title?.isOpen()) {
    void L.Confirm.ask({title:'记录未能写入',note:message,accept:'返回标题',cancel:'关闭',warning:true});
  } else L.Feedback?.banner('archive','archive',message);
})});
if (game.settings.reducedMotion) L.reducedMotion = true;
const chart=spectrumProjection(game);
const getRun=() => game.select(s=>s.run);
const runListeners=new Set();
const runPort={records:game,get demoStart(){return game.demoStart;},get:getRun, update:game.update, reset:game.reset, setAutoRecord:game.setAutoRecord,
  get savedAt(){return game.savedAt;}, get autoRecord(){return game.autoRecord;}, get canReset(){return game.canReset;}, subscribe(fn){runListeners.add(fn);return ()=>runListeners.delete(fn);}};
let previousRun=getRun(), seasonEvents=[];
game.subscribe((view,previous,events)=>{
  const run=getRun(), old=previousRun;
  previousRun=run;
  if (old.slice!==run.slice) seasonEvents=[];
  seasonEvents.push(...events);
  for (const fn of runListeners) fn(run,old,events);
});
const catalogNames = new Map(NODES.map(n => [n.id, n.zh]));
const nodeName=id=>chart.get().readings.get(id)?.name ?? catalogNames.get(id) ?? id;
const roomAction=(room,itemId)=>({kind:'room',room,itemId});
const tripAction=(dest,mode)=>({kind:'outing',dest,mode});

function estimate(run,action) {
  const result=E.forecastAction({run},action);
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
  if (!entry.replay?.beats.length) return null;
  const {where,choice,beats}=entry.replay;
  const context={cycle:E.cycleOfV3(entry.slice),where};
  const lines=beats.map(b=>({...b,text:sceneText(b.text,context)}));
  if (choice) lines.splice(3,0,{speaker:'inner',expression:'calm',decision:true,text:choice.label});
  return {slice:entry.slice,room:cameraKey(entry.location),where:cameraPlace(entry).place,beats:lines};
}

// The saved prelude has no script yet. Resolve its actual shot once, including
// institute and waning overrides, and use that same scene when the dialogue starts.
const preparedScenes = new WeakMap();
function preparePrelude(state) {
  if (!preparedScenes.has(state)) {
    const next = E.playScene(state);
    const room = cameraKey(sceneLocation(next.run.turn));
    preparedScenes.set(state, { next, room, load: L.Shore.prepare(room),
      commit: current => current === state ? next : E.playScene(current) });
  }
  return preparedScenes.get(state);
}

const ROOM_CODES = { pool: '01', office: '02', support: '03', living: '04', dining: '04' };
const AIR_LABELS = { still: '静水恒温', mist: '漫雾同居', tide: '以太潮汐' };
const pad2 = n => String(n ?? 0).padStart(2, '0');

async function depart(action,origin) {
  if (L.Passage.busy()) return;
  const before=game.select(s=>s), run=before.run, est=estimate(run,action);
  if (!est.allowed) return;
  const trip=action.kind==='outing', {impact}=est;
  const artKey = trip ? action.dest : action.room;
  const roomCode = ROOM_CODES[action.room] || '01';
  const carried = !trip && action.itemId ? run.items.find(i => i.id === action.itemId) : null;
  const visitYear = trip
    ? (action.dest === 'institute' ? instituteYear(run, { dest: action.dest, mode: action.mode }) : null)
    : (action.room === 'pool' && !carried ? instituteYear(run) : null);
  const chips = [];
  if (carried) chips.push({ icon: 'sense-' + carried.kind, label: '携带 · ' + carried.name, accent: true });
  if (visitYear) chips.push({ icon: 'archive', label: `第 ${visitYear} 年研究所来访`, warn: true });
  if (AIR_LABELS[run.air]) chips.push({ icon: run.air, label: '工况 · ' + AIR_LABELS[run.air] });

  const riskNote = impact.risk === 'both'
    ? '按当前工况，本季结束后凝润将近干涸且心绪濒临过载。'
    : impact.risk === 'critical'
      ? (est.hydAt <= 0 ? '按当前工况，本季结束后她的凝润将会见底。' : '按当前工况，本季结束后凝润将近干涸。')
      : impact.risk === 'overload'
        ? '按当前工况，本季结束后心绪将濒临过载。'
        : '';

  const ok=await L.Confirm.ask({
    title: placeNames[artKey],
    caption: trip ? OUTING_MODES[action.mode] : '区域相处',
    stamp: `${trip ? 'FIELD' : roomCode} · CYCLE ${pad2(run.cycle)}`,
    en: trip ? 'FIELD DEPARTURE' : 'HABITAT ENTRY',
    icon: trip ? 'door' : 'enter',
    artKey,
    badge: trip ? `OUTING · ${action.mode === 'carry' ? 'CARRY' : 'SOLO'}` : `HABITAT · ${roomCode}`,
    note: trip
      ? (action.mode === 'carry' ? '带上水箱，和她同行。' : '你去采买，她在观察窗内等候。')
      : '留在这里，和她度过这一季的切面。',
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
    accept: trip ? '确认出发' : '在此相处',
    cancel: '重新选择',
    warning: !!impact.risk,
  });
  const stillCurrent = () => game.select(s => s === before);
  if (!ok || !stillCurrent() || L.store.get('mode')!=='map') return;
  const prelude = E.commitAction(before, action);
  if (showcaseFlow) return showcaseFlow.enterScene(before, prelude, {title:'正在前往'+placeNames[artKey], room:artKey, origin});
  const scene = preparePrelude(prelude);
  L.Passage.cross('map', () => {
    if (!stillCurrent()) return;
    L.Map.close();
    game.update(() => prelude);
  }, { origin, room: scene.room, ready: scene.load });
}
function enterFromWeb(reserve, title) {
  if (showcaseFlow) {
    const before=game.select(s=>s);
    return showcaseFlow.enterScene(before, reserve(before), {title, room:'pool'});
  }
  L.Console.close(); game.update(reserve);
}
async function listen(id) {
  const bud=game.get().buds.find(b=>b.id===id && b.available);
  if (!bud) return;
  const ok=await L.Confirm.ask({title:bud.title,en:'EMERGENCE',caption:'正在成形的念头',icon:'cognition',
    note:'似乎有新的念头正在成形。倾听它，将用去本季的切面。',accept:'倾听此刻',cancel:'留在星图'});
  if (!ok || L.store.get('mode')!=='web' || !game.get().buds.some(b=>b.id===id&&b.available)) return;
  return enterFromWeb(s=>E.reserveBud(s,id), '正在感应成形的念头');
}
function review(id) {
  const before=game.get();
  if (!before.reviewAvailable || !before.decay?.hitNodeIds.includes(id)) return;
  const next=game.update(s=>E.lingerReview(s,id));
  if (next!==before) {L.Web.showReview(id);L.Feedback.banner('web','shield','驻留温习 · '+nodeName(id));}
}
async function reunite(id) {
  const slot=game.get().cradle.find(c=>c.coreId===id && c.reunionAvailable);
  if(!slot) return;
  const ok=await L.Confirm.ask({title:slot.name,en:'REUNION',icon:'cognition',note:'循着熟悉的星线，与她重逢。将用去本季切面。',accept:'循光重逢',cancel:'留在星图'});
  if(!ok || L.store.get('mode')!=='web' || !game.get().cradle.some(c=>c.coreId===id&&c.reunionAvailable)) return;
  return enterFromWeb(s=>E.reserveReunion(s,id), '正在循光重逢');
}
const actions={season:getRun, inspirationCapacity:run=>Math.max(E.inspirationSupply(run), E.carryLimit(run)),listen,reunite, canConnect:()=>game.get().cycle<7 && ['brief','choose','web_step'].includes(game.get().phase),
  connect(a,b) {
    const before=game.get();
    if (actions.canConnect() && game.update(s=>E.addLink(s,a,b))!==before) return;
    L.Feedback.banner('web','cognition',before.cycle>=7?'退潮期间，星线静止':before.inspiration?'此刻无法牵线':'灵感尚未凝聚');
  }};
function gains(run) {
  const entry=run.history.at(-1), result=[];
  if(!entry || entry.slice!==run.slice) return result;
  function add(title,icon,names) {if(names.length) result.push({title,icon,names});}
  add('星辰点亮','cognition',entry.gained.map(nodeName));
  add('星辰熄灭','cognition',entry.lost.map(nodeName));
  const born=seasonEvents.filter(e=>e.type==='graph_changed').flatMap(e=>e.bornSatelliteIds);
  add('伴星凝结','satellites',game.get().satellites.filter(s=>born.includes(s.id)&&s.status==='attached').map(s=>s.name));
  if(entry.itemId) add('带回','archive',run.items.filter(i=>i.id===entry.itemId).map(i=>i.name));
  add('观测记录','archive',entry.changes.filter(s=>!s.startsWith('带回')));
  return result;
}
stage.dataset.engine='v3';
L.AgentPresence = installAgentPresence(stage);
const showcaseFlow = showcase ? (await import('./v3-showcase.js')).showcaseTransitions(L, game, preparePrelude) : null;
if(preview || showcase) stage.dataset.preview=params.get('preview');
stage.querySelector('#demo')?.setAttribute('hidden','');
installSystem(L,runPort);
const skipTitle = params.has('preview') || ['numbers','debug','skipTitle'].some(key=>params.get(key)==='1');
installTitle(L,runPort,{enabled:!skipTitle});
for (const [key,name] of Object.entries(placeNames)) if (key!=='pool') L.Shore.register(key,name,sceneArt[key]);
installWeb(L,{catalog:chart.catalog,game:chart,ink:spectrumInk(chart),spacing:1.075,actions,makeTopology:createTopology});
installInspector(chart,chart.catalog.NODES,review,listen);
const mapPorts={forecast,outingForecast,canVisit,checkOuting,selectAir:E.selectAir,sceneArt,
  previewAir:(_,air)=>game.select(s=>E.selectAir(s,air).run),
  lookbackAvailable:()=>false, instruments:()=>game.get().instruments, claimInstrument:id=>game.update(s=>E.claimInstrument(s,id))};
installConsoleMap(L,runPort,mapPorts);
installRooms(L,runPort,{canVisit,forecast,chooseAction:E.chooseAction,depart,outingEstimate:outingForecast});
const matchingSeeds = (_, { item }) => game.select(s => Object.values(s.run.web.satellites).filter(sat =>
  sat.status === 'attached' && sat.catalyst?.itemTags?.some(tag => item.tags?.includes(tag)))
  .map(sat => ({ targetKnowledgeId: sat.catalyst.targetId, name: sat.name })));
installConsoleArchive(L,{get:()=>({...getRun(),web:chart.get().web}),subscribe:game.subscribe},{
  shelves:archiveShelves(game), reportReadings:i=>({support:i.supportLevel ? '补给增加' : '常规补给',scrutiny:i.scrutiny ? '观察趋密' : '例行观察'}),
  nodeName,matchingSeeds,readMemory:replay,cameraPlace,catalogue:chart.catalog.NODES});
installVitals(L,runPort,{selectAir:E.selectAir,forecast});
installTheatre(L,runPort,{applyChoice:E.applyChoice,setBeat:E.setBeat,startScene:E.playScene,
  prepareReply:sample.prepareReply,
  commitAction:(s,room,id)=>E.commitAction(s,roomAction(room,id)),commitOuting:(s,dest,mode)=>E.commitAction(s,tripAction(dest,mode)),
  carryForward:E.carryForward, enterWebStep:E.enterWebStep,finishWebStep:E.advanceSlice,settleWithLedger:sample.settle ?? E.settleSlice,
  closeSeason:showcaseFlow?.finishSeason,
  sceneRoom:run=>run.phase==='prelude' ? game.select(preparePrelude).room : cameraKey(game.get().scene?.location),
  sceneText, gains, prepareScene:()=>game.select(preparePrelude),
  previewChoice:(_,k)=>game.select(s=>E.applyChoice(s,k).run),previewReport:(_,k)=>game.select(s=>E.settleSlice(E.applyChoice(s,k)).run),
  choiceImpact(host,k) {
    const c=game.get().scene?.choices[k];
    if (!c) {host.replaceChildren();return;}
    host.textContent=c.hint;
    for(const [key,label] of [['hydration','凝润'],['pressure','心绪']]) {
      if(!c.impact[key+'Magnitude']) continue;
      host.append(' · '+label+c.impact[key].label);
      host.insertAdjacentHTML('beforeend',beads({level:c.impact[key+'Magnitude'],tone:c.impact[key].kind}));
    }
  }});
startStage(L,{watch(fn){
  const draw=()=>{const v=game.get(), r=getRun();
    const hasResonance = v.cycle < 7 && r.items.some(item => matchingSeeds(null, { item }).length > 0);
    fn({selecting:['brief','choose'].includes(v.phase),canAdvance:v.phase==='web_step',
    budReady:v.buds.some(b=>b.available),webPending:v.phase==='web_step',visitDue:!!instituteYear(r),hasResonance});};
  game.subscribe(draw);draw();},finish:()=>L.Theatre.finish()});
installFeedback(runPort,(prev,next,events)=>{
  if (prev.runIndex!==next.runIndex) return [];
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
  liveStars:v.nodes.filter(n=>n.alive).map(n=>({id:n.id,name:n.name})),
  extinguishedStars:v.nodes.filter(n=>!n.alive).map(n=>({id:n.id,name:n.name}))};},subscribe:runPort.subscribe,
  recordWhisper(input,reply) { game.update(s=>E.recordWhisper(s,input,reply)); }};
installWhisper(readingPort);
if(!preview) installSeason(readingPort, { beforeReveal:showcaseFlow?.revealSeason });
installFinale(game,{cradle:sample.cradle});
game.subscribe((v,old,events)=>{
  if (v.phase==='prelude') L.Hud.stopSpeech?.();
  for(const e of events) if(e.type==='bud_ready') L.Feedback.banner('web','cognition','闭环里凝出了一枚晶蕾');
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
if (presenceDemo) presenceDemo.play(presencePreview, params, L, game);

if (game.corrupt !== null && !skipTitle) {
  const exportRaw = await L.Confirm.ask({title:'自动记录无法读取', note:'原始记录已保留。可先下载原始文件，再选择是否开始新的观测。',
    accept:'导出原始损坏数据', cancel:'继续处理', warning:true});
  if (exportRaw) downloadSave(game.corrupt,'lutie-corrupt.json');
  if (await L.Confirm.ask({title:'开启新的观测？',note:'原始数据将保存在本机的损坏记录备份中。',accept:'忽略并开启新观测',cancel:'保留原档',warning:true})) game.ignoreCorrupt();
}
