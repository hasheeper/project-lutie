import test from 'node:test';
import assert from 'node:assert/strict';
import { LocalWhisperProvider } from '../src/game/whisper.ts';
const provider = new LocalWhisperProvider();
const base = Object.freeze({cycle:3, hydBand:'steady', pressBand:'calm', litNodes:Object.freeze(['glass']), extinguishedNodes:Object.freeze([]), recent:Object.freeze([])});
const reply = (input, changes={}) => provider.reply(input,Object.freeze({...base,...changes}));

test('recognition grows from sound to imitation to remembered words', async () => {
  assert.match((await reply('玻璃',{cycle:1})).text,/咕噜/);
  assert.match((await reply('玻璃',{cycle:2})).text,/玻、璃/);
  for (const cycle of [3,6]) assert.match((await reply('玻璃',{cycle})).text,/你在那边/);
  const first=await provider.reply('玻璃',base);
  assert.notEqual((await reply('边缘',{recent:Object.freeze([first.text])})).text, first.text);
  assert.deepEqual(base.litNodes,['glass']); assert.equal(base.recent.length,0);
});
for (const cycle of [7,8]) test('waning year '+cycle+' distinguishes known, unknown and erased even through synonyms', async () => {
  assert.equal((await reply('玻璃',{cycle})).text,'……玻璃。凉。');
  assert.match((await reply('甜',{cycle})).text,/什么/);
  for (const input of ['玻璃','边缘','边']) {
    const r=await reply(input,{cycle,litNodes:[],extinguishedNodes:Object.freeze(['glass'])});
    assert.match(r.text,/叫什么/); assert.doesNotMatch(r.text,/玻璃|边/);
  }
  for (const input of ['晚安','你好','喜欢','外面','随便聊聊']) assert.equal((await reply(input,{cycle})).text,'……你……还在？');
});
test('physiology takes priority, including a waning year without a word for water', async () => {
  for (const cycle of [1,2,4,7,8]) {
    const critical=await reply('水',{cycle,hydBand:'critical',extinguishedNodes:['water']});
    assert.equal(critical.expression,'drowsy');assert.doesNotMatch(critical.text,/水/);
    const overload=await reply('晚安',{cycle,pressBand:'overload',hydBand:'critical'});
    assert.equal(overload.expression,'overload');assert.equal(overload.body,'flinch');
  }
});

test('a recognisable root cannot stand in for a forgotten compound concept', async () => {
  const context = {cycle:7,litNodes:['water','glass'],extinguishedNodes:['kettle','boundary']};
  for (const word of ['水壶','边界']) assert.match((await reply(word,context)).text,/叫什么/);
  assert.equal((await reply('水',context)).text,'……水。托着。');
  assert.match((await reply('外边',{cycle:4})).text,/外面/);
});

test('offline whisper recognises and forgets dynamic V3 stars by name', async () => {
  const live = {cycle:4, litNodes:['water','star-9'], extinguishedNodes:[], liveStars:[{id:'star-9',name:'余温'}]};
  assert.match((await reply('玻璃上还有余温吗', live)).text, /余温|记得|听过/);
  const echo = await reply('余温', {...live, cycle:2});
  assert.match(echo.text, /余温/);
  const gone = {cycle:7, litNodes:['water'], extinguishedNodes:['star-9'], extinguishedStars:[{id:'star-9',name:'余温'}]};
  assert.match((await reply('还记得余温吗', gone)).text, /叫什么|忘了/);
});
