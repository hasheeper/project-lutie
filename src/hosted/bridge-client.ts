import type {Folio,FolioRequest} from '@koma/protocol'
import {
  down,
  hello,
  init,
  sameMount,
  identity,
  inspectorKey,
  z,
  type Json,
  type Snapshot,
  type Receipt,
  type SurfaceActivity,
  type failure,
} from '@koma/protocol'
import type { SurfaceView } from '../koma-app/server-entry.ts'
import { diffViewAnimations } from '../game/view-v3.ts'
import { defaults, type Settings } from '../browser/preferences.ts'

type Listener = (value: SurfaceView['hud'], previous: SurfaceView['hud'], events: unknown[]) => void
type HostedFailure = z.infer<typeof failure>
type RetryOutcome = {receipt?:Receipt;error?:HostedFailure}
type ActivityListener = (event: SurfaceActivity) => void
type HostedRetry = {
  executionId: string
  requestId: string
  action: string
  result: Promise<RetryOutcome>
  onActivity?: ActivityListener
}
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
  const peer = new URLSearchParams(location.search).get('hostOrigin')
  if (!peer || parent === window) throw Error('无法确认宿主窗口')
  const target = new URL(peer)
  const ancestor = location.ancestorOrigins?.item(0)
  const referrer = document.referrer && new URL(document.referrer).origin
  // A document reloaded by Vite may refer to itself. The remote Window and
  // exact configured origin are checked again when accepting the transferred port.
  if (
    target.origin !== peer ||
    target.protocol !== 'http:' ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname) ||
    (ancestor ? ancestor !== peer : referrer && referrer !== location.origin && referrer !== peer)
  )
    throw Error('无法确认宿主窗口')
  const mountId = crypto.randomUUID()
  const { msg, port } = await new Promise<{ msg: z.infer<typeof init>; port: MessagePort }>(
    (resolve, reject) => {
      const timeout = setTimeout(() => {
        window.removeEventListener('message', onInit)
        reject(Error('观察舱连接超时'))
      }, 12000)
      function onInit(e: MessageEvent) {
        if (e.source !== parent || e.origin !== peer || e.ports.length !== 1) return
        const v = init.safeParse(e.data)
        if (!v.success || v.data.mountId !== mountId || v.data.appId !== 'lutie') return
        clearTimeout(timeout)
        window.removeEventListener('message', onInit)
        resolve({ msg: v.data, port: e.ports[0] })
      }
      window.addEventListener('message', onInit)
      parent.postMessage(hello.parse({ type: 'hello', versions: [1], mountId }), peer)
    },
  )
  let snapshot: Snapshot = msg,
    view = decode(msg.view),
    localEpoch = 0,
    focus: HTMLElement | null = null
  const settings = prefs(),
    settingsListeners = new Set<() => void>()
  const listeners = new Set<Listener>(),
    resets = new Set<() => void>(),
    backgroundErrors = new Set<(id: string, error: HostedFailure) => void>(),
    externalReceipts = new Set<(receipt: Receipt) => void>(),
    retries = new Set<(attempt:HostedRetry)=>void>(),
    seenReceipts = new Set<string>(),
    interrupted = new Set<string>()
  let recentRetry: (HostedRetry & {complete?:(outcome:RetryOutcome)=>void}) | undefined
  let lastBackgroundError: { id: string; error: HostedFailure } | undefined
  let modelSettings: { id: string; finish: () => void } | undefined
  const pending = new Map<string, {
    resolve: (r: Receipt) => void
    reject: (e: Error) => void
    onActivity?: ActivityListener
  }>()
  const scope = () => identity.parse(snapshot)
  const requests=new Map<string,(folio?:Folio,error?:string)=>void>()
  function hostedFolio(operation:FolioRequest['operation'],slot?:string,version?:string|null,note?:string) {
    const requestId=crypto.randomUUID()
    return new Promise<Folio>((resolve,reject)=>{
      const timer=setTimeout(()=>requests.get(requestId)?.(undefined,'读取超时，请重新打开留影簿。'),12000)
      requests.set(requestId,(folio,error)=>{
        clearTimeout(timer)
        requests.delete(requestId)
        if (folio) resolve(folio)
        else reject(new Error(error || '留影已更新，请重新打开留影簿。'))
      })
      port.postMessage({...scope(),type:'ui.folio',requestId,expectedCheckpointId:snapshot.checkpointId,
        operation,slot,version,note} satisfies FolioRequest)
    })
  }
  function cancel(except?: string) {
    localEpoch++
    lastBackgroundError = undefined
    recentRetry?.complete?.({error:{code:'MOUNT_STALE',retryable:false}})
    recentRetry = undefined
    modelSettings?.finish()
    for (const [key, p] of pending)
      if (key !== except) {
        interrupted.add(key)
        p.reject(new DOMException('已切换观测', 'AbortError'))
        pending.delete(key)
      }
    for (const fn of resets) fn()
  }
  function finish(r: Receipt) {
    if (recentRetry?.requestId === r.clientRequestId) recentRetry.onActivity = undefined
    const request=pending.get(r.clientRequestId)
    pending.delete(r.clientRequestId)
    const wasInterrupted = interrupted.delete(r.clientRequestId)
    if (request) request.resolve(r)
    if (seenReceipts.has(r.executionId)) return
    seenReceipts.add(r.executionId)
    if (seenReceipts.size>64) seenReceipts.delete(seenReceipts.values().next().value!)
    if (!wasInterrupted && !request) for (const fn of externalReceipts) fn(r)
  }
  port.onmessage = (e) => {
    const v = down.safeParse(e.data)
    if (!v.success) return
    const m = v.data
    if (m.mountId !== mountId || m.sessionId !== snapshot.sessionId) return
    if (m.type==='ui.folio.result') {
      requests.get(m.requestId)?.(m.folio,m.error)
      return
    }
    if (m.type === 'replace' || m.type === 'commit') {
      const replace = m.type === 'replace'
      if (
        m.revision <= snapshot.revision ||
        (replace ? m.mountEpoch <= snapshot.mountEpoch : !sameMount(snapshot, m))
      )
        return
      const previous = view
      const next = decode(m.view)
      if (replace) {
        focus = null
        cancel(m.completed?.clientRequestId)
        interrupted.clear()
      }
      const continuous = !replace && m.revision === snapshot.revision + 1 && previous.hud.runIndex === next.hud.runIndex
      const events = continuous ? [{type:'commit'}, ...diffViewAnimations(previous.hud, next.hud)] : [{type:'replace'}]
      snapshot = m
      view = next
      for (const fn of listeners) fn(view.hud, previous.hud, events)
      if (m.completed) finish(m.completed)
      return
    }
    if (!sameMount(snapshot, m)) return
    if (m.type === 'ui.surface.activity') {
      if (!msg.capabilities.activity) return
      const request = recentRetry?.requestId === m.clientRequestId ? recentRetry : pending.get(m.clientRequestId)
      request?.onActivity?.(m)
    }
    else if (m.type === 'receipt') finish(m.receipt)
    else if (m.type === 'ui.inspector.configured') {
      if (modelSettings?.id===m.requestId) modelSettings.finish()
    } else if (m.type==='ui.surface.retry') {
      if (m.phase==='start') {
        let complete!: (outcome:RetryOutcome)=>void
        const result=new Promise<RetryOutcome>(resolve=>{complete=resolve})
        recentRetry={executionId:m.executionId,requestId:m.requestId,action:m.action,result,complete}
        for (const fn of retries) fn(recentRetry)
      } else if (recentRetry?.requestId===m.requestId) {
        recentRetry.onActivity = undefined
        recentRetry.complete?.(m.outcome ?? {})
        recentRetry.complete=undefined
      }
    }
    else if (m.type === 'error') {
      if (m.clientRequestId.startsWith('background/')) {
        const id = m.clientRequestId.slice('background/'.length)
        lastBackgroundError = { id, error: m.error }
        for (const fn of backgroundErrors) fn(id, m.error)
        return
      }
      interrupted.delete(m.clientRequestId)
      pending.get(m.clientRequestId)?.reject(Object.assign(Error(m.error.code), m.error))
      pending.delete(m.clientRequestId)
    } else if (m.type === 'ui.surface.restoreFocus') {
      const target =
        focus?.isConnected && !focus.closest('[inert],[hidden]')
          ? focus
          : document.querySelector<HTMLElement>('#stage')
      if (target) {
        if (target.id === 'stage') target.tabIndex = -1
        target.focus({ preventScroll: true })
      }
    }
  }
  function prepareCommand(action: string, payload: Json = {}) {
    let id = crypto.randomUUID()
    const epoch = localEpoch
    const envelope = {
      type: 'command', ...scope(), clientRequestId: id,
      expectedCheckpointId: snapshot.checkpointId, action, payload,
    }
    const timeout = ['openScene','openEnding','respondScene','finishSceneSeason','whisper','greetWhisper','lingerReview'].includes(action) ? 1_200_000 : 15_000
    return (signal?: AbortSignal, fresh=false, onActivity?: ActivityListener): Promise<Receipt> => {
      if (epoch !== localEpoch) return Promise.reject(new DOMException('已切换观测', 'AbortError'))
      if (fresh) id=crypto.randomUUID()
      const requestId=id
      const deadline = AbortSignal.timeout(timeout)
      const lifetime = signal ? AbortSignal.any([signal, deadline]) : deadline
      return new Promise((resolve, reject) => {
        lifetime.throwIfAborted()
        const abort = () => {
          // The host can still commit. Keep the new view, but do not replay its reply as external.
          interrupted.add(requestId)
          pending.delete(requestId)
          reject(lifetime.reason)
        }
        lifetime.addEventListener('abort', abort, { once: true })
        interrupted.delete(requestId)
        pending.set(requestId, {
          onActivity,
          resolve: (r) => {
            lifetime.removeEventListener('abort', abort)
            resolve(r)
          },
          reject: (e) => {
            lifetime.removeEventListener('abort', abort)
            reject(e)
          },
        })
        port.postMessage({...envelope,clientRequestId:requestId})
      })
    }
  }
  function command(action: string, payload: Json = {}, signal?: AbortSignal) {
    return prepareCommand(action, payload)(signal)
  }
  function openModelSettings(signal:AbortSignal) {
    if (!msg.capabilities.inspector || signal.aborted || modelSettings) return Promise.resolve()
    const id=crypto.randomUUID()
    focus=document.activeElement instanceof HTMLElement ? document.activeElement : null
    return new Promise<void>(resolve=>{
      const finish=()=>{
        signal.removeEventListener('abort',finish)
        if (modelSettings?.id===id) modelSettings=undefined
        resolve()
      }
      modelSettings={id,finish}
      signal.addEventListener('abort',finish,{once:true})
      port.postMessage({type:'ui.inspector.configure',...scope(),requestId:id})
    })
  }
  const key = (e: KeyboardEvent) => {
    if (!msg.capabilities.inspector || !inspectorKey(e, /Mac/.test(navigator.platform))) return
    e.preventDefault()
    e.stopImmediatePropagation()
    focus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    port.postMessage({ type: 'ui.inspector.toggle', ...scope() })
  }
  window.addEventListener('keydown', key, true)
  window.addEventListener(
    'pagehide',
    () => {
      cancel()
      port.close()
      window.removeEventListener('keydown', key, true)
    },
    { once: true },
  )
  port.postMessage({ type: 'ready', ...scope(), ...(msg.capabilities.activity && { activity: true }) })
  return {
    hosted: true,
    entryIntent:msg.entryIntent,
    hostedFolio,
    openLauncher:()=>port.postMessage({...scope(),type:'ui.launcher'}),
    capabilities: msg.capabilities,
    command,
    prepareCommand,
    openModelSettings,
    onExternalReceipt(fn:(receipt:Receipt)=>void) {externalReceipts.add(fn);return ()=>externalReceipts.delete(fn)},
    onRetry(fn:(attempt:HostedRetry)=>void) {retries.add(fn);return ()=>retries.delete(fn)},
    retryFor(executionId?:string) {return executionId && recentRetry?.executionId===executionId ? recentRetry : undefined},
    get checkpointId() {return snapshot.checkpointId},
    onBackgroundError(fn: (id: string, error: HostedFailure) => void) {
      backgroundErrors.add(fn)
      if (lastBackgroundError) fn(lastBackgroundError.id, lastBackgroundError.error)
      return () => backgroundErrors.delete(fn)
    },
    get prologueSeen() {
      return view.prologueSeen
    },
    get chamber() {
      return view.chamber
    },
    get sessionEpoch() {
      return localEpoch
    },
    invalidateSession: () => cancel(),
    onSessionReset(fn: () => void) {
      resets.add(fn)
      return () => resets.delete(fn)
    },
    get: () => view.hud,
    subscribe(fn: Listener) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    newObservation: () => command('newObservation').then(() => true),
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
      return snapshot.checkpoints.length > 1 || snapshot.branches.length > 1 || view.prologueSeen
    },
    slots: [],
    config: { mode: 'hosted' },
    demoStart: true,
    corrupt: null,
  }
}
