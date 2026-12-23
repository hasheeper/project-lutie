import { execFileSync } from 'node:child_process'
import { createPrivateKey, createPublicKey, sign } from 'node:crypto'
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { manifest } from '@koma/protocol'
import { buildWindowsLauncher, installStage, installRuntime, checkImports, checkPublicText, json, nodeVersion, zipTree, type Platform } from './release-files.ts'

const {values}=parseArgs({options:{
  'patch-only':{type:'boolean'}, baseline:{type:'string'}, stage:{type:'string'},
  'sign-key':{type:'string'}, output:{type:'string'}, 'runtime-cache':{type:'string'},
  'base-url':{type:'string'}, page:{type:'string'}, 'stage-page':{type:'string'},
  note:{type:'string',multiple:true}, migration:{type:'string',multiple:true},
}})
const root=resolve(import.meta.dirname,'..')
const stage=resolve(values.stage ?? join(root,'../koma-stage'))
const host=await import(pathToFileURL(join(stage,'packages/server/dist/update-package.js')).href)
const output=resolve(values.output ?? join(root,'dist-koma/release'))
const cache=resolve(values['runtime-cache'] ?? join(homedir(),'.cache/koma-release'))
const keyPath=values['sign-key'] ?? process.env.KOMA_UPDATE_PRIVATE_KEY_FILE ?? join(homedir(),'.config/koma-release/lutie-ed25519.pem')
if (process.platform!=='win32' && ((await stat(keyPath)).mode & 0o077))
  throw Error('发布私钥仅应由当前用户读取，请检查文件权限')
const key=createPrivateKey(await readFile(keyPath))
if (key.asymmetricKeyType!=='ed25519') throw Error('发布密钥应为 Ed25519')
const publicKey=createPublicKey(key).export({type:'spki',format:'pem'}).toString()
const base=new URL((values['base-url'] ?? 'https://updates.300501.top').replace(/\/?$/,'/'))
for (const address of [base,values.page,values['stage-page']]) {
  if (!address) continue
  const url=new URL(address)
  const sensitive = /(?:^|[-_])(apiKey|key|credential|signature|sig|password|token|secret)$/i
  if (url.username || url.password || [...url.searchParams.keys()].some(name=>sensitive.test(name)))
    throw Error('请使用不含凭据或临时签名的公开发布地址')
}
const source=new URL('version.json',base).href
const pages=base.protocol==='https:' ? base : new URL('https://updates.300501.top/')
host.validateURL(source,!!values['patch-only'])
const app=join(root,'dist-koma/lutie.koma-app')
const info=manifest.parse(await json(join(app,'manifest.json')))
const pkg=await json(join(root,'package.json'))
const {appId,release,saveLine,minStageVersion,protocolVersion,viewSchemaVersion}=info
if (appId!=='lutie' || release!==pkg.version || saveLine!==pkg.koma.saveLine || minStageVersion!==pkg.koma.minStageVersion)
  throw Error('请先用当前版本执行 npm run build')
const patchOnly=!!values['patch-only']
if (patchOnly && !values.baseline) throw Error('请用 --baseline 指向已发布的签名 version.json')
const stageVersion=(await json(join(stage,'package.json'))).version
const config=host.installation.parse({appId,release,saveLine,source,publicKey,stageVersion})
const baseline=patchOnly ? host.readEnvelope(await readFile(values.baseline!,'utf8'),config) : undefined
const stageInfo=baseline?.stage ?? {
  version:stageVersion,protocolVersion,viewSchemaVersion,
  releasePageUrl:values['stage-page'] ?? values.page ?? new URL('releases/v'+stageVersion,pages).href,
  notes:['支持大厅检查更新与作品补丁'],
}
const filename='lutie-app-patch-v'+release+'.zip'
const archiveName='Lutie-Local-v'+release
const folder='Lutie · 光与水的孩子'
const readme=[
  '光与水的孩子 · Lutie  v'+release,
  '一段关于陪伴、跨物种观察和离别的非恋爱向互动体验。',
  '',
  '完整解压到可写目录，将“Lutie”和“Koma Stage”放在一起。双击“Lutie”，浏览器会自动打开本地大厅。游玩时保持终端窗口开启。',
  'Windows 首次运行请核对下载来源。macOS 如有系统提示，请在系统设置的隐私与安全性中确认。',
  '默认 Mock 可直接试玩。使用自己的模型时，进入“模型与供应商”，添加供应商并绑定 GM 与 Writer，选择 Live 后保存。请求会发送到所选供应商。',
  'API Key 按本机系统账户加密保存。同一账户更新和回退可沿用。换电脑或系统账户后，存档和模型绑定保留，请重新输入 Key 并切回 Live。',
  '点击作品库中露缇的版本号，查看更新日志或下载补丁。点击“应用并重启”或下次启动时生效。需要恢复时选择“回退到上一版”。左下角的更新按钮用于查看 Koma Stage 更新。',
  '存档在 Koma Stage/data/stage.sqlite，模型设置在 Koma Stage/data/settings/models.json。升级完整包时先退出旧服务，备份旧目录，将旧 data 文件夹复制到新包的 Koma Stage 目录中。',
  '大厅和作品页面默认使用本机端口 28637、28638。端口冲突时可在启动命令后加 --port 28639 --surface-port 28640。更新检查失败时仍可离线游玩。',
  '音频署名见 Koma Stage/app/lutie.koma-app/references/audio/CREDITS.md。',
].join('\r\n')

function revision(dir:string) {
  return execFileSync('git',['rev-parse','HEAD'],{cwd:dir,encoding:'utf8'}).trim()
}
const temp=await mkdtemp(join(tmpdir(),'koma-pack-'))
await mkdir(output,{recursive:true})
const draft=await mkdtemp(join(output,'.build-'))
try {
  const patch=join(draft,filename)
  await zipTree(app,'app/lutie.koma-app',patch)
  const target={
    release,saveLine,minStageVersion,protocolVersion,viewSchemaVersion,
    releasePageUrl:values.page ?? new URL('releases/lutie-v'+release,pages).href,
    patchUrl:new URL('patches/'+filename,base).href,
    notes:values.note ?? ['光与水的孩子 · v'+release], migrationNotes:values.migration ?? [],
    ...await host.fileDigest(patch),
  }
  const payload=JSON.stringify({schemaVersion:1,publishedAt:new Date().toISOString(),stage:stageInfo,apps:{lutie:target}})
  checkPublicText(payload,'version.json')
  const signature=sign(null,Buffer.from(payload),key).toString('base64')
  const envelope=JSON.stringify({format:1,payload,signature})+'\n'
  host.readEnvelope(envelope,config)
  if (baseline) {
    const installed={...config,release:baseline.apps.lutie.release,saveLine:baseline.apps.lutie.saveLine,stageVersion:stageInfo.version}
    if (host.decision(installed,target,false).kind!=='app_patch') throw Error('目标版本不能作为同线补丁发布')
  }
  await host.verifyPatch(patch,config,target)
  await writeFile(join(draft,'version.json'),envelope)
  let goVersion: string | undefined
  if (!patchOnly) {
    const portable=join(temp,folder)
    const install=join(portable,'Koma Stage')
    await mkdir(join(install,'data'),{recursive:true})
    await cp(app,join(install,'app/lutie.koma-app'),{recursive:true})
    const server=await installStage(stage,temp,install)
    await writeFile(join(install,'stage/release.json'),JSON.stringify(config,null,2)+'\n')
    await writeFile(join(install,'开始必读.txt'),readme)
    for (const platform of ['mac-arm64','win-x64'] as Platform[]) {
      const binary=await installRuntime(platform,cache,install)
      const macOS=platform==='mac-arm64'
      const native=macOS ? process.platform==='darwin' && process.arch==='arm64' : process.platform==='win32' && process.arch==='x64'
      await checkImports(server,native ? binary : process.execPath)
      const entry=join(portable,macOS ? 'Lutie.command' : 'Lutie.exe')
      if (macOS) {
        const script=await readFile(join(import.meta.dirname,'launch-posix.sh'),'utf8')
        await writeFile(entry,script.replaceAll('\r\n','\n'),{mode:0o755})
      } else {
        goVersion=await buildWindowsLauncher(entry,join(install,'runtime'),release)
      }
      if ((await readdir(join(install,'data'))).length) throw Error('初始数据目录必须为空')
      await zipTree(portable,folder,join(draft,archiveName+'-'+platform+'.zip'),platform)
      await rm(entry)
      await rm(join(install,'runtime'),{recursive:true})
    }
  }
  const files:Record<string,unknown>={}
  for (const name of await readdir(draft)) files[name]=await host.fileDigest(join(draft,name))
  const record={
    lutie:revision(root),stage:revision(stage),release,stageVersion:stageInfo.version,
    protocol:(await json(join(root,'node_modules/@koma/protocol/package.json'))).version,
    node:nodeVersion,go:goVersion,pnpm:execFileSync('pnpm',['--version'],{cwd:stage,encoding:'utf8'}).trim(),files,
  }
  await writeFile(join(draft,'release-record.json'),JSON.stringify(record,null,2)+'\n')
  // A partially built release must never replace the last signed manifest.
  for (const name of [...Object.keys(files).filter(name=>name!=='version.json'),'release-record.json','version.json'])
    await rename(join(draft,name),join(output,name))
  console.log(output,files)
} finally {
  await rm(draft,{recursive:true,force:true})
  await rm(temp,{recursive:true,force:true})
}
