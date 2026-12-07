import { validProvider, type Provider } from '../../browser/preferences';
export async function probe(p: Provider, signal: AbortSignal) {
  if (!validProvider(p)) throw Error('请补全名称、地址、密钥及模型名');
  const base = p.baseUrl.replace(/\/+$/,'');
  const gemini = p.protocol === 'gemini';
  const url = gemini ? base.replace(/\/v1beta$/,'')+'/v1beta/models/'+encodeURIComponent(p.model.replace(/^models\//,'')) : base+'/chat/completions';
  const start = performance.now();
  const res = await fetch(url, gemini ? {headers:{'x-goog-api-key':p.apiKey},signal,redirect:'error'} : {
    method:'POST',headers:{Authorization:'Bearer '+p.apiKey,'Content-Type':'application/json'},signal, redirect:'error',
    body:JSON.stringify({model:p.model,messages:[{role:'user',content:'Hi'}],max_tokens:1}),
  });
  if (!res.ok) throw Error('HTTP '+res.status+' · '+({401:'密钥无效',403:'没有访问权限',404:'地址或模型不存在',429:'请求限额已满'}[res.status] ?? res.statusText));
  const data=await res.json();
  if (gemini ? !data.name : !Array.isArray(data.choices) || !data.choices.length) throw Error('响应格式与通信协议不符');
  return Math.round(performance.now()-start);
}
