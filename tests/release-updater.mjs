import assert from 'node:assert/strict'
import { randomUUID, createHash, generateKeyPairSync, sign, verify } from 'node:crypto'
import { createServer } from 'node:http'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { createReadStream, createWriteStream } from 'node:fs'
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { pipeline } from 'node:stream/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { openPromise } from 'yauzl'
import { chromium } from 'playwright'
import { zipTree, json } from '../scripts/release-files.ts'

const dir=resolve('dist-koma/release')
const version=(await json('package.json')).version
const archiveName='Lutie-Local-v'+version
const name='Lutie · 光与水的孩子'
const windows=process.platform==='win32'
assert(windows || process.platform==='darwin','请在 Windows x64 或 macOS arm64 验收首版完整包')
const platform=windows ? 'win-x64' : 'mac-arm64'
const entry=windows ? 'Lutie.exe' : 'Lutie.command'
const temp=await mkdtemp(join(tmpdir(),'露缇 更新验收 '))
const portable=join(temp,name)
const root=join(portable,'Koma Stage')
const app=join(root,'app/lutie.koma-app')
const next=version.replace(/\d+$/,value=>String(Number(value)+1))
const pair=generateKeyPairSync('ed25519')
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const signed=await json(join(dir,'version.json'))
const data=JSON.parse(signed.payload)
const original=structuredClone(data.apps.lutie)
let file, envelope, interrupted=false, downloads=0
const feed=createServer((req,res)=>{
  if (req.url==='/version.json') return res.end(envelope)
  if (req.url==='/patch.zip') {
    downloads++
    if (interrupted) return res.end('incomplete')
    return createReadStream(file).pipe(res)
  }
  res.writeHead(404).end()
})
async function bind(server) {
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  return server.address().port
}
async function free() {
  const server=createServer()
  const port=await bind(server)
  await new Promise(done=>server.close(done))
  return port
}
const remote='http://127.0.0.1:'+await bind(feed)
const port=await free()
const surfacePort=await free()
const base='http://127.0.0.1:'+port
const surface='http://127.0.0.1:'+surfacePort+'/prototype/index.html'
async function publish(path,release) {
  file=path
  const bytes=await readFile(path)
  data.apps.lutie={...original,release,sha256:digest(bytes),sizeBytes:bytes.length,patchUrl:remote+'/patch.zip',
    notes:['更新演练','保留已有观测进度','完整日志第三条']}
  const payload=JSON.stringify(data)
  envelope=JSON.stringify({format:1,payload,signature:sign(null,Buffer.from(payload),pair.privateKey).toString('base64')})
}
async function unpack() {
  const zip=await openPromise(join(dir,archiveName+'-'+platform+'.zip'),{strictFileNames:true})
  const finderIcons=new Set(windows ? [] : [
    '__MACOSX/'+name+'/._Lutie.command',
    '__MACOSX/'+name+'/._Koma Stage',
    '__MACOSX/'+name+'/Koma Stage/._Icon\r',
  ])
  for await (const entry of zip.eachEntry()) {
    if (finderIcons.delete(entry.fileName)) continue
    assert(entry.fileName.startsWith(name+'/'))
    const output=join(temp,entry.fileName)
    if (entry.fileName.endsWith('/')) await mkdir(output,{recursive:true})
    else {
      await mkdir(dirname(output),{recursive:true})
      await pipeline(await zip.openReadStreamPromise(entry),createWriteStream(output,{mode:(entry.externalFileAttributes>>>16)&0o777,flags:'wx'}))
    }
  }
  assert.equal(finderIcons.size,0)
  assert.deepEqual((await readdir(portable)).sort(),['Koma Stage',entry])
  assert.deepEqual(await readdir(join(root,'data')),[])
  const config=await json(join(root,'stage/release.json'))
  assert.equal(config.source,'https://updates.300501.top/version.json')
  assert(verify(null,Buffer.from(signed.payload),config.publicKey,Buffer.from(signed.signature,'base64')))
  await writeFile(join(temp,'test.pub'),pair.publicKey.export({type:'spki',format:'pem'}))
}

async function fixture(fail) {
  const copy=join(temp,fail ? 'broken':'simulated')
  await cp(app,copy,{recursive:true})
  const info=await json(join(copy,'manifest.json'))
  info.release=next
  const code=fail ? "throw Error('启动失败演练')" :
    "export * from './index.mjs'; import {extension} from './index.mjs'; const project=extension.projectView; extension.projectView=s=>({...project(s),rehearsal:'"+next+"'})"
  await writeFile(join(copy,'server/fixture.mjs'),code)
  info.entries.server={path:'server/fixture.mjs',sha256:digest(code)}
  await writeFile(join(copy,'manifest.json'),JSON.stringify(info))
  const html=join(copy,info.entries.surface)
  await writeFile(html,(await readFile(html,'utf8')).replace('<body>','<body><strong id="version-test">演练 '+next+'</strong>'))
  await zipTree(copy,'app/lutie.koma-app',copy+'.zip')
  return copy+'.zip'
}

const sid=randomUUID()
const testKey='test-only-'+randomUUID()
const settingsFile=join(root,'data/settings/models.json')
async function api(path, body, method=body?'POST':'GET') {
  const res=await fetch(base+'/api/'+path,{method,headers:{'Content-Type':'application/json',Origin:base,'x-stage-session':sid},
    body:JSON.stringify(body),signal:AbortSignal.timeout(5000)})
  const value=await res.json()
  assert(!JSON.stringify(value).includes(testKey),'响应包含完整测试 Key · '+path)
  if (path==='settings/models') assert.equal(res.headers.get('cache-control'),'no-store')
  assert.equal(res.status,200,method+' '+path+' · HTTP '+res.status)
  return value
}
const status=()=>api('updates/status')
const mount=()=>api('mount',{mountId:randomUUID(),resume:true})
const action=async(s,action,payload={})=>(await api('command',{...s,action,payload,clientRequestId:randomUUID(),expectedCheckpointId:s.checkpointId})).snapshot
async function save(s,version=null) {
  return (await api('sessions/'+sid+'/slots',{operation:'save',slot:'slot-1',version,expectedCheckpointId:s.checkpointId})).slots[0]
}
let launcher, browser
function run() {
  const args=['--no-browser','--port',String(port),'--surface-port',String(surfacePort),
    '--update-public-key',join(temp,'test.pub'),'--update-url',remote+'/version.json']
  return spawn(join(portable,entry),args,{cwd:temp,stdio:'inherit'})
}
async function stop() {
  if (launcher && launcher.exitCode===null && !launcher.signalCode) {
    const exit=once(launcher,'exit')
    // A Windows console closes its whole process tree. Terminate only this test's launcher tree.
    if (windows) execFileSync('taskkill.exe',['/PID',String(launcher.pid),'/T','/F'],{stdio:'ignore'})
    else launcher.kill('SIGTERM')
    await exit
  }
}
async function waitFor(test) {
  for (let i=0;i<300;i++) {
    const current=await status().catch(()=>null)
    if (current && test(current)) return current
    if (launcher.exitCode!==null) throw Error('启动器提前退出')
    await delay(100)
  }
  const {ready,release,checking,downloading,pending,broken}=await status()
  throw Error('等待更新状态超时 '+JSON.stringify({ready,release,checking,downloading,pending,broken}))
}
async function launch() {
  launcher=run()
  return waitFor(s=>s.ready)
}
try {
  await unpack()
  const patch=process.argv[2] ?? await fixture(false)
  await publish(patch,next)
  const initial=await launch()
  assert.equal(initial.release,version)
  assert.equal(initial.broken,false)
  assert.equal((await once(run(),'exit'))[0],0)
  assert.equal((await status()).bootId,initial.bootId)
  const model=await api('settings/models')
  const bind={providerId:'fixture',modelId:'test'}
  await api('settings/models',{expectedRevision:model.revision,mode:'mock',
    providers:[{id:'fixture',name:'Mock',apiKey:testKey,protocol:'openai-compatible',baseUrl:base,models:['test']}],
    slots:{gm:bind,writer:bind,fast:null}},'PUT')
  const settings=await api('settings/models')
  assert(settings.providers[0].hasApiKey)
  assert.equal(settings.providers[0].keySuffix,testKey.slice(-4))
  assert(!(await readFile(settingsFile,'utf8')).includes(testKey))
  await api('bootstrap')
  await api('sessions',{clientRequestId:sid,name:'旧会话'})
  let view=await action(await mount(),'prologueSeen')
  view=await action(view,'fork')
  view=await action(view,'whisper',{input:'第一条低语'})
  const first=await save(view)
  assert.equal(first.checkpointId,view.checkpointId)
  assert.equal((await api('sessions')).sessions[0].branches.length,2)
  console.log('旧档、分支、手动槽、Mock 绑定、重复启动通过')
  const good=envelope
  envelope=good.replace('更新演练','无效签名')
  assert.match((await api('updates/check',{})).error,/签名/)
  envelope=good
  interrupted=true
  await api('updates/check',{})
  await api('updates/download',{appId:'lutie'})
  assert.match((await waitFor(s=>!s.downloading)).error,/大小或摘要/)
  assert.equal((await status()).pending,undefined)
  interrupted=false
  browser=await chromium.launch()
  const page=await browser.newPage()
  page.setDefaultTimeout(35000)
  page.on('pageerror',e=>console.error(e))
  await page.goto(base)
  await page.evaluate(id=>localStorage.setItem('koma.sessions.lutie.0.5.0',JSON.stringify([id])),sid)
  const button=name=>page.getByRole('button',{name,exact:true})
  const updateVersion=page.getByText(version+' → '+next,{exact:true})
  await updateVersion.waitFor()
  const panel=page.getByRole('dialog')
  const icon=page.locator('link[rel="icon"]')
  assert.equal(await page.title(),'Koma Stage')
  assert.equal(await icon.getAttribute('href'),'/koma-stage.svg')
  async function checkRepository(name) {
    const repository=panel.getByRole('link',{name:/GitHub/})
    const url='https://github.com/hasheeper/'+name
    assert.equal(await repository.getAttribute('href'),url)
    await page.context().route(url,route=>route.fulfill({contentType:'text/html',body:name}),{times:1})
    const popup=page.waitForEvent('popup')
    await repository.click()
    const github=await popup
    assert.equal(github.url(),url)
    await github.close()
  }
  await button('Koma Stage 更新').click()
  await checkRepository('koma-stage')
  await button('更新日志').click()
  assert.deepEqual(await panel.getByRole('listitem').allTextContents(),data.stage.notes)
  assert.doesNotMatch(await panel.innerText(),/光与水的孩子|更新演练|下载补丁|回退到上一版/)
  await button('关闭').click()
  await updateVersion.click()
  assert.equal(await button('更新日志').getAttribute('aria-expanded'),'false')
  await checkRepository('project-lutie')
  assert.match(await panel.innerText(),/更新演练/)
  assert.doesNotMatch(await panel.innerText(),/Koma Stage|完整日志第三条/)
  await button('更新日志').click()
  assert.deepEqual(await panel.getByRole('listitem').allTextContents(),data.apps.lutie.notes)
  await button('更新日志').click()
  assert.equal(await button('更新日志').getAttribute('aria-expanded'),'false')
  await button('关闭').click()
  await page.getByRole('button',{name:'光与水的孩子 会话'}).click()
  await page.getByRole('img',{name:'校验通过'}).waitFor()
  await button('更新至 v'+next).click()
  await panel.getByRole('button',{name:'下载补丁'}).waitFor()
  await button('关闭').click()
  await page.getByRole('button',{name:'查看 旧会话 的谱系'}).click()
  assert.equal(await page.title(),'Lutie · 光与水的孩子')
  assert.equal(await icon.getAttribute('href'),'/lutie.svg')
  await page.waitForFunction(()=>!!localStorage.getItem('koma.sessions.lutie.0.5'))
  await button('版本与更新').click()
  await button('下载补丁').click()
  await api('updates/download',{appId:'lutie'})
  await button('应用并重启').click()
  await page.getByText('已更新至 v'+next,{exact:true}).waitFor()
  assert.equal((await status()).release,next)
  assert.equal(downloads,2)
  assert.equal(await page.evaluate(()=>localStorage.getItem('koma.sessions.lutie.0.5')),JSON.stringify([sid]))
  const snapshot=new DatabaseSync(join(root,'.updates/backup-'+version+'/pre-update-stage.sqlite'),{readOnly:true})
  assert.equal(snapshot.prepare('SELECT checkpointId FROM save_slots').get().checkpointId,first.checkpointId)
  snapshot.close()
  const testPage=await browser.newPage()
  const html=await testPage.goto(surface)
  assert.equal(html.headers()['cache-control'],'no-cache')
  await testPage.locator('#version-test').waitFor({state:'attached'})
  await testPage.close()
  view=await mount()
  assert.equal(view.view.rehearsal,next)
  assert.equal(view.checkpointId,first.checkpointId)
  view=await action(view,'whisper',{input:'补丁后的低语'})
  const second=await save(view,first.version)
  assert.notEqual(second.checkpointId,first.checkpointId)
  const created=await api('sessions',{clientRequestId:randomUUID(),name:'补丁新档'})
  assert.deepEqual(await api('settings/models'),settings)
  console.log('大厅发现、验签、下载、自动重启、前后端新版本、续玩、覆槽、新档通过')
  await button('回退到上一版').click()
  await button('确认回退并重启').click()
  await page.getByText('已回退至 v'+version,{exact:true}).waitFor()
  assert.equal((await mount()).checkpointId,second.checkpointId)
  assert.equal((await api('sessions/'+sid+'/slots')).slots[0].checkpointId,second.checkpointId)
  assert.deepEqual(await api('settings/models'),settings)
  const catalog=await api('sessions')
  assert.equal(catalog.sessions.find(s=>s.id===created.id).branches[0].head,created.head)
  assert.equal(catalog.sessions.find(s=>s.id===sid).branches.length,2)
  console.log('带进度回退通过')
  await publish(await fixture(true),next)
  await button('检查更新').click()
  await button('下载补丁').click()
  await button('应用并重启').click()
  await page.getByText('切换失败，已恢复至 v'+version).waitFor()
  assert.equal((await mount()).checkpointId,second.checkpointId)
  console.log('新版加载失败、自动回退和大厅结束等待通过')
  await browser.close()
  await stop()
  await writeFile(join(app,'manifest.json'),'{')
  await publish(join(dir,'lutie-app-patch-v'+version+'.zip'),version)
  const damaged=await launch()
  assert(damaged.broken)
  assert.equal((await api('updates/check',{})).plan.kind,'repair')
  await api('updates/download',{appId:'lutie'})
  await waitFor(s=>s.pending)
  await stop()
  const fixed=await launch()
  assert.equal(fixed.broken,false)
  assert.equal((await mount()).checkpointId,second.checkpointId)
  console.log('损坏清单同版本修复、下次启动生效通过')
  await stop()
  await new Promise(done=>feed.close(done))
  const stale={pid:2147483647,childPid:2147483647,port,surfacePort,token:randomUUID()}
  for (const lock of ['data/.stage.lock','.updates/.install.lock']) await writeFile(join(root,lock),JSON.stringify(stale))
  await launch()
  assert((await api('updates/check',{})).error)
  assert.equal((await mount()).checkpointId,second.checkpointId)
  console.log('回收两把残留锁、离线检查失败后正常续档通过')
  await stop()
  // Simulate an unreadable key on another account without touching the OS account store.
  const disk=await json(settingsFile)
  assert(!Object.hasOwn(disk.providers[0],'apiKey'))
  assert.match(disk.providers[0].sealedApiKey,/^v1\./)
  disk.mode='live'
  disk.providers[0].sealedApiKey='v1.unavailable'
  await writeFile(settingsFile,JSON.stringify(disk))
  await launch()
  const moved=await api('settings/models')
  assert.equal(moved.mode,'mock')
  assert(moved.providers[0].needsApiKey)
  assert.deepEqual(moved.slots,settings.slots)
  assert.equal((await mount()).checkpointId,second.checkpointId)
  browser=await chromium.launch()
  const lobby=await browser.newPage()
  await lobby.goto(base)
  await lobby.getByRole('button',{name:'重新输入密钥'}).click()
  await lobby.getByRole('button',{name:'编辑连接 Mock'}).click()
  await lobby.getByLabel('API Key').fill(testKey)
  await lobby.getByRole('button',{name:'Live',exact:true}).click()
  await lobby.getByRole('button',{name:'保存设置'}).click()
  await lobby.getByRole('button',{name:'保存设置'}).waitFor({state:'hidden'})
  assert.equal((await api('settings/models')).mode,'live')
  assert(!(await readFile(settingsFile,'utf8')).includes(testKey))
  await stop()
  await launch()
  const restored=await api('settings/models')
  assert.equal(restored.mode,'live')
  assert.deepEqual(restored.providers,settings.providers)
  console.log('本机密钥、更新回退、密钥不可读时保留绑定和存档、重新录入及重启通过')
} finally {
  await browser?.close()
  await stop()
  if (feed.listening) feed.close()
  await rm(temp,{recursive:true,force:true,maxRetries:8})
}
