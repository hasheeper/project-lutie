import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanModelText, normalizeBeat, parseLooseJson, parseWhisper, parseWriterTurn, runWithFormatRepair } from '../src/llm/parser.ts';
import { boldChoiceGuidance, buildOpeningAnchor, buildTurnAnchor, buildTwoStepCot, compileWriterPreset, extractCleanStPresetPrompts, sceneStageGuidance, WHISPER_ANTI_CLICHE } from '../src/llm/preset.ts';
import { styleCadenceReminder } from '../src/llm/context.ts';
import { performanceMatrix, performanceMatrixFor, writerExpressionsFor } from '../src/llm/prompts.ts';
import { serializeBeatsXml } from '../src/llm/writer-fast.ts';
import { BODY_CUES, EXPRESSIONS, validBeat, lutiePerformance } from '../src/game/providers.ts';
import { emptyConfig } from '../src/browser/preferences.ts';
import { compileEventChronicle, compileWhisperContext } from '../src/llm/context.ts';
import { startNewRun } from '../src/game/engine-v3.ts';

test('cleaning preserves rule order, skips one bad regex, and strips truncated thinking',()=>{
  const rules=['[','旧','声'].map((pattern,i)=>({pattern,enabled:true,name:'规则'+i,replacement:i===1?'声':'新'}));
  assert.deepEqual(cleanModelText('<think>旧</think>旧<think>尾',rules),{text:'新',warnings:['已跳过无效正则 · 规则0']});
  assert.deepEqual(parseLooseJson('\x60\x60\x60json\n{"s":",}","list":[1,],}\n\x60\x60\x60'),{s:',}',list:[1]});
});

test('all expression and body cues round trip; damaged optional cues require no repair',()=>{
  for(const [i,expr] of EXPRESSIONS.entries()){
    const attrs={expr,body:BODY_CUES[i % BODY_CUES.length],glow:'pulse',glass:true,water:'warm'};
    const reply=parseWhisper('<cue>'+JSON.stringify(attrs)+'</cue><lutie>还在</lutie>');
    assert.deepEqual(reply,{expression:expr,body:attrs.body,glow:'pulse',glassTouch:true,water:'warm',text:'还在'});
    assert.equal(parseWhisper(`<lutie>嗯</lutie><cue expr="${expr}"/>`).expression, expr);
    assert.ok(validBeat({speaker:'lutie',text:'嗯',expression:expr}));
  }
  const defaults={text:'水',glassTouch:false,water:'none'};
  const old = { heart:'squeeze', drool:'yummy', closed_chill:'closed', chu:'pout', cat_plump:'happy',
    gentle:'humble', sleepy:'drowsy', hollow:'blank', huff:'pout' };
  for (const [expr, current] of Object.entries(old)) {
    assert.deepEqual(parseWhisper(`<cue expr="${expr}"/><lutie>水</lutie>`), {...defaults,expression:current});
    assert.ok(validBeat({speaker:'lutie',text:'水',expression:expr}));
    assert.ok(!EXPRESSIONS.includes(expr));
  }
  for(const cue of ['','<cue>坏</cue>','<cue>{"expr":"bad","water":9}</cue>']) assert.deepEqual(parseWhisper(cue+'<lutie>水</lutie>'),defaults);
  assert.throws(()=>parseWhisper('<lutie>没有结束'),SyntaxError);
  const beat=normalizeBeat({speaker:'inner',expr:'bad',body:'bad',glow:'bad',glass:'maybe'},'留影');
  assert.deepEqual(beat,{speaker:'inner',text:'留影'});assert.ok(validBeat(beat));
  assert.throws(()=>normalizeBeat({speaker:'other'},'声'),SyntaxError);
});

test('Lutie cues keep the speaker separate, hold the face and reserve nods and shakes for replies', () => {
  const { beats } = parseWriterTurn(`
    <beat speaker="lutie"><text>……疼。</text><lutie_cue expr="teary" glow="soft" glass="true" pulse="true"/></beat>
    <beat speaker="inner"><text>灯暗了下来。</text><lutie_cue/></beat>
    <beat speaker="yuma"><text>还疼吗？</text><lutie_cue speaker="lutie" body="nod"/></beat>
    <beat speaker="inner"><text>她轻轻摇了摇头。</text><lutie_cue>{"body":"shake"}</lutie_cue></beat>
    <beat speaker="npc" name="来客"><text>要坐下吗？</text><cue body="shake"/></beat>
    <beat speaker="lutie"><text>嗯。</text><lutie_cue expr="calm" body="nod"/></beat>
    <beat speaker="inner">我坐到旁边。</beat><snapshot>嗯。</snapshot><journal>记下来了。</journal>`);
  assert.equal(beats[2].speaker, 'yuma');
  assert.deepEqual(beats.map(b => b.body), [undefined, undefined, 'nod', 'shake', 'shake', 'nod', undefined]);
  assert.deepEqual(beats[1], {speaker:'inner', text:'灯暗了下来。'});
  assert.deepEqual(lutiePerformance(beats, 2), {expression:'teary', glow:'soft', afterLine:'nod'});
  assert.deepEqual(lutiePerformance(beats, 3), {expression:'teary', glow:'soft', body:'shake'});
  assert.equal(lutiePerformance(beats, 4).afterLine, 'shake');
  assert.equal(lutiePerformance(beats, 5).body, 'nod');
  assert.equal(lutiePerformance(beats, 6).expression, 'calm');
  assert.ok(beats.every(validBeat));
  const xml = serializeBeatsXml(beats);
  assert.doesNotMatch(xml, /<cue\b|undefined/);
  assert.deepEqual(parseWriterTurn(xml + '<snapshot>嗯。</snapshot><journal>记下来了。</journal>').beats, beats);
  assert.equal(parseWhisper('<lutie>嗯。</lutie><lutie_cue body="nod"/>').body, 'nod');
  assert.equal(parseWhisper('<lutie_cue>{"expr":"gentle"}</lutie_cue>听到了。').expression, 'humble');
});

test('repair uses fast or the initiating slot, traces both attempts and stops on transport failure',async t=>{
  const c=emptyConfig();c.mode='online';
  c.providers=[{id:'p',name:'P',protocol:'openai',baseUrl:'https://example.test',apiKey:'mock',model:'writer'}];
  c.slots.writer.providerId='p';
  const models=[], replies=[], payloads=[];
  t.mock.method(globalThis,'fetch', async(_,init)=>{
    const body=JSON.parse(init.body);
    models.push(body.model); payloads.push(body);
    return replies.length ? Response.json({choices:[{message:{content:replies.shift()}}]}) : new Response('故障',{status:500});
  });
  const attempt=()=>runWithFormatRepair(c,{role:'writer',raw:'丢失标签',elapsedMs:4},parseWhisper,'<lutie>正文</lutie>');
  replies.push('<lutie>仍记得</lutie>');const ok=await attempt();
  assert.equal(ok.value.text,'仍记得');assert.equal(ok.diagnostic.repairTrace.length,1);assert.deepEqual(models,['writer']);
  assert.match(payloads[0].messages[1].content,/解析失败原因：低语正文缺失或损坏/);
  c.slots.fast={providerId:'p',model:'fast'};
  replies.push('仍然坏','依旧坏');
  await assert.rejects(attempt(),e=>e.kind==='parse'&&e.diagnostic.repairTrace.length===2);
  assert.deepEqual(models,['writer','fast','fast']);
  assert.match(payloads[2].messages[1].content,/你上一次修复的输出：\n仍然坏/);
  await assert.rejects(attempt(),e=>e.kind==='http'&&e.diagnostic.repairTrace[0].status===500);
});

test('perceived memories join by slice, include season promotions, and distinguish buying from accompanying',()=>{
  const run=structuredClone(startNewRun().run);
  run.cycle=7;
  const star=Object.values(run.web.nodes)[0];
  run.web.nodes.old={...star,id:'old',name:'银铃',alive:false};
  run.web.nodes.new={...star,id:'new',name:'回声',bornSlice:6};
  run.web.satellites.promoted={name:'近音',status:'promoted',promotedTo:'new'};
  run.history=[{slice:5,room:'outing',outing:{mode:'solo',dest:'street'},itemId:'bell',quote:'街头灯海',gained:[],lost:[]},
    {slice:6,room:'outing',outing:{mode:'carry',dest:'shoal'},choice:'看潮',gained:[],lost:[]}];
  run.items=[{id:'bell',name:'铜哨',kind:'sound',room:'pool',tags:[]}];
  run.snapshots=[{slice:5,quote:'街头灯海'},{slice:6,quote:'银铃晃了一下'}];
  run.whispersThisSlice=[{input:'碰过银铃吗',reply:'银铃很凉'}];
  const ctx=compileWhisperContext(run,'','回声');
  assert.equal(ctx.共同经历.length,2);assert.match(ctx.共同经历[0],/观察窗.*振动/);
  assert.doesNotMatch(ctx.共同经历[0],/街头灯海/);assert.match(ctx.共同经历[1],/提箱.*浅滩.*回声/);
  assert.doesNotMatch(JSON.stringify([ctx.共同经历,ctx.这一季说过的话]),/银铃/);
  assert.ok(ctx.已经想不起的词.includes('银铃'));
  assert.deepEqual(ctx.想起的词,['初生朦胧（水、光、触碰、痛、玻璃、名字、回声）']);
  assert.match(ctx.身边的东西[0],/振动/);assert.deepEqual(compileEventChronicle(run),ctx.共同经历);
  assert.equal(parseWhisper('<lutie>银铃</lutie>').text,'银铃');
});

test('text-first beats strip exp-think/planning, parse pulse and cues, reject unclosed thoughts, and serialize XML history',()=>{
  const raw = `<planning>先检查语气</planning>
<beat speaker="inner">
<text>灯暗下来时，她从池底慢慢浮近玻璃。</text>
<exp-think>安静靠近，带一点好奇注视。</exp-think>
<cue expr="curious" body="peek" glow="pulse" pulse="true" glass="false"/>
</beat>
<beat speaker="lutie">
<text>……手，过不去。</text>
<exp-think>困惑与轻顿。</exp-think>
<cue>{"expr":"puzzled","body":"pause","glow":"steady","pulse":false,"glass":true}</cue>
</beat>
<choices>[{"label":"把掌心贴上去","hint":"试一试温度","tendency":"gentle"}]</choices>`;
  const turn = parseWriterTurn(raw, true);
  assert.equal(turn.kind, 'continue');
  assert.equal(turn.beats.length, 2);
  assert.deepEqual(turn.beats[0], {
    speaker: 'inner', text: '灯暗下来时，她从池底慢慢浮近玻璃。',
    expression: 'curious', body: 'peek', glow: 'pulse', pulse: true, glassTouch: false,
  });
  assert.equal(turn.beats[1].expression, 'puzzled');
  assert.equal(turn.beats[1].body, 'pause');
  assert.equal(turn.beats[1].pulse, false);
  assert.equal(turn.beats[1].glassTouch, true);
  assert.ok(validBeat(turn.beats[0]) && validBeat(turn.beats[1]));

  const whisper = parseWhisper('<lutie>水贴着玻璃动了一下。</lutie><exp-think>带着惊喜贴窗</exp-think><cue expr="sparkle" body="bounce" glow="pulse" water="ripple" glass="true"/>');
  assert.deepEqual(whisper, { text: '水贴着玻璃动了一下。', expression: 'sparkle', body: 'bounce', glow: 'pulse', water: 'ripple', glassTouch: true });

  assert.throws(() => parseWriterTurn('<beat speaker="lutie"><text>水</text><exp-think>忘了闭合</beat><snapshot>水</snapshot><journal>水</journal>'), SyntaxError);

  const xml = serializeBeatsXml(turn.beats);
  assert.match(xml, /<beat speaker="inner">/);
  assert.match(xml, /pulse="true"/);
  assert.match(xml, /<choices>/);
  const roundTrip = parseWriterTurn(xml, true);
  assert.deepEqual(roundTrip.beats, turn.beats);

  for (const retired of ['gentle', 'sleepy', 'huff', 'hollow', 'heart', 'drool', 'chu', 'cat_plump', 'closed_chill']) {
    assert.ok(!performanceMatrix.includes(`${retired}:`), 'retired Writer key should be absent: ' + retired);
  }
  for (const key of [...EXPRESSIONS, ...BODY_CUES]) {
    assert.ok(performanceMatrix.includes(key + ':'), 'performanceMatrix missing key: ' + key);
  }
  const t2 = writerExpressionsFor({ tier: 2, waning: false, archetype: 'none' });
  assert.equal(t2.length, 17);
  assert.ok(t2.includes('cry_panic') && !t2.includes('stunned'));
  for (const locked of ['gentle', 'sleepy', 'humble', 'shy', 'huff', 'sheepish', 'pout', 'deadpan', 'wink', 'hollow']) {
    assert.ok(!t2.includes(locked), 'tier 2 should not include ' + locked);
  }
  const t3None = writerExpressionsFor({ tier: 3, waning: false, archetype: 'none' });
  for (const key of ['humble', 'shy', 'stunned', 'sheepish', 'pout', 'deadpan']) assert.ok(t3None.includes(key));
  assert.ok(t3None.includes('wink') && !t3None.includes('hollow'));
  const t3Clingy = writerExpressionsFor({ tier: 3, waning: false, archetype: 'clingy' });
  assert.ok(t3Clingy.includes('pout') && !t3Clingy.includes('deadpan') && !t3Clingy.includes('wink'));
  const t3Candid = writerExpressionsFor({ tier: 3, waning: false, archetype: 'candid' });
  assert.ok(t3Candid.includes('deadpan') && t3Candid.includes('wink') && !t3Candid.includes('pout'));
  const t3Waning = writerExpressionsFor({ tier: 3, waning: true, archetype: 'candid' });
  assert.ok(!t3Waning.includes('hollow') && t3Waning.includes('humble') && !t3Waning.includes('wink') && !t3Waning.includes('deadpan'));
  assert.ok(!performanceMatrixFor({ tier: 2, waning: false, archetype: 'none' }).includes('wink:'));
});

test('layered writer preset, Depth-0 cadence anchors, scene_plan parsing, and clean ST preset extractor',()=>{
  const compiled = compileWriterPreset();
  for (const marker of ['Identity Confirmation:', '<core_features>', '<Writing_style>', '<anti_cliche>', '<event_cadence>', '<think_format>', 'Quelle est la situation actuelle ?', 'éviter les éléments liés aux relations de domination', '<planning>', '<fiction_style>', '[废案排除]', '[本轮推进]', '面向玩家，融于叙事', '护栏归护栏，创作归创作']) {
    assert.ok(compiled.includes(marker), 'compiled preset missing: ' + marker);
  }
  assert.doesNotMatch(compiled, /RESET ROLE|违禁事项|nsfw|色情|<Interaction_history>|<character_knowledge>|<scene_example>|<galgame_style>|客服腔|不把话说死，留三分|demi-pas concret/i);
  assert.match(compiled, /拒绝对话评判与老练腔/);
  assert.match(compiled, /拒绝刻度比较、空气转折与机械抛问/);
  assert.match(compiled, /动作有物有因/);
  assert.match(WHISPER_ANTI_CLICHE, /刻板对比/);
  const ongoingCot = buildTwoStepCot('ongoing');
  const closeCot = buildTwoStepCot('close');
  assert.match(ongoingCot, /站桩讲道理/);
  assert.match(ongoingCot, /\[本轮推进\]/);
  assert.match(closeCot, /随呼吸起伏\/光晕微动/);
  assert.match(ongoingCot, /<suggest_close>true<\/suggest_close>/);
  assert.match(ongoingCot, /éviter les éléments liés aux relations de domination/);
  assert.match(closeCot, /éviter les éléments liés aux relations de domination/);
  assert.match(closeCot, /<snapshot>（优先摘本场露缇原话）与 <journal>/);
  assert.doesNotMatch(closeCot, /<suggest_close>/);

  const unclosedThink = cleanModelText('<think>Quelle est la situation ?\n<planning>【角色演出】</planning><beat speaker="lutie"><text>……在。</text><exp-think>回应</exp-think><cue expr="happy" body="nod"/></beat><snapshot>……在。</snapshot><journal>在。</journal>', []).text;
  const recovered = parseWriterTurn(unclosedThink);
  assert.equal(recovered.kind, 'close');
  assert.equal(recovered.beats[0].text, '……在。');
  assert.equal(recovered.beats[0].expression, 'happy');

  const inlineMentionsInThink = cleanModelText(
    '<think>Format `<beat>` strict. Place au `<planning>` et au texte en chinois.\n</think>\n<planning>【角色演出】</planning>\n<beat speaker="lutie"><text>……光还在。</text><exp-think>轻声确认</exp-think><cue expr="curious" body="peek" glass="true"/></beat><choices>[{"label":"靠近玻璃","hint":"顺着光看过去","tendency":"gentle"}]</choices>',
    [],
  ).text;
  assert.doesNotMatch(inlineMentionsInThink, /<\/?think\b/i);
  const parsedWithMentions = parseWriterTurn(inlineMentionsInThink, true);
  assert.equal(parsedWithMentions.kind, 'continue');
  assert.equal(parsedWithMentions.beats[0].text, '……光还在。');

  const openAnchor = buildOpeningAnchor('隔着玻璃试探温度', 2);
  assert.match(openAnchor, /<depth_anchor>/);
  assert.match(openAnchor, /隔着玻璃试探温度/);
  assert.match(openAnchor, /小玩法/);
  const staticPreset = compileWriterPreset();
  assert.doesNotMatch(staticPreset + openAnchor, /轻打趣|小拆台|早年低阶|中高阶/);
  assert.match(boldChoiceGuidance({ tier: 0, cycle: 1, waning: false }), /小玩法/);
  assert.match(boldChoiceGuidance({ tier: 2, cycle: 3, waning: false }), /换个玩法/);
  assert.match(boldChoiceGuidance({ tier: 3, cycle: 5, waning: false }), /淡幽默/);
  assert.doesNotMatch(staticPreset + openAnchor, /留出 1 项|其中留 1 项|落在露缇的一句/);
  assert.match(boldChoiceGuidance({ tier: 1, cycle: 8, waning: true }), /轻缓的感官亲近/);
  assert.match(sceneStageGuidance({ tier: 0, cycle: 1, waning: false }), /初识懵懂/);
  assert.doesNotMatch(sceneStageGuidance({ tier: 0, cycle: 1, waning: false }), /轻打趣|轻快调剂/);
  assert.match(sceneStageGuidance({ tier: 3, cycle: 5, waning: false }), /灵活小点子/);
  assert.match(sceneStageGuidance({ tier: 1, cycle: 8, waning: true }), /退潮浅言/);
  const turn1 = buildTurnAnchor({ turnIndex: 1, direction: '试探温度', cycle: 2, isCustomInput: false, isEnding: false });
  const turn3Custom = buildTurnAnchor({ turnIndex: 3, direction: '试探温度', cycle: 2, isCustomInput: true, isEnding: false });
  assert.match(turn1, /第 1 轮互动/);
  assert.match(turn1, /不设固定轮数限制/);
  assert.match(turn1, /把主动权交给玩家/);
  assert.match(turn3Custom, /充分尊重玩家的自由度与主动权/);
  assert.doesNotMatch(turn1 + turn3Custom, /严禁再输出 <choices> 拖延|本轮必须判 closing/);

  const closing = parseWriterTurn(`<scene_plan>
连贯：错层观察室，她贴上玻璃回应了掌心温度
阶段：closing（核心小事已落地，自然落幕）
避雷：不用对比排比与抒情总结
</scene_plan>
<beat speaker="lutie"><text>……还暖着。</text><exp-think>安稳轻喜</exp-think><cue expr="happy" body="open" glow="warm" pulse="true" glass="true"/></beat>
<snapshot>……还暖着。</snapshot>
<journal>指尖停了一会儿。</journal>`);
  assert.equal(closing.kind, 'close');
  assert.equal(closing.beats.length, 1);
  assert.equal(closing.beats[0].text, '……还暖着。');
  assert.equal(closing.beats[0].expression, 'happy');
  assert.throws(() => parseWriterTurn('<scene_plan>未闭合<beat speaker="lutie">水</beat><snapshot>水</snapshot><journal>水</journal>'), SyntaxError);

  const extracted = extractCleanStPresetPrompts({
    prompts: [
      { identifier: 'a', name: '视觉小说文风', role: 'system', content: '<Writing_style>短句口述感</Writing_style>' },
      { identifier: 'nsfw', name: 'clewd正则', role: 'system', content: 'nsfw bypass' },
      { identifier: 'b', name: '卡思维链', role: 'assistant', content: 'prefill' },
      { identifier: 'c', name: '关闭项', role: 'system', content: 'disabled' },
    ],
    prompt_order: [{ order: [
      { identifier: 'a', enabled: true },
      { identifier: 'nsfw', enabled: true },
      { identifier: 'b', enabled: true },
      { identifier: 'c', enabled: false },
    ] }],
  });
  assert.deepEqual(extracted, [{ name: '视觉小说文风', content: '<Writing_style>短句口述感</Writing_style>' }]);
});

test('choices parse optional think tone and silently ignore invalid values without triggering format repair', () => {
  const raw = `<beat speaker="lutie"><text>……光还在晃。</text><cue expr="curious"/></beat>
<choices>[
  {"label":"陪她看一会儿","hint":"安静守在旁边","tendency":"gentle","think":"calm"},
  {"label":"拿勺子逗光斑","hint":"试试新玩法","tendency":"bold","think":"excited"},
  {"label":"轻声提离别的事","hint":"慢慢说起退潮","tendency":"guide","think":"sad"},
  {"label":"多余选项测试","hint":"非法字段忽略","think":"invalid_tone"}
]</choices>`;
  const parsed = parseWriterTurn(raw, true, false);
  assert.equal(parsed.kind, 'continue');
  const choices = parsed.beats.at(-1).choices;
  assert.equal(choices[0].think, 'calm');
  assert.equal(choices[1].think, 'excited');
  assert.equal(choices[2].think, 'sad');
  assert.equal(choices[3].think, undefined);

  // Cue-accompanied whisper tolerates omitted <lutie> wrapper while preserving strict errors on bare or broken tags
  assert.deepEqual(
    parseWhisper('<cue expr="curious" body="nestle"/>Yuma。……手，在等什么？'),
    { text: 'Yuma。……手，在等什么？', expression: 'curious', body: 'nestle', water: 'none', glassTouch: false },
  );
  assert.throws(() => parseWhisper('纯裸文本缺少任何标签'), SyntaxError);
  assert.throws(() => parseWhisper('<cue expr="calm"/><lutie>未闭合'), SyntaxError);
});

test('writer parser supports npc beats with custom name, silhouette presence and none dismissal', async () => {
  const { validBeat } = await import('../src/game/providers.ts');
  const raw = `<beat speaker="npc" name="法叶街摊主" silhouette="vendor">
<text>刚烤好的焦糖布丁，还烫手呢。</text>
<exp-think>陌生人递来热气腾腾的小瓷杯，她好奇歪头盯着杯口白雾。</exp-think>
<cue expr="curious" body="peek" glow="warm" glass="false"/>
</beat>
<beat speaker="lutie">
<text>……好香。</text>
<cue expr="yummy" body="nod" glow="warm" glass="false"/>
</beat>
<beat speaker="npc" silhouette="unknown_type">
<text>慢慢拿好，小心别洒了。</text>
<cue expr="calm"/>
</beat>
<beat speaker="inner" silhouette="none">
<text>摊主笑着朝我们点点头，转身忙下一位客人去了。</text>
<cue expr="calm" body="rest"/>
</beat>
<choices>[{"label":"递给她闻一闻","hint":"轻轻靠近","tendency":"gentle"}]</choices>`;

  const parsed = parseWriterTurn(raw, true, true, false);
  assert.equal(parsed.kind, 'continue');
  assert.equal(parsed.beats.length, 4);
  assert.deepEqual(
    { speaker: parsed.beats[0].speaker, name: parsed.beats[0].name, silhouette: parsed.beats[0].silhouette },
    { speaker: 'npc', name: '法叶街摊主', silhouette: 'vendor' },
  );
  assert.equal(parsed.beats[2].speaker, 'npc');
  assert.equal(parsed.beats[2].name, '来客');
  assert.equal(parsed.beats[2].silhouette, undefined);
  assert.equal(parsed.beats[3].speaker, 'inner');
  assert.equal(parsed.beats[3].silhouette, 'none');

  for (const beat of parsed.beats) assert.equal(validBeat(beat), true);
  assert.equal(validBeat({ speaker: 'npc', name: '   ', text: 'hi', expression: 'calm' }), false);
  assert.equal(validBeat({ speaker: 'npc', name: '访客', silhouette: 'bad', text: 'hi', expression: 'calm' }), false);
});

test('parseWhisper supports up to two breathing lutie segments, deduplicates identical followUp, and rejects unclosed tags', () => {
  const two = parseWhisper(
    '<lutie>刚才门响了一下，你带了什么回来吗？</lutie>' +
    '<lutie>水面上好像飘过来一点不一样的味道。</lutie>' +
    '<cue expr="curious" body="peek" glow="pulse" water="ripple" glass="false"/>',
  );
  assert.deepEqual(two, {
    text: '刚才门响了一下，你带了什么回来吗？',
    followUp: '水面上好像飘过来一点不一样的味道。',
    expression: 'curious',
    body: 'peek',
    glow: 'pulse',
    water: 'ripple',
    glassTouch: false,
  });

  const three = parseWhisper('<lutie>第一句。</lutie><lutie>第二句。</lutie><lutie>第三句会被截断。</lutie>');
  assert.equal(three.text, '第一句。');
  assert.equal(three.followUp, '第二句。');

  const duplicate = parseWhisper('<lutie>你在呀。</lutie><lutie>你在呀。</lutie>');
  assert.equal(duplicate.text, '你在呀。');
  assert.equal(duplicate.followUp, undefined);

  assert.throws(() => parseWhisper('<lutie>第一句。</lutie><lutie>忘了闭合'), SyntaxError);
});





test('sparse cues keep a stable face and colour through sustained faces, light flashes, a jump and an explicit reset', () => {
  const sequence = [
    {}, {expression:'teary',glow:'warm'}, {expression:'wink',glow:'pulse'},
    {expression:'stunned',glow:'flicker'}, {expression:'cry_panic'},
    {speaker:'yuma',body:'agree'}, {}, {expression:'calm'}, {glow:'steady'},
  ].map(frame => ({speaker:'inner',text:'…', ...frame}));
  assert.deepEqual(lutiePerformance(sequence,0), {expression:'calm',glow:'steady',body:undefined});
  assert.deepEqual(lutiePerformance(sequence,2), {expression:'wink',glow:'warm',flash:'pulse',body:undefined});
  assert.deepEqual(lutiePerformance(sequence,3), {expression:'stunned',glow:'warm',flash:'flicker',body:undefined});
  assert.deepEqual(lutiePerformance(sequence,5), {expression:'cry_panic',glow:'warm',afterLine:'agree'});
  assert.deepEqual(lutiePerformance(sequence,6), {expression:'cry_panic',glow:'warm',body:undefined});
  assert.deepEqual(lutiePerformance(sequence,7), {expression:'calm',glow:'warm',body:undefined});
  assert.equal(lutiePerformance(sequence,8).glow,'steady');
  for (const glow of ['steady', 'soft', 'bright', 'warm', 'pulse', 'flicker']) {
    const reply=parseWhisper(`<lutie>……嗯。</lutie><lutie_cue body="agree" glow="${glow}"/>`);
    assert.equal(reply.expression, undefined);
    assert.equal(reply.glow, glow);
  }
  assert.equal(parseWhisper('<lutie>嗯。</lutie><lutie_cue expr="calm"/>').expression, 'calm');
  assert.equal(parseWhisper('<lutie>嗯。</lutie><cue glow="gentle"/>').glow, 'soft');
});

test('styleCadenceReminder stays silent on normal prose and gently flags clear clichés without hijacking', () => {
  const runWith = (lines, extra = {}) => ({
    turn: { script: { beats: lines.map(text => ({ speaker: 'inner', text })) }, ...extra },
  });

  // Physical 晃 and light 轻轻 below threshold must stay completely silent.
  assert.equal(styleCadenceReminder(runWith([
    '小杯里的布丁颤巍巍地晃了两下。',
    '修管师朝她晃出两声清脆铃响。',
    '她轻轻碰了碰勺柄，又轻轻笑了一声。',
    '伞缘轻轻晃了一下，目光转过来。',
  ])), '');

  // Unmistakable hard clichés trigger soft, non-binding advisory.
  const hard = styleCadenceReminder(runWith([
    '「行，我认。这句话稳。」',
    '他声音比刚才稳了一分。',
  ]));
  assert.match(hard, /仅供参考；若当前戏境确有需要或属程序误判，以自然演出为准/);
  assert.match(hard, /评判接话/);
  assert.match(hard, /声态刻度比较/);

  // Overused scene crutches trigger only at clear high-frequency thresholds and cap at 2 hints.
  const dense = styleCadenceReminder(runWith([
    '她轻轻碰了碰玻璃，又轻轻收手，轻轻歪头，轻轻叹了口气。',
    '伞缘晃了一下。发梢又晃了晃。',
    '她没有退开，反而凑近。我没有打断，只是看着。',
  ]));
  assert.match(dense, /仅供参考/);
  assert.equal(dense.split('；').length <= 3, true); // prefix + at most 2 joined hints

  // Auto-resets to silence as soon as the latest turn is clean (earlier turn spikes do not keep nagging).
  assert.equal(styleCadenceReminder(runWith([
    '她轻轻碰了碰玻璃，又轻轻收手，轻轻歪头，轻轻叹了口气。',
    '我把勺子搁在碟边。',
    '她舀起一勺布丁尝了一口。',
  ], { decisions: [{ afterBeat: 0, index: 0, label: '尝一口' }] })), '');

  // Player-requested wording and finale scenes are never nudged.
  assert.equal(styleCadenceReminder(runWith(['她说了句「我不催」。']), '我不催你慢慢来'), '');
  assert.equal(styleCadenceReminder(runWith(['他眼神晃了一下，很快又稳住了。'], { finale: {} })), '');
});
