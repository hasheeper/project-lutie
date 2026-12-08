<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { rebindSlots, roles, validProvider, type Config, type Provider, type Role } from '../../browser/preferences';
import { cleanModelText } from '../../llm/parser';
import { probe } from './probe';
import type { SystemHost } from './host';
const props = defineProps<{host:SystemHost; active:boolean}>();
const debug=props.host.llmDebug;
const diagnostic=shallowRef(debug?.read());
const unsubscribe=debug?.subscribe(()=>{diagnostic.value=debug.read();});
onBeforeUnmount(()=>unsubscribe?.());
const db=props.host.records, config=ref(db.config), editing=ref<Provider|null>(null), visible=ref(false);
const note=ref(''), sample=ref(''), statuses=ref<Record<string,string>>({});
const labels: Record<Role,string[]>={fast:['快速模型','低语 · 拉线 · 温习'],gm:['单季 GM','大纲 · 结算 · 涌现'],writer:['文笔模型','剧场正文 · 终局']};
const base={openai:'https://api.openai.com/v1',gemini:'https://generativelanguage.googleapis.com'};
let request: AbortController|null=null;
function cancelProbe(){request?.abort();request=null;}
watch(()=>props.active,active=>{ if(!active){ cancelProbe(); visible.value=false; } });
function persist(candidate:Config) {
  if (db.setConfig(candidate)) {config.value=db.config;note.value='';props.host.refreshTitle();return true;}
  note.value='配置未保存，请检查槽位超时、供应商配置与存储空间。';return false;
}
function save() { return persist(config.value); }
function mode(value:'online'|'offline'){
  if(value==='online' && !config.value.providers.length){ note.value='请先添加并保存一个供应商。';return; }
  cancelProbe();config.value.mode=value;save();
}
function edit(p?:Provider){
  cancelProbe(); visible.value=false;note.value='';
  editing.value=p?{...p}:{id:crypto.randomUUID(),name:'',protocol:'openai',baseUrl:base.openai,apiKey:'',model:''};
}
function protocol(value:Provider['protocol']){
  const p=editing.value!;
  if(!p.baseUrl || Object.values(base).includes(p.baseUrl)) p.baseUrl=base[value];
  p.protocol=value;
}
function storeProvider(){
  const p=editing.value!;
  if(!validProvider(p)){note.value='请填写供应商名称、HTTP(S) 地址、密钥和默认模型。';return false;}
  const c=config.value, providers=[...c.providers], slots={...c.slots};
  const idx=providers.findIndex(other=>other.id===p.id);
  if(idx<0) providers.push({...p});else providers[idx]={...p};
  for(const r of roles) if(!slots[r].providerId) slots[r]={...slots[r],providerId:p.id};
  if(!persist({...c,providers,slots}))return false;
  cancelProbe();editing.value=null;visible.value=false;delete statuses.value[p.id];return true;
}
async function remove(p:Provider){
  if(!await props.host.confirm({title:'删除供应商？',note:p.name+' 的本机配置和密钥将一并删除。',accept:'删除',warning:true}))return;
  cancelProbe();
  const providers=config.value.providers.filter(v=>v.id!==p.id);
  const slots=rebindSlots(config.value.slots,{providerId:providers[0]?.id ?? '',model:''},p.id);
  if(!persist({...config.value,providers,slots,mode:providers.length ? config.value.mode : 'offline'}))return;
  if(editing.value?.id===p.id)editing.value=null;
}
async function test(p:Provider){
  if(config.value.mode==='offline'){note.value='请先保存供应商并切换至在线 AI，再测试连通性。';return;}
  cancelProbe();const ticket=new AbortController();request=ticket;
  const timeout=window.setTimeout(()=>ticket.abort('timeout'),12000);
  statuses.value[p.id]='测试中';note.value='';
  try{const ms=await probe({...p},ticket.signal);if(request===ticket)statuses.value[p.id]='正常 '+ms+'ms';}
  catch(e){if(request===ticket)statuses.value[p.id]=ticket.signal.reason==='timeout'?'请求超时（12s）':e instanceof TypeError?
    '请求被浏览器跨域（CORS）或网络策略拦截，请确认中转站已开启 CORS':e instanceof Error?e.message:String(e);}
  finally{clearTimeout(timeout);if(request===ticket)request=null;else if(statuses.value[p.id]==='测试中')delete statuses.value[p.id];}
}
function sync(){
  persist({...config.value, slots:rebindSlots(config.value.slots,config.value.slots.fast)});
}
const cleaned=computed(()=>cleanModelText(sample.value,config.value.regexRules));
function validRules(){
  const {warnings}=cleanModelText('',config.value.regexRules);
  if(warnings.length)note.value=warnings.join('；')+'。请修正后保存。';
  return warnings.length===0;
}
function saveRules(){return validRules() && save();}
function retry(){
  if(!diagnostic.value?.canRetry || !validRules())return;
  if(config.value.mode!=='online' && !diagnostic.value.lane){note.value='请切换至在线 AI 再重试，或返回观察窗放弃这句。';return;}
  if(editing.value ? storeProvider() : save())debug?.retryAfterSave();
}
</script>
<template>
  <section v-if="diagnostic" class="sys-diagnostic" :aria-label="diagnostic.lane ? '相处调试' : '低语调试'">
    <h3 class="sect"><b>{{ diagnostic.lane ? '相处调试' : '低语调试' }}</b></h3>
    <p class="sys-message">{{ diagnostic.lane ?? '本次低语' }} · {{ diagnostic.input }}</p>
    <div v-for="(call,i) in [diagnostic.diagnostic.initial,...diagnostic.diagnostic.repairTrace]" :key="i">
      <strong>{{ i ? '格式修复 '+i : '原始请求' }}</strong>
      <p>{{ call.provider }} {{ call.model }} · {{ call.status ? 'HTTP '+call.status : '无状态码' }} · {{ call.elapsedMs }} ms</p>
      <p v-if="call.failure">{{ call.failure }}</p>
      <details><summary>原始吐字与清洗结果</summary>
        <pre>{{ call.raw }}</pre><template v-if="call.reasoning">推理片段<pre>{{ call.reasoning }}</pre></template>
        <template v-if="call.cleaned!==undefined">清洗结果<pre>{{ call.cleaned }}</pre></template>
        <p v-for="warning in call.warnings" :key="warning">{{ warning }}</p>
      </details>
    </div>
    <details v-if="diagnostic.diagnostic.toolTrace?.length"><summary>查图轨迹</summary><pre>{{ JSON.stringify(diagnostic.diagnostic.toolTrace,null,2) }}</pre></details>
    <details v-if="diagnostic.diagnostic.auditLog?.length"><summary>结算审计</summary><p v-for="(line,i) in diagnostic.diagnostic.auditLog" :key="i">{{ line }}</p></details>
    <button v-if="diagnostic.canRetry" class="sys-btn primary" @click="retry">保存并原位重试</button>
  </section>
  <h3 class="sect"><b>驱动模式</b><i>ENGINE MODE</i></h3>
  <div class="sys-line"><strong>运行模式</strong><div class="sys-actions sys-mode-tabs">
    <button v-for="m in (['offline','online'] as const)" :key="m" :aria-pressed="config.mode===m" @click="mode(m)">{{ m==='offline'?'纯离线本地':'在线 AI' }}</button></div></div>
  <p class="sys-stage-note">在线模式可回应观察窗低语、演绎房间相处并整理季度星图。模型配置保存在当前浏览器。</p>
  <p v-if="note" role="status" class="sys-message">{{ note }}</p>
  <h3 class="sect"><b>职责模型分配</b><i>MODEL SLOTS</i></h3>
  <div v-for="role in roles" :key="role" class="sys-line sys-binding">
    <div><strong>{{ labels[role][0] }}</strong><small>{{ labels[role][1] }}</small></div>
    <select v-model="config.slots[role].providerId" :aria-label="labels[role][0]+'供应商'" @change="save"><option value="">未绑定供应商</option>
      <option v-for="p in config.providers" :key="p.id" :value="p.id">{{ p.name }} · {{ p.model }}</option></select>
    <input v-model.trim="config.slots[role].model" :aria-label="labels[role][0]+'模型覆盖'" placeholder="模型覆盖（可选）" @change="save">
    <label class="sys-timeout">超时（秒）<input v-model.number="config.slots[role].timeoutSec" type="number" min="5" step="1" :aria-label="labels[role][0]+'超时秒数'" @change="save"></label></div>
  <div class="sys-actions end"><button :disabled="!config.slots.fast.providerId" @click="sync">全部同步为同一模型</button></div>
  <h3 class="sect"><b>供应商池</b><i>PROVIDERS</i></h3>
  <div v-for="p in config.providers" :key="p.id" class="sys-line"><div><strong>{{ p.name }} · {{ p.protocol==='openai'?'OpenAI':'Gemini' }} · {{ p.model }}</strong>
    <small class="probe-state">● {{ statuses[p.id] || '未测试' }}</small></div><div class="sys-actions">
    <button @click="test(p)">测试</button><button @click="edit(p)">编辑</button><button class="danger" @click="remove(p)">删除</button></div></div>
  <div class="sys-actions sys-actions--add"><button class="sys-btn" @click="edit()">＋ 添加供应商</button></div>
  <form v-if="editing" class="sys-form" @submit.prevent="storeProvider">
    <label>供应商名称<input v-model.trim="editing.name" required></label>
    <label>通信协议<select :value="editing.protocol" @change="protocol(($event.target as HTMLSelectElement).value as Provider['protocol'])">
      <option value="openai">OpenAI 兼容</option><option value="gemini">Gemini 原生</option></select></label>
    <label>Base URL<input type="url" v-model.trim="editing.baseUrl" :placeholder="base[editing.protocol]" required></label>
    <label>API Key<span class="sys-secret"><input v-model.trim="editing.apiKey" :type="visible?'text':'password'" autocomplete="off" required>
      <button type="button" @click="visible=!visible">{{ visible?'隐藏':'显示' }}</button></span></label>
    <p class="sys-stage-note">密钥仅保存在本机浏览器，不经第三方中转。</p>
    <label>默认模型名<input v-model.trim="editing.model" required></label>
    <div class="sys-actions sys-form__actions"><button type="button" @click="test(editing)">测试连通性</button><button class="primary">保存</button>
      <button type="button" @click="cancelProbe();editing=null">取消</button></div>
    <p v-if="statuses[editing.id]" role="status">{{ statuses[editing.id] }}</p><p v-if="note">{{ note }}</p>
  </form>
  <h3 class="sect"><b>文风与清洗</b><i>STYLE &amp; CLEANUP</i></h3>
  <label class="sys-field">文风补充<textarea rows="2" v-model="config.stylePrompt" placeholder="留空时使用内置露缇语感预设" @change="save"></textarea></label>
  <p class="sys-help">后处理清洗 · 已内置 &lt;think&gt; 思考块剥离</p>
  <div v-for="(rule,i) in config.regexRules" :key="i" class="sys-rule">
    <input v-model="rule.name" aria-label="规则名" placeholder="规则名" @change="saveRules"><input v-model="rule.pattern" aria-label="Pattern" placeholder="Pattern" @change="saveRules">
    <input v-model="rule.replacement" aria-label="替换值" placeholder="替换值" @change="saveRules">
    <label class="sys-check"><input type="checkbox" v-model="rule.enabled" @change="saveRules"><span>启用</span></label>
    <button class="danger" @click="config.regexRules.splice(i,1);saveRules()">删除</button></div>
  <div class="sys-actions sys-actions--add"><button class="sys-btn" @click="config.regexRules.push({name:'',pattern:'',replacement:'',enabled:true});saveRules()">＋ 添加规则</button></div>
  <details class="sys-preview"><summary>试跑预览</summary><input v-model="sample" aria-label="试跑原文" placeholder="输入一行原文"><output>{{ cleaned.text }}</output><p v-for="warning in cleaned.warnings" :key="warning">{{ warning }}</p></details>
</template>
