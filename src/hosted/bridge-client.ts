import { failureMessages, z, type Receipt } from '@koma/protocol'
import { connectSurface } from '@koma/protocol/surface'
import type { SurfaceView } from '../koma-app/server-entry.ts'
import { diffViewAnimations } from '../game/view-v3.ts'
import { defaults, type Settings } from '../browser/preferences.ts'

type Listener = (value: SurfaceView['hud'], previous: SurfaceView['hud'], events: unknown[]) => void
const viewShape = z.object({
  prologueSeen: z.boolean(),
  chamber: z.object({
    phase: z.string(),
    slice: z.int(),
    cycle: z.int(),
    history: z.array(z.unknown()),
  }),
  hud: z.object({ phase: z.string(), nodes: z.array(z.unknown()), edges: z.array(z.unknown()) }),
})
function decode(v: unknown): SurfaceView {
  viewShape.parse(v)
  return v as SurfaceView
}
function prefs() {
  const values = { ...defaults }
  try {
    const saved = JSON.parse(localStorage.getItem('lutie.settings.v1') ?? '{}')
    for (const k of Object.keys(defaults) as (keyof Settings)[])
      if (
        typeof saved?.[k] === typeof defaults[k] &&
        (typeof saved[k] !== 'number' || (saved[k] >= 0 && saved[k] <= 1))
      )
        Object.assign(values, { [k]: saved[k] })
  } catch {
    /* use default display preferences */
  }
  return values
}
export async function connectHosted() {
  const longActions = new Set(['openScene','openEnding','respondScene','finishSceneSeason','whisper','greetWhisper','lingerReview'])
  const client = await connectSurface({
    appId:'lutie', decode, startsAtTitle:true,
    timeoutMs: action=>longActions.has(action) ? 1_200_000 : 15_000,
    focusTarget: ()=>document.querySelector<HTMLElement>('#stage'),
    messages:{
      connect:'观察舱连接超时', switched:'已切换观测',
      folioTimeout:'读取超时，请重新打开留影簿。', folioChanged:'留影已更新，请重新打开留影簿。',
    },
  })
  // Stopping playback is local. The host may still publish this greeting, so
  // wait for its real receipt before freezing a player's command envelope.
  let greeting: {done:Promise<Receipt|undefined>; playback:AbortController} | undefined
  let foreground=0
  client.onSessionReset(()=>{
    greeting?.playback.abort()
    greeting=undefined
    foreground=0
  })
  const prepareCommand:typeof client.prepareCommand=(action,payload)=>{
    const epoch=client.sessionEpoch
    const head=client.checkpointId
    const pendingGreeting=greeting
    let request=client.prepareCommand(action,payload)
    let started=false
    return async (signal,fresh,onActivity)=>{
      signal?.throwIfAborted()
      if (epoch!==client.sessionEpoch) throw new DOMException('已切换观测','AbortError')
      if (action==='greetWhisper') {
        if (foreground || greeting) throw new DOMException('正在处理观测操作','AbortError')
        const playback=new AbortController()
        const local=signal ? AbortSignal.any([signal,playback.signal]) : playback.signal
        const sent=request()
        greeting={playback,done:sent.catch(()=>undefined).finally(()=>{
          if (greeting?.playback===playback) greeting=undefined
        })}
        return new Promise<Receipt>((resolve,reject)=>{
          const stop=()=>reject(local.reason)
          local.addEventListener('abort',stop,{once:true})
          sent.then(resolve,reject).finally(()=>local.removeEventListener('abort',stop))
        })
      }
      foreground++
      try {
        const pending=pendingGreeting ?? greeting
        if (!started && pending) {
          pending.playback.abort()
          const receipt=await pending.done
          signal?.throwIfAborted()
          if (epoch!==client.sessionEpoch) throw new DOMException('已切换观测','AbortError')
          if (client.checkpointId!==head && client.checkpointId!==receipt?.checkpointId)
            throw Object.assign(Error('HEAD_STALE'),{code:'HEAD_STALE'})
          if (client.checkpointId!==head) request=client.prepareCommand(action,payload)
        }
        started=true
        return await request(signal,fresh,onActivity)
      } finally {
        if (epoch===client.sessionEpoch) foreground--
      }
    }
  }
  const command:typeof client.command=(action,payload,signal)=>prepareCommand(action,payload)(signal)
  const settings = prefs()
  const settingsListeners = new Set<() => void>()
  return {
    ...client,
    prepareCommand, command, failureMessages,
    get sessionEpoch() { return client.sessionEpoch },
    get checkpointId() { return client.checkpointId },
    get view() { return client.view },
    get snapshot() { return client.snapshot },
    get prologueSeen() { return client.view.prologueSeen },
    get chamber() {
      const {chamber,hud} = client.view
      return {...chamber, snapshots:hud.memories}
    },
    get: () => client.view.hud,
    subscribe(fn: Listener) {
      return client.subscribe((next,previous,continuous,completed)=>{
        const events = continuous && previous.hud.runIndex===next.hud.runIndex
          ? [{type:'commit'}, ...diffViewAnimations(previous.hud,next.hud)]
          : [{type:'replace',rerolled:!!completed?.replacesCheckpointId}]
        fn(next.hud,previous.hud,events)
      })
    },
    newObservation: () => client.command('newObservation').then(() => true),
    onRecordsChanged(fn: () => void) {
      settingsListeners.add(fn)
      return () => settingsListeners.delete(fn)
    },
    get settings() {
      return { ...settings }
    },
    setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
      if (
        !Object.hasOwn(defaults, key) ||
        typeof value !== typeof defaults[key] ||
        (typeof value === 'number' && !(value >= 0 && value <= 1))
      )
        return false
      try {
        localStorage.setItem('lutie.settings.v1', JSON.stringify({ ...settings, [key]: value }))
        settings[key] = value
        for (const fn of settingsListeners) fn()
        return true
      } catch {
        return false
      }
    },
    get hasAuto() {
      const {snapshot,view} = client
      return (snapshot.checkpointCount ?? snapshot.checkpoints.length) > 1 || snapshot.branches.length > 1 || view.prologueSeen
    },
    slots: [],
    config: { mode: 'hosted' },
    demoStart: true,
    corrupt: null,
  }
}
