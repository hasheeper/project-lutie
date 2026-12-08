import assert from 'node:assert/strict';
import test from 'node:test';
import { createErrorGate } from '../src/llm/error-gate.ts';
import { createGame, keys } from '../src/browser/store-v3.ts';
import { DEFAULT_TIMEOUT_SEC, emptyConfig, rebindSlots, validConfig } from '../src/browser/preferences.ts';

test('legacy config loads with per-role timeouts and validates new writes',()=>{
  const c=emptyConfig();for(const b of Object.values(c.slots))delete b.timeoutSec;
  const db=new Map([[keys.config,JSON.stringify(c)]]);
  const game=createGame({storage:{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)}});
  for(const [role,seconds] of Object.entries(DEFAULT_TIMEOUT_SEC)) assert.equal(game.config.slots[role].timeoutSec,seconds);
  for(const invalid of [0,4,5.5,null,'10']) {c.slots.fast.timeoutSec=invalid;assert.equal(validConfig(c),false);}
  c.slots.fast.timeoutSec=27;assert.ok(game.setConfig(c));assert.equal(game.config.slots.gm.timeoutSec,600);
});

test('synchronizing the model or removing its source preserves each role timeout',()=>{
  const slots={fast:{providerId:'a',model:'x',timeoutSec:13},gm:{providerId:'b',model:'g',timeoutSec:97},writer:{providerId:'b',model:'w',timeoutSec:41}};
  const synced=rebindSlots(slots,slots.fast);
  assert.deepEqual(synced.gm,{providerId:'a',model:'x',timeoutSec:97});
  assert.deepEqual(synced.writer,{providerId:'a',model:'x',timeoutSec:41});
  const replaced=rebindSlots(slots,{providerId:'a',model:''},'b');
  assert.deepEqual(replaced.fast,slots.fast);assert.deepEqual(replaced.writer,{providerId:'a',model:'',timeoutSec:41});
});

test('same-slice load, reset, backup, next run and title invalidate synchronously; ordinary saves do not',()=>{
  const game=createGame();let count=0;
  const off=game.onSessionReset(()=>{assert.equal(game.sessionEpoch,++count);});
  game.saveSlot('slot-1');const backup=game.exportBackup();
  assert.equal(count,0);
  assert.ok(game.load('slot-1'));assert.ok(game.reset());assert.ok(game.importBackup(backup));
  game.update(s=>({...s,run:{...s.run,runIndex:s.run.runIndex+1}}));
  game.invalidateSession();
  assert.equal(count,5);off();game.invalidateSession();assert.equal(count,5);
});

const diag={initial:{role:'fast',raw:'消息',elapsedMs:1},repairTrace:[]};
test('closing settings asks again; saved retry resumes once on the original request',async()=>{
  const actions=['settings','settings'];let opens=0, closes=0;
  const gate=createErrorGate({epoch:()=>0,choose:async()=>actions.shift(),openSettings(){
    opens++;assert.equal(gate.debugBridge.read().input,'原句');
    if(opens===1)gate.settingsClosed();
    else {assert.ok(gate.debugBridge.retryAfterSave());assert.equal(gate.debugBridge.retryAfterSave(),false);}
  },closeSettings(){closes++;gate.settingsClosed();}});
  assert.equal(await gate.recover(diag,12,'原句',0,new AbortController().signal),'retry');
  assert.equal(opens,2);assert.equal(closes,1);assert.equal(gate.debugBridge.read().canRetry,false);
});

test('reset disposes the frozen dialog and settings; stale requests never reopen',async()=>{
  for(const where of ['dialog','settings']){
    const game=createGame();let shown;const entered=new Promise(r=>{shown=r;});
    const gate=createErrorGate({epoch:()=>game.sessionEpoch,choose:async signal=>{
      if(where==='settings')return 'settings';
      shown();return new Promise(r=>signal.addEventListener('abort',()=>r(null)));
    },openSettings:shown,closeSettings(){}});
    game.onSessionReset(gate.reset);
    const signal=new AbortController().signal;
    const pending=gate.recover(diag,1,'旧',game.sessionEpoch,signal);
    await entered;game.invalidateSession();assert.equal(await pending,null);assert.equal(gate.debugBridge.read(),null);
    assert.equal(await gate.recover(diag,1,'旧',0,signal),null);
  }
});

