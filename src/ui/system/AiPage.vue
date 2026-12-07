<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { roles, validProvider, type Provider, type Role } from '../../browser/preferences';
import { probe } from './probe';
import type { SystemHost } from './host';
const props = defineProps<{host:SystemHost; active:boolean}>();
const db=props.host.records, config=ref(db.config), editing=ref<Provider|null>(null), visible=ref(false);
const note=ref(''), sample=ref(''), statuses=ref<Record<string,string>>({});
const labels: Record<Role,string[]>={fast:['快速模型','低语 · 拉线 · 温习'],gm:['单季 GM','大纲 · 结算 · 涌现'],writer:['文笔模型','剧场正文 · 终局']};
const base={openai:'https://api.openai.com/v1',gemini:'https://generativelanguage.googleapis.com'};
let request: AbortController|null=null;
function cancelProbe(){request?.abort();request=null;}
watch(()=>props.active,active=>{ if(!active){ cancelProbe(); visible.value=false; } });
function save() {
  if (db.setConfig(config.value)) {note.value='';props.host.refreshTitle();return true;}
  config.value=db.config;note.value='配置未保存，请检查配置与存储空间。';return false;
}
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
  if(!validProvider(p)){note.value='请填写供应商名称、HTTP(S) 地址、密钥和默认模型。';return;}
  const idx=config.value.providers.findIndex(other=>other.id===p.id);
  if(idx<0) config.value.providers.push({...p});else config.value.providers[idx]={...p};
  for(const r of roles) if(!config.value.slots[r].providerId) config.value.slots[r].providerId=p.id;
  if(save()){cancelProbe();editing.value=null;visible.value=false;delete statuses.value[p.id];}
}
async function remove(p:Provider){
  if(!await props.host.confirm({title:'删除供应商？',note:p.name+' 的本机配置和密钥将一并删除。',accept:'删除',warning:true}))return;
  cancelProbe(); config.value.providers=config.value.providers.filter(v=>v.id!==p.id);
  for(const role of roles) if(config.value.slots[role].providerId===p.id)
    config.value.slots[role]={providerId:config.value.providers[0]?.id ?? '',model:''};
  if(!config.value.providers.length) config.value.mode='offline';
  if(editing.value?.id===p.id)editing.value=null;
  save();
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
function sync(){for(const role of roles)config.value.slots[role]={...config.value.slots.fast};save();}
const cleaned=computed(()=>{
  let s=sample.value.replace(/<think\b[^>]*>[\s\S]*?(?:<\/think>|$)/gi,'');
  try{for(const r of config.value.regexRules)if(r.enabled && r.pattern)s=s.replace(new RegExp(r.pattern,'gu'),r.replacement);}
  catch{return '正则表达式无效';}return s;
});
function saveRules(){
  try{for(const r of config.value.regexRules)if(r.enabled)new RegExp(r.pattern,'gu');save();}
  catch{note.value='正则表达式无效，请修正后保存。';}
}
</script>
<template>
  <h3 class="sect"><b>驱动模式</b><i>ENGINE MODE</i></h3>
  <div class="sys-line"><strong>运行模式</strong><div class="sys-actions sys-mode-tabs">
    <button v-for="m in (['offline','online'] as const)" :key="m" :aria-pressed="config.mode===m" @click="mode(m)">{{ m==='offline'?'纯离线本地':'在线 AI' }}</button></div></div>
  <p class="sys-stage-note">当前版本支持本机供应商配置与连通性测试；在线 AI 叙事与星图驱动将在下一阶段启用。</p>
  <p v-if="note" role="status" class="sys-message">{{ note }}</p>
  <h3 class="sect"><b>职责模型分配</b><i>MODEL SLOTS</i></h3>
  <div v-for="role in roles" :key="role" class="sys-line sys-binding">
    <div><strong>{{ labels[role][0] }}</strong><small>{{ labels[role][1] }}</small></div>
    <select v-model="config.slots[role].providerId" :aria-label="labels[role][0]+'供应商'" @change="save"><option value="">未绑定供应商</option>
      <option v-for="p in config.providers" :key="p.id" :value="p.id">{{ p.name }} · {{ p.model }}</option></select>
    <input v-model.trim="config.slots[role].model" :aria-label="labels[role][0]+'模型覆盖'" placeholder="模型覆盖（可选）" @change="save"></div>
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
  <details class="sys-preview"><summary>试跑预览</summary><input v-model="sample" aria-label="试跑原文" placeholder="输入一行原文"><output>{{ cleaned }}</output></details>
</template>
