import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/game/engine-v3.ts';
import { canCarryItem, drawOutingItem, hasUncollectedOutingItem, itemTarget, soloStock } from '../src/game/outings.ts';
import { itemEventCue } from '../src/game/event-director.ts';
import { parseGame } from '../src/game/save-v3.ts';
import { compileDirectorContext, compileRoomSceneContext } from '../src/llm/context.ts';
import { guardSceneSettlement } from '../src/llm/cognition-guard.ts';
import { parseSceneSettle } from '../src/llm/codec.ts';
import { runSceneSettlement } from '../src/llm/gm-agent.ts';
import { sceneItemBudget } from '../src/game/scene-items.ts';
import { compileItemSensory, recognized } from '../src/llm/perception.ts';
import { createRelicMatcher, relicKey, RELIC_PATHS } from '../prototype/js/relic-match.js';
import { icons as GENERATED_ICONS } from '../prototype/js/relic-icons.generated.js';
import { settlementDeltas } from '../src/koma-app/inspector.ts';

const pool = {kind:'room',room:'pool'};
const restore = s => parseGame(E.serializeGame(s));
const advance = s => E.advanceSlice(E.enterWebStep(s),{});
const finish = (s,proposal) => E.settleSlice(E.supplySceneSettlement(s,s.run.turn,proposal));
const next = s => advance(E.settleSlice(E.applyChoice(E.playScene(E.commitAction(s,pool)),0)));

function specificKeepsake(dest,templateId,slice) {
  const heldItems=soloStock[dest].filter(t=>t.templateId!==templateId);
  return drawOutingItem(dest,'solo',{slice,heldItems});
}

function performed(s, text, action=pool, explicitExit=false) {
  const opened = E.playScene(E.commitAction(s,action,'narrative'),{
    id:'scene',where:'窗边',beats:[{speaker:'inner',text:'水光绕着窗沿轻轻地晃。',
      choices:[{label:'凑近一点',hint:'听她说'},{label:'把暖流螺收好',hint:'留下'}]}],
  });
  const response = {kind:'close',afterBeat:0,beats:[{speaker:'inner',text}],
    snapshotQuote:'水声',journal:{entry:'她听到了。'},settlement:null};
  return explicitExit ? E.closeSceneWithResponse(opened,'合书',response) : E.applyChoice(opened,0,response);
}

test('fixed catalog has 18 targets and versioned artwork, including the two old homonyms',()=>{
  const templates = Object.values(soloStock).flat();
  assert.deepEqual(Object.values(soloStock).map(a=>a.length),[6,5,7]);
  for (const [key,count] of Object.entries({target:18,room:7,kind:5,templateId:18})) {
    assert.equal(new Set(templates.map(t=>t[key])).size,count);
  }
  const icons = new Set();
  for (const [dest,stock] of Object.entries(soloStock)) {
    const heldItems = [];
    while (heldItems.length < stock.length) {
      assert.ok(hasUncollectedOutingItem(dest,'solo',heldItems));
      const item = drawOutingItem(dest,'solo',{slice:5,heldItems});
      const t = stock.find(entry=>entry.templateId===item.templateId);
      assert.ok(t && !heldItems.some(held=>held.templateId===item.templateId));
      assert.equal(itemTarget(item),t.target);
      assert.ok(t.note && t.lutieSense && t.aliases.length);
      const key = relicKey({...item,iconId:'feather'});
      assert.ok(RELIC_PATHS[key] && key!=='feather');
      icons.add(key);
      heldItems.push(item);
    }
    assert.equal(hasUncollectedOutingItem(dest,'solo',heldItems),false);
  }
  assert.equal(icons.size,18);
  const marker = specificKeepsake('institute','waterproof-marker',5);
  assert.equal(marker.room,'office');
  assert.equal(itemTarget(marker),'mark');
  assert.equal(relicKey(marker),'marker');
  for (const room of ['office','pool','wetdeck','living','dining']) assert.equal(canCarryItem(marker,room),true);
  assert.equal(canCarryItem(marker,'bedroom'),false);
  for (const [templateId,target,icon] of [
    ['ether-sand','kin','etherSand'],['field-scope','prism','scope'],
    ['market-bell','clock','bell'],['sand-glass','window','shard'],['shell-chime','shell','shell'],
    ['tide-mirror','mirror','mirror'],['mimic-sample','mimic','slide'],['clock-key','door','key'],
    ['sample-slide','mirror','slide'],['twin-sample','kin','flask'],
    ['waterproof-marker','mark','marker'],
  ]) {
    assert.equal(itemTarget({templateId}),target);
    assert.equal(relicKey({templateId}),icon);
  }
});

test('solo stock varies across runs, repeats on reload and reaches the back of each shelf early',()=>{
  const schedule = [5,6,10,11,15,16,20];
  for (const [dest,stock] of Object.entries(soloStock)) {
    const orders = new Set();
    const early = new Set();
    for (const runIndex of [1,2,3]) {
      const heldItems = [];
      for (const slice of schedule.slice(0,stock.length)) {
        const ctx = {runIndex,slice,heldItems};
        const item = drawOutingItem(dest,'solo',ctx);
        assert.deepEqual(drawOutingItem(dest,'solo',structuredClone(ctx)),item);
        if (slice === 5) {
          const state = E.startNewRun();
          state.run.runIndex = runIndex;
          assert.deepEqual(E.soloOuting(state,dest,'narrative').run.items[0],item);
          if (runIndex === 1 && dest === 'street') assert.equal(item.templateId,'caramel-cup');
        }
        if (slice < 10) early.add(item.templateId);
        heldItems.push(item);
      }
      assert.equal(hasUncollectedOutingItem(dest,'solo',heldItems),false);
      orders.add(heldItems.map(item=>item.templateId).join(','));
    }
    assert.equal(orders.size,3);
    assert.ok(stock.slice(3).some(t=>early.has(t.templateId)));
  }
});

test('relic art catalog (100-120 icons), golden 48-case matcher, shuffled-order invariance & L.Icons output', async () => {
  assert.ok(GENERATED_ICONS.length >= 100 && GENERATED_ICONS.length <= 120, `expected 100-120 icons, got ${GENERATED_ICONS.length}`);
  assert.equal(Object.keys(RELIC_PATHS).length, GENERATED_ICONS.length);

  // 48+ golden test cases covering §三.4 table, §七.3 examples, boundaries, conflicts, exclusions & Batch 6 additions
  const goldenNames = {
    黄铜提灯: 'lamp', 黄铜怀表: 'clock', 干花玻璃瓶: 'bottle', 焦糖味热茶: 'tea', 糖纸折船: 'paperBoat',
    书签丝带: 'ribbon', 渔猫阿卡送的暖流螺: 'conch', 海玻璃风铃: 'bell', 书签: 'bookmark',
    冰糖色石子: 'shard', 蜂蜜黄油面包: 'bread', 小纸船: 'paperBoat', 旧标本夹: 'herbarium',
    旧录声匣: 'recorder', 藏在盒底的羽毛笔: 'feather', '小 · 提 灯': 'lamp', 海浪里的小瓶: 'bottle',
    'ＰＡＰＥＲ　ＢＯＡＴ': 'paperBoat', 'Old Clock': 'clock', 'old map, key': 'key', 'key lamp monkey': 'lamp',
    'glass-bottle': 'bottle', 'Sea Shell': 'shell', 'crystal-ball': 'crystalBall',
    毛线围巾: 'scarf', 蓝灰毛线球: 'yarn', 玻璃水母挂件: 'jellyfish', 干海星: 'starfish',
    红珊瑚枝: 'coral', 旧拍立得相片: 'polaroid', 海边漂流木: 'driftwood', 便携透明玻璃盒: 'glassBox',
    泛黄观测本: 'notebook', 白瓷茶壶: 'teapot', 旧黑胶唱片: 'vinyl', 发条水晶球: 'crystalBall',
    火漆印邮票: 'stamp', 小铜胸针: 'brooch', 贝壳花纹发夹: 'hairpin', 木柄油纸伞: 'umbrella',
    细长沙漏: 'hourglass', 远海灯塔模型: 'lighthouse', 香薰蜡烛: 'candle', 干压睡莲: 'lotus',
    玻璃糖罐: 'jar', 蓝白折扇: 'handFan', 木雕小鲸鱼: 'whale', 千纸鹤: 'origami',
    旧铁锚挂坠: 'necklace', 生锈船锚: 'anchor', 焦糖曲奇: 'cookie', 柠檬小蛋糕: 'cake', 海盐硬糖: 'candy',
    粗线毛袜: 'socks', 软绒小抱枕: 'pillow', 双筒观鸟镜: 'binoculars', 铜制罗盘: 'compass',
    水下耐水记号笔: 'marker', 耐水画笔: 'marker',
    书包: null, 台灯油: null, 贝壳扣: null, 贝壳粉: null, 戒指盒: null, 黄铜: null, 焦糖: null,
    茶杯套: null, 温暖微光: null, monkey: null, daylight: null, bluebell: null,
  };
  const goldenItems = [
    [{ name: '海上来的月光', iconHint: '纸船' }, 'paperBoat'],
    [{ name: '小提灯', tags: ['玻璃', '甜品'] }, 'lamp'],
    [{ name: '纸', tags: ['船'] }, null],
    [{ tags: ['海', '浪'] }, null],
    [{ name: '薄雾', sensory: '小船边漂着一片羽毛。' }, 'feather'],
    [{ name: '细丝带', iconHint: '未知', iconId: 'constructor' }, 'ribbon'],
    [{ name: '细丝带', iconHint: '书签', iconId: 'feather' }, 'feather'],
    [{ tags: ['银勺', '铜铃'] }, 'bell'],
    [{ tags: ['铜铃', '银勺'] }, 'bell'],
    [{ name: '未知的雾气', kind: 'ether', iconHint: '???', tags: ['无名'] }, null],
    [{ name: '琥珀糖纸', templateId: 'caramel-cup' }, 'pudding'],
    [{ name: '旧砂瓶', templateId: 'ether-sand', templateVersion: 2 }, 'starJar'],
    [{ name: '旧镜筒', templateId: 'field-scope', templateVersion: 2 }, 'telescope'],
  ];

  for (const [name, key] of Object.entries(goldenNames)) assert.equal(relicKey({ name }), key, name);
  for (const [item, key] of goldenItems) assert.equal(relicKey(item), key, JSON.stringify(item));

  // Shuffled dictionary order invariance (3 deterministic permutations)
  for (const shift of [17, 53, 97]) {
    const shuffled = GENERATED_ICONS.map((_, idx) => GENERATED_ICONS[(idx * shift + 11) % GENERATED_ICONS.length]);
    const matcher = createRelicMatcher(shuffled);
    for (const [name, key] of Object.entries(goldenNames)) {
      assert.equal(matcher.relicKey({ name }), key, `shuffle(${shift}) ${name}`);
    }
    for (const [item, key] of goldenItems) {
      assert.equal(matcher.relicKey(item), key, `shuffle(${shift}) ${JSON.stringify(item)}`);
    }
  }

  // Verify L.Icons.relicKey / forItem from prototype/js/icons.js (monoline 1.35px + sensory fallback)
  const prevWindow = globalThis.window;
  globalThis.window = { Lutie: {} };
  try {
    await import('../prototype/js/icons.js');
    const Icons = globalThis.window.Lutie.Icons;
    assert.equal(Icons.RELIC_KEYS.length, GENERATED_ICONS.length);
    assert.equal(Icons.relicKey({ name: '冰糖色石子' }), 'shard');
    assert.equal(Icons.relicKey({ name: '蜂蜜黄油面包' }), 'bread');
    const svgKnown = Icons.forItem({ name: '渔猫阿卡送的暖流螺', kind: 'sound' });
    assert.match(svgKnown, /viewBox="0 0 24 24"/);
    assert.match(svgKnown, /stroke-width="1\.35"/);
    assert.match(svgKnown, /ico--conch/);
    const svgFallback = Icons.forItem({ name: '温暖微光', kind: 'ether' });
    assert.match(svgFallback, /ico--sense-ether/);
    assert.match(svgFallback, /ico--relic/);
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

test('the unfolded afternoon gives Writer the cost of holding shape and keeps the old conch in the background',()=>{
  const conch=specificKeepsake('shoal','ocean-shell',5);
  let state=E.startNewRun();
  state.run.items=[conch];
  const shown=performed(state,'她听见了。',{...pool,itemId:conch.id});
  state=advance(finish(shown,{recognizedItemId:conch.id}));
  while (state.run.slice<15) state=next(state);
  state=restore(state);
  assert.ok(recognized(state.run,conch));
  const eventId='fixed-unfolded-afternoon';
  state.run.activeEventCue={eventId,room:'pool',kind:'fixed',teaser:'水底'};
  const scene=E.commitAction(state,pool,'narrative');
  assert.equal(scene.run.turn.eventId,eventId);
  const writer=compileRoomSceneContext(scene.run);
  assert.match(writer.现场,/使着力气.*以太.*轮廓.*手臂.*水母伞盖/s);
  assert.deepEqual(writer.身边的东西,[]);
  assert.ok(compileDirectorContext(scene).信物.some(item=>item.id===conch.id));
  assert.match(compileRoomSceneContext(scene.run,'看看海螺').身边的东西.join(''),/深湾螺/);
  const ordinary=E.commitAction(state,{...pool,itemId:conch.id},'narrative');
  assert.match(compileRoomSceneContext(ordinary.run).身边的东西.join(''),/深湾螺/);
});

test('03/19/20 survive closing and next-season restores with real instance evidence',()=>{
  let start = E.soloOuting(E.startNewRun(),'street','narrative');
  while (start.run.slice<8) start=advance(finish(performed(start,'她朝我晃了晃。'),{}));
  for (const key of ['caramel-cup','lamp-prism','picture-leaf']) {
    const base = structuredClone(start);
    if (key!=='caramel-cup') base.run.items=[specificKeepsake('street',key,6)];
    const [item] = base.run.items;
    assert.equal(item.templateId,key);
    base.run.activeEventCue=itemEventCue(base,key,item.room);
    const eventId = base.run.activeEventCue.eventId;
    for (const path of ['auto','hand','skip']) {
      const action = {kind:'room',room:item.room,...(path==='hand' && {itemId:item.id})};
      const scene = performed(base,'她点了点头。',action);
      const closed = finish(scene,path==='skip' ? {} : {recognizedItemId:item.id});
      const after = restore(advance(restore(closed)));
      assert.equal(after.run.slice,9);
      assert.equal(after.run.history.at(-1).presentedItemId,action.itemId ?? null);
      const proof = after.run.recognitions?.at(-1);
      if (path==='skip') {
        assert.equal(proof,undefined);
        continue;
      }
      assert.equal(proof.itemId,item.id);
      assert.ok(after.run.web.nodes[itemTarget(item)].alive);
      assert.equal(proof.eventId,path==='auto' ? eventId : undefined);
      assert.equal(restore(next(after)).run.slice,10);
      if (path==='hand') continue;
      for (const corrupt of [
        run=>{run.items[0].slice=9},
        run=>{run.history.at(-1).eventId='fixed-institute-letter'},
        run=>{run.history.at(-1).focusedItemId='other'},
        run=>{run.history.at(-1).id='wrong'},
      ]) {
        const bad=structuredClone(after);
        corrupt(bad.run);
        assert.equal(restore(bad),null);
      }
      const legacy=structuredClone(after);
      delete legacy.run.history.at(-1).eventId;
      delete legacy.run.history.at(-1).focusedItemId;
      delete legacy.run.recognitions[0].eventId;
      const loaded=restore(legacy);
      loaded.run.lastEventSlice.fixed=9;
      assert.equal(restore(loaded).run.recognitions[0].eventId,eventId);
      legacy.run.lastEventSlice.fixed=9;
      assert.equal(restore(legacy),null);
    }
  }
});

const shell = {name:'暖流螺',kind:'sound',sensory:'指尖碰过螺口，里头传出一阵细细的流动水声。',
  originLabel:'渔猫阿卡回来时送给露缇的纪念',linkedStar:'水',iconHint:'海螺',evidenceTurn:2};
const specimens = [
  ['渔猫阿卡把暖流螺送给了露缇。她用指尖碰了碰螺口。',shell],
  ['我把我们一起折好的糖纸小船放上桌，留着下回再玩。',
    {...shell,name:'糖纸折船',kind:'touch',room:'living',sensory:'薄薄的折痕蹭着指尖，船底还留着一点甜香。',originLabel:'窗边共折',iconHint:'纸船'}],
  ['潮水退了，我把沾着盐粒的蓝色船票夹进手记，留作纪念。',
    {...shell,name:'蓝色船票',kind:'touch',room:'office',sensory:'毛边上粘着细小的盐粒，摸起来硬硬的。',originLabel:'落潮拾得',iconHint:'船票'}],
];

test('standalone online receipt places and restores each kind of keepsake exactly once',async t=>{
  const config = {mode:'online',providers:[{id:'p',name:'GM',baseUrl:'https://lutie.invalid',model:'gm',protocol:'openai',apiKey:'mock'}],
    slots:{gm:{providerId:'p',model:'gm'},fast:{}},regexRules:[]};
  let raw;
  let sent;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    sent=options.body;
    return Response.json({choices:[{message:{content:raw}}]});
  });
  for (const [text,newItem] of specimens) {
    const scene=performed(E.startNewRun(),text,pool,newItem.name==='糖纸折船');
    raw='<scene_settle>'+JSON.stringify({focusStar:'水',newItem})+'</scene_settle>';
    const {value}=await runSceneSettlement(config,scene);
    assert.ok(sent.includes(text), 'GM 能读到收尾实演');
    const pending=restore(E.supplySceneSettlement(scene,scene.run.turn,value));
    assert.equal(pending.run.items.length,0);
    const done=restore(E.settleSlice(pending));
    assert.equal(done.run.items.length,1);
    const [item]=done.run.items;
    assert.equal(item.name,newItem.name);
    assert.equal(item.linkedNodeId,'water');
    assert.equal(item.memoryId,done.run.snapshots.at(-1).id);
    assert.equal(item.source,'scene');
    assert.equal(item.room,newItem.room ?? 'pool');
    assert.ok(recognized(done.run,item));
    assert.ok(compileItemSensory(item,done.run).includes(item.name));
    assert.ok(settlementDeltas(scene.run,done.run).some(row=>row.value.includes(item.name)));
    assert.equal(E.settleSlice(done),done);
    const revisit = E.commitAction(advance(done),{kind:'room',room:item.room,itemId:item.id},'narrative');
    const lens = [{target:'path',id:'/items/'+item.id,mode:'suppress'}];
    const writer = compileRoomSceneContext(revisit.run,'',[],lens);
    assert.ok(writer.身边的东西.some(text=>text.includes(item.name)));
  }
  assert.throws(()=>parseSceneSettle('<scene_settle>{"newItem":[]}</scene_settle>'),SyntaxError);
});

test('rejected keepsake proposals never void other valid settlement entries or charge a slot',()=>{
  const base=E.startNewRun();
  const [proof]=specimens[0];
  for (const [line,patch] of [
    ['我把毛巾收了起来。',{name:'毛巾'}],
    ['阿卡把茶杯送给她。',{name:'茶杯'}],
    ['阿卡把焦糖布丁送给了露缇。',{name:'焦糖布丁',iconHint:'布丁'}],
    [proof,{name:'布丁碗',iconHint:'布丁'}],
    [proof,{linkedStar:'远方'}],
    [proof,{linkedStar:'玻璃'}],
    [proof,{evidenceTurn:0}],
    [proof,{evidenceTurn:3}],
    [proof,{room:'street'}],
    [proof,{sensory:'太短'}],
  ]) {
    const scene=performed(base,line);
    const {settlement,auditLog}=guardSceneSettlement(scene.run,{focusStar:'水',pressureDelta:-4,newItem:{...shell,...patch}});
    assert.ok(auditLog.some(line=>line.includes('newItem')),line);
    assert.deepEqual(settlement,{nodeId:'water',pressureDelta:-4});
    assert.equal(finish(scene,settlement).run.items.length,0);
  }
  const scene=performed(base,proof);
  const {settlement}=guardSceneSettlement(scene.run,{focusStar:'水',newItem:{...shell,iconHint:{}}});
  assert.ok(settlement.newItem);
  assert.equal(settlement.newItem.iconHint,undefined);
  const invalid = {pressureDelta:-4,newItem:{...shell,evidenceTurn:3}};
  const pending = restore(E.supplySceneSettlement(scene,scene.run.turn,invalid));
  assert.deepEqual(pending.run.turn.settlement,{pressureDelta:-4});
});

test('natural handmade keepsakes pass cleanly without brittle text policing while disposables stay blocked', () => {
  const base = E.startNewRun();
  const craftTurn = [
    '露缇弯起眼睛，捏着耐水画笔俯下身，笔尖落在厚卡纸上发出轻轻的沙沙声。',
    '她先照着自己面前的瓷碗画了一个圆，又紧挨着在旁边画下另一只满满当当的小碗。',
    'Yuma，露缇把两只碗都画好了。',
  ].join('');
  const drawing = {
    name: '画着两只布丁碗的厚卡纸',
    kind: 'touch',
    room: 'dining',
    sensory: '厚实微糙的卡纸上干爽不蹭花，并排画着两只小瓷碗。',
    originLabel: '寒潮天烘好布丁后共画的记号',
    linkedStar: '水',
    iconHint: '厚卡纸',
    evidenceTurn: 2,
  };
  const okScene = performed(base, craftTurn, { kind: 'room', room: 'dining' });
  const ok = guardSceneSettlement(okScene.run, { focusStar: '水', pressureDelta: -4, newItem: drawing });
  assert.deepEqual(ok.auditLog, []);
  assert.equal(ok.settlement.newItem?.name, drawing.name);
  const settled = restore(finish(okScene, ok.settlement));
  assert.equal(settled.run.items.length, 1);
  assert.equal(settled.run.items[0].name, drawing.name);

  // Closing summary turn also passes cleanly and reloads through validSceneItems
  const closeScene = performed(base, '两只小瓷碗挨着那张画好记号的厚卡纸。', { kind: 'room', room: 'dining' });
  const okClose = guardSceneSettlement(closeScene.run, { focusStar: '水', newItem: drawing });
  assert.equal(okClose.settlement.newItem?.name, drawing.name);
  assert.equal(restore(finish(closeScene, okClose.settlement)).run.items.length, 1);

  // Actual food / room fixtures remain blocked by end-anchored disposable noun check
  for (const patch of [
    { name: '焦糖布丁', iconHint: '布丁' },
    { name: '暖呼呼的甜饼干', iconHint: '饼干' },
    { name: '旧温度计', iconHint: '温度计' },
  ]) {
    const res = guardSceneSettlement(okScene.run, { focusStar: '水', newItem: { ...drawing, ...patch } });
    assert.equal(res.settlement.newItem, undefined, patch.name);
    assert.ok(res.auditLog.some(l => l.includes('newItem')), patch.name);
  }
});

test('one scene item per three slices, six per run, independently of the same-day solo purchase',()=>{
  let s=E.soloOuting(E.startNewRun(),'street','narrative');
  const give=(state,name)=>{
    const before=performed(state,'阿卡把'+name+'送给了露缇。');
    const {settlement}=guardSceneSettlement(before.run,{focusStar:'水',newItem:{...shell,name}});
    return restore(finish(before,settlement));
  };
  const shoal = E.soloOuting(E.startNewRun(),'shoal','narrative');
  shoal.run.items = [specificKeepsake('shoal','ocean-shell',shoal.run.slice)];
  assert.equal(give(shoal,'那只海螺').run.items.length,1);
  assert.equal(give(shoal,'蓝纹海螺').run.items.length,2);
  const first = give(s,'暖流螺');
  assert.deepEqual(first.run.items.map(i=>i.source),['outing','scene']);
  assert.equal(first.run.history.at(-1).itemId,undefined);
  assert.equal(give(next(advance(first)),'回声螺').run.items.length,2);
  s=next(next(advance(first)));
  assert.equal(give(s,'暖流螺').run.items.length,2);
  assert.equal(give(s,'焦糖布丁').run.items.length,2);
  for (const name of ['回声螺','流光螺','星点螺','斑纹螺','白浪螺']) s=next(next(advance(give(s,name))));
  assert.equal(sceneItemBudget(s.run).剩余名额,0);
  assert.equal(give(s,'最后的螺').run.items.length,7);
  assert.equal(sceneItemBudget(E.startNewRun().run).剩余名额,6);
  let late=E.startNewRun();
  while(late.run.slice<32) late=next(late);
  const early=advance(give(late,'暖流螺'));
  assert.equal(restore(early).run.items.length,1);
  assert.equal(give(advance(give(late,'暖流螺')),'最后的螺').run.items.length,1);
  assert.equal(give(next(late),'暖流螺').run.items.length,0);
});
