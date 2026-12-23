import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createWriteStream, existsSync } from 'node:fs'
import { chmod, cp, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'
import { homedir } from 'node:os'
import { parse } from 'yaml'
import * as tar from 'tar'
import { openPromise } from 'yauzl'
import { ZipFile } from 'yazl'
import { Data, NtExecutable, NtExecutableResource, Resource } from 'resedit'

const icons=join(import.meta.dirname,'release-icons')

export const nodeVersion = '26.8.2'
// https://nodejs.org/dist/v26.8.2/SHASUMS256.txt
const runtimes = {
  'mac-arm64': {
    archive:'node-v26.8.2-darwin-arm64.tar.gz',
    hash:'974b6d5fb2fc7c33ff2354db0902b4e91c2de01ec8acc6de48e543c97e18c9e1',
  },
  'win-x64': {
    archive:'node-v26.8.2-win-x64.zip',
    hash:'cf02f5d0c06c794b84f277177d5cf3743d0924ca49f6641cd435dd7cb6ee9085',
  },
}
export type Platform = keyof typeof runtimes

export async function json(path:string) {
  return JSON.parse(await readFile(path,'utf8'))
}

export async function buildWindowsLauncher(output:string, runtime:string, release:string) {
  const env = { ...process.env, GOOS:'windows', GOARCH:'amd64', CGO_ENABLED:'0' }
  const info = execFileSync('go',['env','-json','GOROOT','GOVERSION'],{env,encoding:'utf8'})
  const { GOROOT, GOVERSION } = JSON.parse(info)
  execFileSync('go',[
    'build','-trimpath','-buildvcs=false','-ldflags=-s -w',
    '-o',output,join(import.meta.dirname,'launch-windows.go'),
  ],{env,stdio:'inherit'})
  const exe=NtExecutable.from(await readFile(output))
  const resources=NtExecutableResource.from(exe)
  const icon=Data.IconFile.from(await readFile(join(icons,'lutie.ico')))
  Resource.IconGroupEntry.replaceIconsForResource(resources.entries,1,0,icon.icons.map(item=>item.data))
  const version=Resource.VersionInfo.createEmpty()
  version.setFileVersion(release,2052)
  version.setProductVersion(release,2052)
  version.setStringValues({lang:2052,codepage:1200},{
    FileDescription:'光与水的孩子 · Lutie', ProductName:'Lutie', OriginalFilename:'Lutie.exe',
  })
  version.outputToResourceEntries(resources.entries)
  resources.outputResource(exe)
  await writeFile(output,Buffer.from(exe.generate()))
  await cp(join(icons,'koma-stage.ico'),join(runtime,'KomaStage.ico'))
  // Homebrew places the Go license next to libexec.
  const license = join(GOROOT,'LICENSE')
  await cp(existsSync(license) ? license : join(GOROOT,'../LICENSE'),join(runtime,'Go-LICENSE.txt'))
  return GOVERSION as string
}

const privateFile = /^(\.env($|\.)|\.stage|\.updates|\.git|\.rig-draft|\.wrangler|\.npmrc|\.netrc|id_(rsa|ed25519)|model-key\.|(?:models|credentials?|secrets?)\.json(?:\.|$))|\.(pem|key|p12|pfx|log|sqlite(-.*)?|db|bak|node|dylib|dll|so)$/i
const privateKey = /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/
const token = /\b(?:sk-(?:proj-|ant-)?[A-Za-z0-9_-]{22,}|AIza[0-9A-Za-z_-]{34,}|gh[pousr]_[0-9A-Za-z]{30,}|github_pat_[A-Za-z0-9_]{40,}|AKIA[A-Z0-9]{16}|Bearer [A-Za-z0-9._-]{20,})/
const assignedKey = /["']?(?:api[_-]?key|access[_-]?token|client[_-]?secret|secret[_-]?access[_-]?key|cloudflare_api_token)["']?\s*[:=]\s*["'][A-Za-z0-9=.+/_-]{12,}["']/i

export function checkPublicText(text:string, name:string) {
  if (text.includes(homedir()+'/') || privateKey.test(text) || token.test(text) || assignedKey.test(text))
    throw Error('文件包含本机路径或疑似密钥材料 '+name)
}

// yazl exposes Unix mode only. Explorer checks the lower DOS bits for customized folders.
function setDosAttributes(zip:ZipFile, flags:number) {
  const {entries}=zip as ZipFile & {entries:{externalFileAttributes:number}[]}
  const entry=entries[entries.length-1]
  entry.externalFileAttributes=(entry.externalFileAttributes | flags) >>> 0
}

async function addFinderIcons(zip:ZipFile, prefix:string) {
  // Only these pre-exported icon resources belong in the Finder metadata directory.
  const metadata='__MACOSX/'+prefix+'/'
  zip.addBuffer(Buffer.alloc(0),prefix+'/Koma Stage/Icon\r')
  zip.addBuffer(await readFile(join(icons,'koma-stage.appledouble')),metadata+'Koma Stage/._Icon\r')
  zip.addBuffer(await readFile(join(icons,'folder.appledouble')),metadata+'._Koma Stage')
  zip.addBuffer(await readFile(join(icons,'lutie.appledouble')),metadata+'._Lutie.command')
}

export async function zipTree(root:string, prefix:string, file:string, platform?:Platform) {
  const zip = new ZipFile()
  if (platform) zip.addEmptyDirectory(prefix+'/Koma Stage',{mode:0o40755})
  if (platform==='win-x64') {
    setDosAttributes(zip,0x11) // directory + read-only
    const ini='\ufeff[.ShellClassInfo]\r\nIconResource=runtime\\KomaStage.ico,0\r\n'
    zip.addBuffer(Buffer.from(ini,'utf16le'),prefix+'/Koma Stage/desktop.ini')
    setDosAttributes(zip,0x06) // system + hidden
  }
  async function walk(dir:string, name:string) {
    const entries=await readdir(dir,{withFileTypes:true})
    if (!entries.length) zip.addEmptyDirectory(name)
    for (const entry of entries.sort((a,b)=>a.name.localeCompare(b.name,'en'))) {
      const path=join(dir,entry.name)
      const key=name+'/'+entry.name
      if (entry.name==='.DS_Store') continue
      if (entry.isSymbolicLink() || privateFile.test(entry.name))
        throw Error('装配目录包含多余文件 '+key)
      if (entry.isFile() && /\.(?:[cm]?js|json|map|ts|mdx?|txt|ya?ml|css|html|bat|command|toml|ini)$/i.test(entry.name))
        checkPublicText(await readFile(path,'utf8'),key)
      if (entry.isDirectory()) await walk(path,key)
      else if (entry.isFile()) zip.addFile(path,key,{mode:/\/runtime\/node$|\.command$/.test(key) ? 0o100755 : 0o100644})
      else throw Error('无法打包 '+key)
    }
  }
  await walk(root,prefix)
  if (platform==='mac-arm64') await addFinderIcons(zip,prefix)
  const output=createWriteStream(file,{flags:'wx'})
  zip.on('error',error=>output.destroy(error))
  const done=pipeline(zip.outputStream,output)
  zip.end()
  await done
}

export async function installRuntime(platform:Platform, cache:string, root:string) {
  const {archive,hash}=runtimes[platform]
  const file=join(cache,archive)
  const dir=join(root,'runtime')
  await mkdir(dir)
  await mkdir(cache,{recursive:true})
  if (!existsSync(file)) {
    const response=await fetch('https://nodejs.org/dist/v'+nodeVersion+'/'+archive,{signal:AbortSignal.timeout(180000)})
    if (!response.ok || !response.body) throw Error('下载 Node 失败 '+response.status)
    const tmp=file+'.'+process.pid
    try {
      await pipeline(Readable.fromWeb(response.body as import('node:stream/web').ReadableStream<Uint8Array>),createWriteStream(tmp))
      if (createHash('sha256').update(await readFile(tmp)).digest('hex')!==hash) throw Error('下载摘要不符 '+archive)
      await rename(tmp,file)
    } finally { await rm(tmp,{force:true}) }
  }
  if (createHash('sha256').update(await readFile(file)).digest('hex')!==hash) throw Error('Node 摘要不符 '+archive)
  if (platform==='mac-arm64') {
    const base=archive.replace('.tar.gz','')
    await tar.x({file,cwd:dir,strip:1,strict:true},[base+'/bin/node',base+'/LICENSE'])
    await rename(join(dir,'bin/node'),join(dir,'node'))
    await rm(join(dir,'bin'),{recursive:true})
    await chmod(join(dir,'node'),0o755)
  } else {
    const zip=await openPromise(file)
    for await (const entry of zip.eachEntry()) {
      if (['node.exe','LICENSE'].some(name=>entry.fileName===archive.slice(0,-4)+'/'+name))
        await pipeline(await zip.openReadStreamPromise(entry),createWriteStream(join(dir,basename(entry.fileName))))
    }
  }
  const binary=join(dir,platform==='mac-arm64' ? 'node' : 'node.exe')
  if (!existsSync(binary) || !existsSync(join(dir,'LICENSE'))) throw Error('缺少运行时或许可')
  return binary
}

export async function installStage(stage:string, temp:string, root:string) {
  const workspace=join(temp,'workspace')
  for (const file of ['package.json','pnpm-lock.yaml','pnpm-workspace.yaml',...['protocol','server','workbench'].map(name=>'packages/'+name+'/package.json')])
    await cp(join(stage,file),join(workspace,file))
  execFileSync('pnpm',['--filter','@koma/server...','--prod','--frozen-lockfile','--config.node-linker=hoisted','install'],
    {cwd:workspace,stdio:'inherit'})
  const server=join(root,'stage/packages/server')
  for (const path of ['scripts/launch.mjs','packages/server/dist','packages/server/package.json','packages/workbench/dist'])
    await cp(join(stage,path),join(root,'stage',path),{recursive:true,filter:file=>basename(file)!=='.DS_Store'})
  const lock=parse(await readFile(join(workspace,'pnpm-lock.yaml'),'utf8'))
  const copied=new Set<string>()
  async function include(source:string, dest:string, workspacePackage=false) {
    if (copied.has(dest)) return
    copied.add(dest)
    const pkg=await json(join(source,'package.json'))
    if (!workspacePackage) {
      if (!Object.hasOwn(lock.packages,pkg.name+'@'+pkg.version)) throw Error('生产依赖版本不符 '+pkg.name)
      await cp(source,dest,{recursive:true,filter:path=>!basename(path).startsWith('.') &&
        !['node_modules','test','tests','__tests__','docs'].includes(basename(path)) && !/\.(?:test|spec)\./.test(basename(path))})
    }
    for (const name of Object.keys({...pkg.dependencies,...pkg.peerDependencies})) {
      if (name==='@koma/protocol') {
        const target=join(server,'node_modules',name)
        for (const file of ['dist','package.json'])
          await cp(join(stage,'packages/protocol',file),join(target,file),{recursive:true})
        await include(join(workspace,'packages/protocol'),target,true)
        continue
      }
      let parent=source
      while (!existsSync(join(parent,'node_modules',name,'package.json')) && parent!==workspace) parent=dirname(parent)
      const path=join(parent,'node_modules',name)
      if (!existsSync(join(path,'package.json')) && pkg.peerDependenciesMeta?.[name]?.optional) continue
      const target=path.startsWith(join(workspace,'node_modules')) ? join(server,relative(workspace,path)) :
        join(server,relative(join(workspace,'packages/server'),path))
      if (relative(server,target).startsWith('..')) throw Error('依赖未正确提升 '+name)
      await include(path,target)
    }
  }
  await include(join(workspace,'packages/server'),server,true)
  return server
}

export async function checkImports(server:string, node:string) {
  const protocol=await json(join(server,'node_modules/@koma/protocol/package.json'))
  const imports=['hono','ai','semver','yauzl',...Object.keys(protocol.exports).map(path=>'@koma/protocol'+path.slice(1))]
  const program='for (const name of '+JSON.stringify(imports)+') await import(name)'
  execFileSync(node,['--input-type=module','-e',program],{cwd:server,stdio:'inherit'})
}
