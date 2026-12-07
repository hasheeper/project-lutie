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
