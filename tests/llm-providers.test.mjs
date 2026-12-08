import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyConfig } from '../src/browser/preferences.ts';
import { requestModel } from '../src/llm/providers.ts';

const config = emptyConfig();
const provider = { id:'p', name:'观测', protocol:'openai', model:'default', baseUrl:'https://example.test/v1/', apiKey:'test' };
config.mode='online'; config.providers=[provider]; config.slots.fast.providerId='p';
const input={ system:'感知', user:'水声' };

test('OpenAI and Gemini send native non-streaming requests and separate thought parts', async t=>{
  const requests=[];
  t.mock.method(globalThis,'fetch', async (url, init)=>{
    requests.push({url, ...init, body:JSON.parse(init.body)});
    return Response.json(requests.length===1 ? {choices:[{message:{reasoning_content:'思路',content:'正文'}}]} :
      {candidates:[{content:{parts:[{thought:true,text:'想法'},{text:'回'},{text:'声'}]}}]});
  });
  const open=await requestModel(config,'fast',input);
  assert.equal(open.raw,'正文'); assert.equal(open.reasoning,'思路');
  assert.equal(requests[0].url,'https://example.test/v1/chat/completions');
  assert.deepEqual(requests[0].body,{model:'default',stream:false,messages:[{role:'system',content:'感知'},{role:'user',content:'水声'}]});
  assert.equal(requests[0].headers.get('Authorization'),'Bearer test');
  const gem=structuredClone(config);
  Object.assign(gem.providers[0],{protocol:'gemini',baseUrl:'https://example.test/v1beta/'});
  gem.slots.fast.model='models/echo';
  const reply=await requestModel(gem,'fast',input);
  assert.equal(reply.raw,'回声'); assert.equal(reply.reasoning,'想法');
  assert.equal(requests[1].url,'https://example.test/v1beta/models/echo:generateContent');
  assert.equal(requests[1].headers.get('x-goog-api-key'),'test');
  assert.deepEqual(requests[1].body,{systemInstruction:{parts:[{text:'感知'}]},contents:[{role:'user',parts:[{text:'水声'}]}]});
});

test('offline and unbound roles bypass fetch; HTTP, malformed envelope, empty and network retain diagnostics',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async()=>new Response('服务繁忙',{status:429}));
  await assert.rejects(requestModel(emptyConfig(),'fast',input),{kind:'config'});
  await assert.rejects(requestModel(config,'writer',input),{kind:'config'});
  assert.equal(mock.mock.callCount(),0);
  await assert.rejects(requestModel(config,'fast',input), e=>e.kind==='http' && e.diagnostic.initial.status===429 && e.diagnostic.initial.raw==='服务繁忙');
  mock.mock.mockImplementation(async()=>new Response('<html>'));
  await assert.rejects(requestModel(config,'fast',input),{kind:'parse'});
  mock.mock.mockImplementation(async()=>Response.json({choices:[]}));
  await assert.rejects(requestModel(config,'fast',input),{kind:'empty'});
  mock.mock.mockImplementation(async()=>{throw new TypeError('fetch failed');});
  await assert.rejects(requestModel(config,'fast',input),{kind:'network',message:/CORS/});
});

test('external cancellation and the role timeout have distinct outcomes',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  t.mock.method(globalThis,'fetch',(_,init)=>new Promise((_,reject)=>init.signal.addEventListener('abort',()=>reject(init.signal.reason))));
  const controller=new AbortController();
  const cancelled=requestModel(config,'fast',input,controller.signal);
  controller.abort();
  await assert.rejects(cancelled,{name:'AbortError'});
  const pending=requestModel(config,'fast',input);
  t.mock.timers.tick(180000);
  await assert.rejects(pending,{kind:'timeout'});
});

