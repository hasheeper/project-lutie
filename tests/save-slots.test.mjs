import { withCarrier, paidCarry } from './carrier-fixture.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, keys, slotIds, parseBackup, backupName } from '../src/browser/store-v3.ts';
import { chooseAction } from '../src/game/engine-v3.ts';
function storage() {
  const db = new Map();
  return { getItem:k=>db.get(k) ?? null, setItem:(k,v)=>db.set(k,v), removeItem:k=>db.delete(k) };
}
test('auto-record migrates the old flag, accepts explicit saves and restores the opening', () => {
  const db = storage(); db.setItem('lutie.game.autoRecord','off');
  const g = createGame({storage:db}); g.update(chooseAction);
  assert.equal(g.hasAuto,false); assert.ok(g.saveNow());
  const restored = createGame({storage:db});
  assert.equal(restored.savedAt,g.savedAt); assert.equal(restored.get().phase,'choose');
  assert.ok(restored.reset()); assert.equal(restored.get().phase,'brief');
  restored.setAutoRecord(true); assert.ok(createGame({storage:db}).autoRecord);
});
test('six independent slots support overwrite, exact run restore and deletion while preserving permanent records', () => {
  const g = createGame(), first = g.select(s=>s.run);
  for (const id of slotIds) assert.ok(g.saveSlot(id));
  assert.equal(g.saveSlot('slot-7'),false);
  g.update(s=>({...chooseAction(s),profile:{...s.profile,researchFacts:['dried_out']}}));
  assert.ok(g.saveSlot('slot-2')); assert.ok(g.load('slot-1'));
  assert.deepEqual(g.select(s=>s.run),first);
  assert.deepEqual(g.select(s=>s.profile.researchFacts),['dried_out']);
  assert.ok(g.load('slot-2')); assert.equal(g.get().phase,'choose'); assert.ok(g.deleteSlot('slot-2'));
  assert.equal(g.load('slot-2'),false);
});
test('corrupt JSON and invalid state survive ordinary and explicit writes until acknowledged', () => {
  for (const raw of ['{broken','{}','']) {
    const db = storage(); db.setItem(keys.core,raw);
    const g = createGame({storage:db}); g.update(chooseAction);
    assert.equal(g.corrupt,raw); assert.equal(g.saveNow(),false); assert.equal(db.getItem(keys.core),raw);
    assert.ok(g.ignoreCorrupt()); assert.equal(db.getItem(keys.core+'.corrupt'),raw); assert.ok(g.saveNow());
  }
});
test('backups validate every slot before import, omit local credentials and retain preferences across erasure', () => {
  const db = storage(), g = createGame({storage:db}); g.saveSlot('slot-6'); g.update(chooseAction);
  const c = g.config; c.providers.push({id:'p',protocol:'openai',name:'p',model:'small',baseUrl:'https://example.org',apiKey:'secret-token'});
  c.mode='online'; assert.ok(g.setConfig(c)); g.setSetting('pace',0.8);
  const text = g.exportBackup(); assert.ok(!text.includes('secret-token')); assert.match(backupName(),/^lutie-save-\d{8}-\d{4}\.json$/);
  const data=JSON.parse(text); data.slots[0].state.run.phase='wrong';
  const before=db.getItem(keys.core); assert.throws(()=>g.importBackup(JSON.stringify(data)),/校验/); assert.equal(db.getItem(keys.core),before);
  assert.ok(g.clearAll()); assert.equal(db.getItem(keys.slots),null);
  assert.equal(createGame({storage:db}).settings.pace,0.8); assert.deepEqual(createGame({storage:db}).config,c);
  assert.ok(g.importBackup(text)); assert.equal(g.get().phase,'choose'); assert.equal(parseBackup(g.exportBackup()).slots.length,1);
});
test('quota failure reports immediately and rolls back partial multi-key imports', () => {
  const db=storage(), errors=[], g=createGame({storage:db,onError:e=>errors.push(e)}); g.update(chooseAction); g.saveSlot('slot-1');
  const text=g.exportBackup(); g.clearAll();
  const put=db.setItem; db.setItem=(k,v)=>{if(k===keys.core) throw new DOMException('', 'QuotaExceededError'); put(k,v);};
  assert.equal(g.importBackup(text),false); assert.equal(db.getItem(keys.slots),null); assert.deepEqual(g.slots,[]);
  assert.equal(g.saveNow(),false); assert.match(errors.pop(),/空间不足/);
});
test('reading and resealing an early slot keeps later crystals and archive entries unique', async () => {
  const { finalizeRun, startNextRun, cycleOfV3, previewNextDecay } = await import('../src/game/engine-v3.ts');
  const { briefOf, capOf } = await import('../src/game/state.ts');
  const db=storage(), g=createGame({storage:db}); g.saveSlot('slot-1');
  const seal = (s,at) => {
    const cap=capOf(42);
    const wild={...s.run.web.nodes.glass,id:'wild',name:'晚潮',semanticKey:'晚潮',role:'dynamic',parentIds:['water','glass'],intrinsic:{p:0,k:0,m:35}};
    const run={...s.run,web:{...s.run.web,nodes:{...s.run.web.nodes,wild}},slice:42,cycle:cycleOfV3(42),phase:'summary',seasonBrief:briefOf(42),vitals:{
      ...s.run.vitals,hyd:cap,hydCap:cap,pressCap:cap}};
    run.lastDecay = previewNextDecay({...s,run:{...run,phase:'brief'}});
    return finalizeRun({...s,run},{intent:'none',nodeIds:['wild']},at);
  };
  g.update(s=>seal(s,123)); const profile=g.select(s=>s.profile);
  assert.equal(profile.cabinet.length,1); g.update(s=>startNextRun(s,[]));
  g.load('slot-1'); assert.equal(g.get().runIndex,1); assert.deepEqual(g.select(s=>s.profile),profile);
  g.update(s=>seal(s,456));
  const reopened=createGame({storage:db}); assert.equal(reopened.corrupt,null);
  assert.equal(reopened.get().cabinet.length,1); assert.equal(reopened.get().wildArchive.length,2);
});

test('folio captures the chosen branch, camera, hydration and living mind at the saved cursor', async () => {
  const { applyChoice, commitAction, playScene, setBeat, startNewRun } = await import('../src/game/engine-v3.ts');
  const scene = playScene(commitAction(startNewRun(), {kind:'room',room:'living'}));
  const selected = setBeat(applyChoice(scene,1),3);
  const {run} = selected, db = createGame({initial:selected});
  const line = run.turn.script.beats[2].choices[1].then[0].text;
  assert.equal(db.currentMeta.excerpt,Array.from(line).slice(0,34).join(''));
  assert.equal(db.currentMeta.locationKey,'living');
  assert.equal(db.currentMeta.phase,'theatre');
  db.saveNow();
  db.setAutoRecord(false);
  const mind = {...run.web.nodes.water, intrinsic:{p:0,k:0,m:90}};
  db.update(s=>({...s,run:{...run, vitals:{...run.vitals, hyd:1}, web:{...run.web,nodes:{...run.web.nodes,water:mind}}}}));
  db.saveSlot('slot-1');
  const {meta} = db.slots[0];
  assert.equal(meta.hydKind,'critical');
  assert.equal(meta.hasMind,true);
  assert.notEqual(db.autoMeta.hydKind,meta.hydKind);
  assert.equal(db.autoMeta.hasMind,false);
});

test('folios resolve special stories, solo shopping and carry preludes to their actual camera', async () => {
  const { commitAction, playScene, startNewRun } = await import('../src/game/engine-v3.ts');
  const fresh = startNewRun();
  for (const [mode,key] of [['carry','shoal'],['solo','pool']]) {
    const prelude = mode === 'carry' ? paidCarry(withCarrier(),'shoal') : commitAction(fresh,{kind:'outing',mode,dest:'shoal'});
    assert.equal(prelude.run.phase,'prelude');
    assert.equal(createGame({initial:prelude}).currentMeta.locationKey,key);
    assert.equal(createGame({initial:playScene(prelude)}).currentMeta.locationKey,key);
  }
  const g = createGame({initial:playScene(commitAction(fresh,{kind:'room',room:'pool'}))});
  for (const target of ['bud_insight','core_reunion']) {
    g.update(s=>({...s,run:{...s.run,turn:{...s.run.turn,target}}}));
    assert.equal(g.currentMeta.locationKey,'pool');
  }
});

test('slot annotations round-trip independently of the auto record, saved time and game state', () => {
  const db = storage(), g = createGame({storage:db});
  g.saveSlot('slot-1'); g.saveSlot('slot-2'); g.update(chooseAction);
  const before = structuredClone(g.slots[0]), auto = db.getItem(keys.core), current = g.select(s=>s);
  assert.equal(g.setSlotNote('slot-3','空'),false);
  assert.ok(g.setSlotNote('slot-1','  窗边\n' + '🌊'.repeat(30) + ' '));
  const note = '窗边 ' + '🌊'.repeat(25);
  assert.deepEqual(createGame({storage:db}).slots[0],{...before,note});
  assert.equal(g.slots[1].note,undefined);
  assert.equal(db.getItem(keys.core),auto);
  assert.equal(g.select(s=>s),current);
  const backup=g.exportBackup(), other=createGame();
  assert.ok(other.importBackup(backup));
  assert.equal(other.slots[0].note,note);
  const put=db.setItem;
  db.setItem=()=>{throw Error('quota');};
  assert.equal(g.setSlotNote('slot-1','写满'),false);
  assert.equal(g.slots[0].note,note);
  db.setItem=put;
  assert.ok(g.setSlotNote('slot-1','  '));
  assert.equal(createGame({storage:db}).slots[0].note,undefined);
});

test('legacy backup derives new folio metadata from its state and sanitizes imported annotations', () => {
  const g=createGame(); g.saveSlot('slot-1');
  const old=JSON.parse(g.exportBackup()), entry=old.slots[0];
  entry.meta={mode:'offline',locationKey:'bud_insight',excerpt:'旧摘要'};
  assert.ok(g.importBackup(JSON.stringify(old)));
  assert.equal(g.slots[0].note,undefined);
  assert.equal(g.slots[0].meta.locationKey,'pool');
  assert.ok(g.slots[0].meta.excerpt && g.slots[0].meta.excerpt !== '旧摘要');
  assert.deepEqual(g.slots[0].state,entry.state);
  entry.note=' 水面\n上'+'雪'.repeat(35);
  g.importBackup(JSON.stringify(old));
  assert.equal(g.slots[0].note,'水面 上'+'雪'.repeat(24));
});
