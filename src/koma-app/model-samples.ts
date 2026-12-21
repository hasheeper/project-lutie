const roomScene =
  '<beat speaker="inner"><text>我向露缇伸出手。</text></beat>' +
  '<beat speaker="lutie"><text>亮点，也跟着过来了。</text><lutie_cue expr="curious"/></beat>' +
  '<choices>[{"label":"翻过手掌","hint":"看光往哪里走"}]</choices>'

const opening = {
  tool: 'run_writer',
  input: {
    presetId: 'opening',
    mode: 'opening',
    decision: 'opening',
    brief: {
      writersRoom: {
        rejectedDraft: '平庸初稿：隔窗静看反光发呆。太淡无互动抓手，毙掉。',
        privateHook: '用掌心带动窗外反光移动，让露缇主动追光试探。',
        twoSides: '露缇好奇亮点为何跟着手走；Yuma 顺势偏转手腕看她反应。',
      },
      focus: '光',
      relatedStars: ['光', '水'],
      direction: '从手边的反光开始。',
      tone: '好奇',
    },
  },
}

const whisperSample =
  '<lutie>我听到了。窗上的水纹还在动。</lutie><lutie_cue>{"expr":"curious","glow":"steady"}</lutie_cue>'

export const modelSamples = {
  gm: {
    openScene: opening,
    openEnding: opening,
    closeScene: {
      tool: 'run_writer',
      input: { presetId: 'close', mode: 'close', decision: 'close', brief: null },
    },
    respondScene: {
      tool: 'run_writer',
      input: { presetId: 'continue', mode: 'continue', decision: 'continue', brief: null },
    },
    commit_scene_settlement: {
      tool: 'commit_scene_settlement',
      input: {title:'手边的亮点',gmNote:'她注意到了手边的光。',episodes:[
        {id:'light',title:'掌心的光',startTurn:1,endTurn:2,summary:'她发现亮点随手一起移动。',
          highlight:'亮点，也跟着过来了。',deltas:[]},
      ]},
    },
    finishSceneSeason: { tool: 'advance_season', input: { nextSeasonMemo: '她记住了手边的光。' } },
  },
  writer: {
    fast: '<review_word>余温</review_word>',
    opening: roomScene,
    continue: roomScene,
    whisper: whisperSample,
    whisper_writer: whisperSample,
    close:
      '<beat speaker="lutie"><text>明天再来看它，好吗？</text></beat><snapshot>明天再来看它，好吗？</snapshot><journal>她向我挥了挥手。</journal>',
  },
}
