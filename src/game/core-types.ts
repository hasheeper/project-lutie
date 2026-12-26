import type { ActionTarget, AirMode, CurrentTurn, PlacedItem, RoomId, RunState, SliceLogEntry,
  SnapshotMemory } from './state.ts';
import type { Beat, Choice, SliceScript } from './providers.ts';
import type { Destination, Outing, OutingMode } from './outings.ts';

export type Id = string;
export type Points = Readonly<{ p: number; k: number; m: number }>;
export type Spectrum = Readonly<Points & { empty: number }>;
export type SoilGene = Readonly<{ boundary: number; attachment: number; self: number; horizon: number }>;
export type NurseryConstitution = 'balanced' | 'dense' | 'delicate';
export type NurseryTemperature = 19 | 20 | 21;
export type NurserySelection = Readonly<{
  version?: 2;
  temperature?: NurseryTemperature;
  substrate: Id; decorId: Id; sampleId: Id; firstGesture: Id;
  flow: number; lumen: number; skipped?: never;
}>;
export type NurseryTankRecord = NurserySelection | Readonly<{
  substrate: 'white'; decorId: null; sampleId: null; firstGesture: 'watch';
  flow: 0.5; lumen: 0.5; skipped: true; version?: never; temperature?: never;
}>;
export type NurseryEvidence = 'object' | 'sand' | 'water' | 'gesture' | 'light';
export type NurseryTrace = Readonly<{
  touched: boolean; absorbed: boolean; answered: boolean;
  lightReturn?: true; followed?: true;
}>;
export type FirstImpression = Readonly<{
  word: string;
  evidence: readonly NurseryEvidence[];
  trigger: NurseryEvidence;
}>;
export type NurseryOrigin = Readonly<{ trace: NurseryTrace; impression: FirstImpression }>;
export type NurseryMemory = NurseryOrigin & Readonly<{
  satelliteId: Id;
  reserve: number;
  echo?: 'player' | 'lutie';
  confirmedAt?: number;
}>;
export type NurseryConfig = Readonly<{
  origin?: NurseryOrigin;
  constitution?: NurseryConstitution;
  tank?: NurseryTankRecord;
  soilBias?: Partial<SoilGene>;
  bonusSatellites?: readonly Readonly<{ hostId: Id; name: string; points: Points }>[];
}>;
export type FruitId = 'boundary' | 'home' | 'identity' | 'freedom';
export type Place = 'pool' | 'office' | 'support' | 'living' | 'outing';
export type Frozen<T> = T extends object ? { readonly [K in keyof T]: Frozen<T[K]> } : T;

export type Star = Readonly<{
  id: Id; name: string; semanticKey: string;
  role: 'seed' | 'dynamic' | 'fruit';
  isInstinctBase: boolean; alive: boolean; bornSlice: number;
  intrinsic: Points; repeatCount: number; bodyShield?: number; frozenSlice?: number;
  yumaNote?: string; soilGene: SoilGene; place: Place; parentIds: readonly Id[];
}>;
export type Attachment = Readonly<{ kind: 'star'; starId: Id } | { kind: 'edge'; edgeId: Id }>;
export type Satellite = Readonly<{
  id: Id; name: string; semanticKey: string; attachment: Attachment;
  source: 'event' | 'emergence' | 'link' | 'distillation' | 'review' | 'old_dream';
  status: 'attached' | 'lost' | 'promoted'; contribution: Points; shield: number;
  promotedTo?: Id; originSlice?: number; evidenceTurn?: number;
  catalyst?: Readonly<{ targetId: Id; rooms: readonly RoomId[]; itemTags: readonly string[] }>;
}>;
export type Edge = Readonly<{
  id: Id; ends: readonly [Id, Id]; status: 'pending' | 'live' | 'split' | 'broken' | 'expired';
  createdSlice?: number;
  bornSlice?: number;
  confirmedFromPending?: true;
  satelliteId?: Id; bridgeZh?: string; bridgeEn?: string;
}>;
export type Concept = Readonly<{ name: string; points: Points }>;
export type Companion = Concept & Readonly<{ originSlice?: number; evidenceTurn?: number }>;
export type InsightCompanion = Concept & Readonly<{ evidenceTurn: number }>;
export type Loop = Readonly<{
  key: string; nodeIds: readonly Id[]; mean: number; minimum: number;
  effectiveDimensions: readonly number[];
}>;
export type Bud = Readonly<{
  id: Id; loopKey: string; parentIds: readonly Id[]; eventId: Id;
  fruitId?: FruitId; companions?: readonly Companion[];
  status: 'pending' | 'reserved' | 'crystallized';
  place: Place; soilGene: SoilGene; concept: Concept; theme: string;
}>;
export type WebV3 = Readonly<{
  nodes: Readonly<Record<Id, Star>>;
  satellites: Readonly<Record<Id, Satellite>>;
  edges: Readonly<Record<Id, Edge>>;
  buds: readonly Bud[];
  loopCooldowns: Readonly<Record<string, number>>;
  loopCooldownDimensions: Readonly<Record<string, readonly number[]>>;
  completedLoops: readonly string[];
  fruitMaturedAt: Readonly<Partial<Record<FruitId, number>>>;
  pendingReveal: readonly Id[];
  nextId: number;
}>;

export type DecayReport = Readonly<{
  slice: number;
  hitNodeIds: readonly Id[]; extinguishedNodeIds: readonly Id[];
  hitSatelliteIds: readonly Id[]; extinguishedSatelliteIds: readonly Id[];
  brokenEdgeIds: readonly Id[]; resetInstinctIds: readonly Id[];
  frozenNodeIds?: readonly Id[]; expiredNodeIds?: readonly Id[]; releasedNodeIds?: readonly Id[];
  guardedNodeIds?: readonly Id[]; awakenedNodeIds?: readonly Id[];
  protectedId?: Id; blockedId?: Id; automatic?: true;
}>;
// Missing on saves that were already in the ten tides before S2.
export type TidePlan = Readonly<{
  version: 2 | 3; defense: number; learned: number;
  lastReview?: { slice: number; nodeId: Id };
  protectedId?: Id; spent?: true;
}>;
export type WaningAnchor = Readonly<{
  nodeId: Id; kind: 'concept' | 'item'; itemId?: Id; boundSlice: number; indirect?: true;
}>;
export type Knot = Readonly<{
  nodeId: Id; slice: number; special?: true; core: boolean;
  outcome?: 'keep' | 'release' | 'expired'; resolvedSlice?: number;
}>;
export type Review = Readonly<{
  slice: number; nodeId: Id; added?: number; satelliteIds?: readonly Id[]; awakened?: true; replied?: true; kind: 'guard' | 'block_lethal' | 'repair_body' | 'grow_shield';
}>;
export type Core = Readonly<{
  id: Id; runIndex: number; name: string; isWild: boolean; isMind: boolean;
  soilGene: SoilGene; parentAnchors: readonly [string, string] | readonly [string, string, string];
  spectrum?: Spectrum;
  snapshot: Readonly<{ quote: string; memoryId?: Id; location?: SceneLocation }>;
  createdAt: number;
}>;
export type CradleSlot = Readonly<{
  coreId: Id; status: 'submerged' | 'ready_to_awaken' | 'awakened';
  usedAnchors: readonly string[]; awakenedNodeId?: Id;
}>;
export type ResearchFact = 'dried_out' | 'outing_strain' | 'cycle_7_decay';
export type InstrumentId = 'soundproof_carrier' | 'local_mist_seat' | 'ether_tuning_fork';
export type CanonStage = 'STILL_WATER' | 'LETTING_GO' | 'PRIVATE_GARDEN' | 'NORLENS' | 'FOG_SEA' | 'REVERSAL';
export type StageId = CanonStage | 'UNCLASSIFIED';
export type EndingIntent = 'none' | 'farewell' | 'keep' | 'release' | 'reverse';
export type FinaleChoice = Readonly<{ intent: EndingIntent; nodeIds: readonly Id[] }>;
export type StageSnapshot = Readonly<{ quote: string; source: 'observation' | 'fallback'; memoryId?: Id; location?: SceneLocation }>;
export type EndingBeat = Frozen<Omit<Beat, 'choices'>>;
export type WildStyle = 'A'|'B'|'C'|'D';
export type EndingPolicy = Readonly<{
  endingGenre?: 'monologue'|'montage'|'dialogue'; allowLutieSpeech?: boolean;
  tier?: CognitiveTier; wildStyle?: WildStyle; location?: SceneLocation;
}>;
export type EndingStageSheet = EndingPolicy & Readonly<{
  stageId: StageId; isWild: boolean; title: string;
  subtitleNode: Readonly<{ id: Id; name: string }> | null;
  visualTheme: string; toneGuardrail: string;
  keySnapshots: readonly StageSnapshot[];
  actions?:readonly string[]; caption?:string;
  fallbackBeats: readonly EndingBeat[];
}>;
export type SceneDecision = Readonly<{ afterBeat: number; index: number; label: string; custom?: true; knot?: 'keep' | 'release'; knotStage?: 'probe' | 'commit' }>;
export type RunChronicleEntry = Readonly<{
  index: number;
  keywords: readonly string[];
  story: string;
}>;
export type RunChronicleProposal = Readonly<{
  headline: string;
  entries: readonly RunChronicleEntry[];
}>;
export type RunChronicle = RunChronicleProposal & Readonly<{
  runIndex: number;
  endingTitle: string;
  personaLabel: string;
}>;
export type EndingRecord = Readonly<{
  runIndex: number; stage: EndingStageSheet; beats: readonly EndingBeat[];
  decisions?: readonly SceneDecision[]; snapshotQuote?: string; journal?: Frozen<NonNullable<SliceScript['journal']>>;
  gmNote?: string;
  runChronicle?: RunChronicle;
  heirlooms?: readonly { templateId: string; templateVersion: 2 }[];
  coreIds: readonly Id[]; completedAt: number;
}>;
export type EndingArchiveView = EndingRecord & Readonly<{ id?: Id; replaySummary?: true }>;
export type EventKind = 'fixed' | 'incident';
export type EventCue = Readonly<{ eventId: Id; room: RoomId; kind: EventKind; teaser: string }>;
export type Profile = Readonly<{
  cabinet: readonly Core[]; researchFacts: readonly ResearchFact[];
  canonArchive: Readonly<Record<CanonStage, readonly EndingRecord[]>>;
  wildArchive: readonly EndingRecord[];
  seenEventIds?: readonly Id[];
}>;

export type SceneTarget = ActionTarget | 'bud_insight' | 'core_reunion';
export type SceneLocation = Readonly<
  | { kind: 'window' }
  | { kind: 'room'; room: Exclude<RoomId, 'pool'> }
  | { kind: 'outing'; dest: Destination }
>;
export type SceneReplay = Readonly<{
  sceneId: Id; where: string;
  choice: Readonly<{ index: number; label: string }>;
  decisions?: readonly SceneDecision[];
  beats: readonly EndingBeat[];
}>;
export type Memory = Frozen<Omit<SnapshotMemory, 'room'> & {
  id: Id; room: SceneTarget; anchorKeys: readonly string[];
  location?: SceneLocation; replay?: SceneReplay; gmNote?: string;
}>;
type JsonValue = null | boolean | number | string | readonly JsonValue[] | SceneBrief;
export type SceneBrief = Readonly<{ [key: string]: JsonValue }>;
export type CognitiveTier = 0 | 1 | 2 | 3;
export type PersonaArchetype = 'none' | 'candid' | 'clingy';
export type PersonaSignal = Exclude<PersonaArchetype, 'none'>;
export type PersonaState = Readonly<{
  archetype: PersonaArchetype;
  pendingCandidate?: PersonaSignal;
  updatedAtSlice?: number;
}>;
// The three selectors identify the same example pack throughout a scene, including restore.
export type SceneVoice = Readonly<{
  tier: CognitiveTier;
  waning: boolean;
  archetype: PersonaArchetype;
}>;
export type UnresolvedLoad = Readonly<{
  id: Id; source: 'waning_knot' | 'first_solo' | 'first_carry' | 'thirst' | 'overload' | 'life_shock' | 'incident';
  label: string; weight: number; anchorNodeId?: Id; reliefHint: string; createdSlice: number;
}>;
export type LoadPlan = Readonly<{
  sample?: { source: 'bay' | 'tide'; available: number };
  tuning?: { flow: number; remainder: number };
  floating: number; digestion: number; stimulus: number; multiplier: number; seasonal: number; reliefCap?: number;
  capacityScale?: number; reliefFactor?: number;
}>;
export type SceneTurn = Frozen<Omit<CurrentTurn, 'target' | 'script'> & {
  target: SceneTarget; script: SliceScript | null;
  rules?: 'narrative';
  voice?: SceneVoice;
  loadPlan?: LoadPlan;
  choicePressure?: number;
  choiceSatellite?: ChoiceResolution['satellite'];
  interactionSurge?: number;
  choiceAdjustment?: number;
  eventId?: Id;
  closingDecisionId?: Id;
  anchor?: WaningAnchor;
  presentedItemId?: Id | null;
  externalScript?: boolean;
  decisions?: readonly SceneDecision[];
  // Absent on legacy immediate branches. Null while a staged close awaits its settlement.
  settlement?: SceneSettlement | null;
  journalRequested?: true;
  seasonEndRequested?: true;
  finale?: EndingPolicy & { choice: FinaleChoice; policyVersion?: 2|3; createdAt: number; location: SceneLocation; visualTheme: string };
  growthQuota?: { added: number; promoted: boolean };
  specialLocation?: Exclude<SceneLocation, {kind:'outing'}>;
  special?: { kind: 'bud'; budId: Id } | { kind: 'reunion'; coreId: Id };
  resonance?: { coreId: Id; anchor: string; nodeId: Id };
}> & Readonly<{ sceneBrief?: SceneBrief }>;
export type BrewingEntry = Readonly<{ id: Id; nodeIds: readonly Id[]; note: string }>;
export type WhisperEntry = Readonly<{
  source: 'player' | 'anchor_guard' | 'season' | 'hover_glass' | 'outing_return' | 'after_scene';
  input: string;
  reply: string;
}>;
export type ProactiveGreetSlots = Readonly<{ slice: number; pre?: boolean; post?: boolean; outing?: boolean }>;
export type ChoicePick = number | Readonly<{ kind: 'custom'; text: string }>;
export type ChoiceResolution = Frozen<{
  then: Beat[]; close: Beat[]; snapshotQuote: string; journal: { entry: string | string[] };
  nodeId?: Id;
  pressureDelta?: number; satellite?: { nodeId: Id; concept: Concept };
  outingItem?: Pick<PlacedItem, 'name' | 'kind' | 'room' | 'tags'>;
  fixedChoice?: number;
}>;
export type SatelliteProposal = Readonly<{ nodeId: Id; concept: Concept }>;
export type LinkProposal = Readonly<{ from: Id; to: Id; bridgeZh: string; points?: Points }>;
type SettlementGrowth = Readonly<{
  reinforce?: readonly Id[];
  satellites?: readonly SatelliteProposal[];
  links?: readonly LinkProposal[];
}>;
export type SceneEpisode = SettlementGrowth & Readonly<{
  sourceEpisodeId: string; title: string; startTurn: number; endTurn: number;
  summary: string; digest: string; quote: string; touch: readonly string[];
  recognizedItemId?: Id;
}>;
export type PromiseChange = Readonly<{
  id?:Id; turn:number; speaker:'player'|'lutie'|'yuma'; quote:string;
  status:'open'|'echoed'|'fulfilled'|'cancelled'; keywords:readonly string[];
}>;
export type PromiseProof = Readonly<{
  memoryId:Id; slice:number; turn:number; beat?:number;
  origin:'player_input'|'player_option'|'character_wish'|'writer_dialogue';
  status:PromiseChange['status'];
}>;
export type Commitment = Readonly<{
  id:Id; kind:'promise'|'wish'; summary:string; keywords:readonly string[];
  status:PromiseChange['status']; evidence:readonly PromiseProof[]; previousId?:Id;
}>;
export type SceneItem = Readonly<{
  name: string; kind: PlacedItem['kind']; room?: RoomId; sensory: string;
  originLabel: string; linkedStar: Id; iconHint?: string; evidenceTurn: number;
}>;
export type SceneSettlement = SettlementGrowth & Pick<ChoiceResolution, 'nodeId' | 'pressureDelta' | 'satellite'> &
  Readonly<{ gmNote?: string; runChronicle?: RunChronicleProposal; hydDelta?: number; resolveLoadIds?: readonly Id[];
    flagAcuteLoad?: { eventId: Id; evidenceTurn: number; unsettled: true };
    knotDecision?: { choice:'keep'|'release'; turn:number; quote:string };
    newItem?: SceneItem;
    insightCompanions?: readonly InsightCompanion[];
    recognizedItemId?: Id; episodes?: readonly SceneEpisode[]; promises?:readonly PromiseChange[] }>;
export type SceneResponse = Frozen<
  | { kind: 'continue'; afterBeat: number; beats: SliceScript['beats']; suggestClose?: boolean }
  | { kind: 'close'; afterBeat: number; beats: EndingBeat[]; snapshotQuote: string;
      journal: NonNullable<SliceScript['journal']>; settlement?: SceneSettlement | null }
>;
export type BudProposal = Readonly<{ parentIds: readonly Id[]; concept: Concept; theme: string; companions?: readonly Companion[] }>;
export type SeasonSettlement = SettlementGrowth & Frozen<{
  inspirationDelta?: 0 | 1;
  waningKnot?: Id;
  personaSignal?: PersonaSignal;
  growth?: GrowthProposal[]; bud?: BudProposal;
  rename?: { satelliteId: Id; name: string }[];
  notes?: { nodeId: Id; text: string }[];
  reunion?: { coreId: Id; ready: boolean } | null;
  brewingPool?: BrewingEntry[]; nextSeasonMemo?: string; directorSeeds?: readonly string[];
}>;
export type RunV3 = Frozen<Omit<RunState,
  'version' | 'web' | 'turn' | 'snapshots' | 'history'> & {
  constitution?: NurseryConstitution;
  nurseryTank?: NurseryTankRecord;
  nurseryMemory?: NurseryMemory;
  tuningRemainders?: { hydration: number; stimulus: number };
  brewingPool?: readonly BrewingEntry[]; nextSeasonMemo?: string; directorSeeds?: readonly string[]; whispersThisSlice?: readonly WhisperEntry[];
  persona: PersonaState;
  firstSolo: 'unseen' | 'pending' | 'completed';
  unresolvedLoads: readonly UnresolvedLoad[];
  airTransitions?: readonly AirMode[];
  proactiveGreetSlice?: number;
  proactiveGreetSlots?: ProactiveGreetSlots;
  companionship?: number;
  inspirationCarried: number; inspirationBonus: number;
  runIndex: number; web: WebV3;
  snapshots: readonly Memory[];
  promises?:readonly Commitment[];
  history: readonly (Omit<SliceLogEntry, 'room'> & { id?: Id; room: SceneTarget; anchor?: WaningAnchor; presentedItemId?: Id | null; eventId?: Id; focusedItemId?: Id })[];
  recognitions?: readonly { templateId: Id; itemId: Id; memoryId: Id; floorId?: Id; eventId?: Id }[];
  cradle: readonly CradleSlot[];
  research: { eligible: readonly InstrumentId[]; claimed: readonly InstrumentId[] };
  waningAnchors?: readonly WaningAnchor[];
  knots?: readonly Knot[];
  waningReliefStacks?: number;
  indirectFruitUsed?: true;
  tides?: TidePlan;
  review: Review | null; lastDecay: DecayReport | null; lastLoopReviewSlice?: number;
  activeEventCue?: EventCue;
  seenIncidentIds?: readonly Id[];
  seenRunEventIds?: readonly Id[];
  lastEventSlice?: Readonly<{ fixed?: number; incident?: number }>;
  ending: EndingRecord | null;
}> & Readonly<{
  turn: SceneTurn | null;
  pendingEnding?: EndingPolicy & Readonly<{ choice: FinaleChoice; policyVersion?: 2|3; createdAt: number; sceneBrief?: SceneBrief }>;
}>;
export type GameV3 = Readonly<{ version: 3; run: RunV3; profile: Profile }>;

export type Reading<T extends string> = Readonly<{ kind: T; label: string }>;
export type Fullness = 'hollow' | 'filling' | 'full';
export type Texture = 'perception' | 'knowledge' | 'blended' | 'triple' | 'mind' | 'latent_mind' | 'unformed';
export type Stability = 'flickering' | 'steady' | 'rooted';
export type Membrane = 'none' | 'brewing' | 'ready';
export type StarView = Readonly<Pick<Star, 'id' | 'name' | 'role' | 'alive' | 'frozenSlice' | 'bodyShield' | 'isInstinctBase' | 'parentIds' | 'yumaNote'> & {
  isMind: boolean; spectrum: Spectrum; halo: 1 | 2 | 3; satelliteIds: readonly Id[];
  fullness: Reading<Fullness>; texture: Reading<Texture>; stability: Reading<Stability>;
}>;
export type LoopView = Readonly<Pick<Loop, 'key' | 'nodeIds'> & {
  membrane: Membrane; sleeping: boolean; budId?: Id;
}>;
export type Action = Readonly<{ kind: 'room'; room: RoomId; itemId?: Id; anchorNodeId?: Id; confirmedNodeId?: Id }
  | { kind: 'outing'; dest: Destination; mode: OutingMode }>;
export type Impact = Readonly<{
  constitutionHint?: string;
  sampleHint?: string;
  hydration: Reading<'gain' | 'still' | 'cost'>; pressure: Reading<'gain' | 'still' | 'cost'>;
  hydrationFill: number; pressureFill: number;
  hydrationMagnitude: 0 | 1 | 2 | 3; pressureMagnitude: 0 | 1 | 2 | 3;
  risk?: 'critical' | 'overload' | 'both';
}>;
export type TideTarget = Readonly<{
  id:Id; name:string; shield:number; attached:number; risk:number; willFade:boolean; frozen:boolean; anchored:boolean;
  guarded:boolean; knot:boolean; changes:readonly string[];
}>;
export type WaningView = Readonly<{
  targets:readonly TideTarget[]; items:readonly {itemId:Id;nodeId?:Id;indirect?:true;reason?:string}[];
  slice:number; canAct:boolean; guardUsed:boolean; stacks:number; pending?:Id; silent:boolean;
}>;
export type RunView = Readonly<{
  tuningRemainders?: RunV3['tuningRemainders'];
  constitution?: NurseryConstitution;
  nurseryTank?: NurseryTankRecord;
  nurseryDecorIds?: readonly Id[];
  waning?: WaningView;
  runIndex: number; slice: number; cycle: number; phase: RunV3['phase']; air: AirMode; inspiration: number;
  brief: Readonly<{ title: string; note: string }>;
  vitals: Readonly<{
    hydration: Reading<'critical' | 'parched' | 'steady' | 'brim'>;
    pressure: Reading<'calm' | 'lively' | 'strained' | 'overload'>;
    hydrationFill: number; pressureFill: number;
  }>;
  scene: Readonly<{
    id: Id; where: string; beat: number; choice: number | null; beats: readonly EndingBeat[];
    decisions: readonly SceneDecision[];
    ending?:EndingPolicy & {keySnapshots:readonly StageSnapshot[]};
    knot?: Readonly<{ nodeId: Id; name: string; special?: true }>;
    target: SceneTarget; location: SceneLocation; outing: Readonly<Outing> | null;
    choices: readonly Readonly<{ index: number; label: string; hint: string; knot?: Choice['knot']; knotStage?: Choice['knotStage']; tendency?: Choice['tendency']; think?: Choice['think']; impact: Impact }>[];
  }> | null;
  nodes: readonly StarView[];
  unresolvedLoads: readonly UnresolvedLoad[];
  satellites: readonly Pick<Satellite, 'id' | 'name' | 'status' | 'source' | 'attachment' | 'promotedTo' | 'originSlice' | 'evidenceTurn'>[];
  edges: readonly Edge[];
  brewingPool?: readonly BrewingEntry[]; loops: readonly LoopView[];
  buds: readonly Readonly<Pick<Bud, 'id' | 'parentIds' | 'status' | 'fruitId'> & { title: string; location: SceneLocation; available: boolean }>[];
  decay: Omit<DecayReport, 'slice'> | null;
  lastDecay: DecayReport | null;
  reviewAvailable: boolean;
  memories: readonly Readonly<Pick<Memory, 'id' | 'slice' | 'nodeId' | 'room' | 'quote'> & {
    cycle: number; location: SceneLocation | null; outing: Readonly<Outing> | null; replay: SceneReplay | null;
    replaySummary?: { where: string; sceneId: string; label: string };
  }>[];
  metaUnlocked: boolean;
  snapshotCount: number; items: Frozen<RunState['items']>;
  cabinet: readonly Pick<Core, 'id' | 'name' | 'runIndex' | 'isMind' | 'isWild' | 'parentAnchors' | 'spectrum' | 'snapshot'>[];
  cradle: readonly Readonly<Pick<CradleSlot, 'coreId' | 'status' | 'awakenedNodeId'> & { name: string; location: SceneLocation; reunionAvailable: boolean; litAnchorNodeIds: readonly Id[]; usedAnchorCount: number }>[];
  canonArchive: Readonly<Record<CanonStage, readonly EndingArchiveView[]>>;
  wildArchive: readonly EndingArchiveView[];
  instruments: readonly Readonly<{ id: InstrumentId; name: string; canClaim: boolean; claimed: boolean }>[];
  finale: Readonly<{
    intents: readonly EndingIntent[];
    natural?: { title:string; stageId:StageId; caption?:string };
    candidates: readonly Readonly<{ id: Id; name: string; isWild: boolean; isMind: boolean; echo?:boolean; spectrum?:Spectrum }>[];
    ending: EndingRecord | null;
  }> | null;
}>;

export type AnimationEvent =
  | Readonly<{ type: 'graph_changed'; bornNodeIds: readonly Id[]; bornSatelliteIds: readonly Id[];
      addedEdgeIds: readonly Id[]; lostSatelliteIds: readonly Id[]; removedEdgeIds: readonly Id[];
      promotions: readonly Readonly<{ satelliteId: Id; nodeId: Id }>[] }>
  | Readonly<{ type: 'bud_ready'; ids: readonly Id[] }>
  | Readonly<{ type: 'decay_applied'; outcome: DecayReport }>
  | Readonly<{ type: 'core_resonance'; coreId: Id; kind: 'deja_vu' | 'awakened' }>
  | Readonly<{ type: 'ending_ready'; stageId: StageId }>;

export type GrowthProposal = Readonly<
  { kind: 'reinforce'; nodeId: Id }
  | ({ kind: 'add_satellite' } & SatelliteProposal)
  | ({ kind: 'add_link' } & LinkProposal)
  | { kind: 'promote'; satelliteId: Id; concept: Concept; bridgeZh?: string; companions?: readonly Concept[] }
>;
export type GrowthContext = Readonly<{
  slice: number; cycle: number; place: Place; script: Frozen<SliceScript>; branch: number;
  focus: readonly StarView[]; satellites: readonly Satellite[];
}>;
export type LoopContext = Readonly<{ place: Place; candidates: readonly Loop[]; nodes: readonly StarView[] }>;
export type LoopVerdict = Readonly<
  { key: string; kind: 'PASS' }
  | { key: string; kind: 'EMERGE'; concept: Concept; theme: string }
>;

export interface LoopJudge {
  judge(input: LoopContext): Promise<readonly LoopVerdict[]>;
}
export interface EvolutionEngine {
  propose(input: GrowthContext): Promise<readonly GrowthProposal[]>;
}
export interface EndingRenderer {
  render(sheet: EndingStageSheet): Promise<readonly EndingBeat[]>;
}
