const tableScene =
  '<beat speaker="inner"><text>我把浅杯推到桌边。</text></beat>' +
  '<beat speaker="lutie"><text>杯子里的亮点，也跟着过来了。</text><cue expr="curious"/></beat>' +
  '<choices>[{"label":"把杯子转一下","hint":"看光往哪里走"}]</choices>'

export const modelSamples = {
  gm: {
    openDining: {
      tool: 'run_writer',
      input: {
        presetId: 'opening',
        mode: 'opening',
        decision: 'opening',
        brief: {
          focus: '光',
          relatedStars: ['光', '水'],
          direction: '从桌边浅杯的反光开始。',
          tone: '好奇',
        },
      },
    },
    respondDining: {
      tool: 'run_writer',
      input: { presetId: 'continue', mode: 'continue', decision: 'continue', brief: null },
    },
    commit_scene_settlement: {
      tool: 'commit_scene_settlement',
      input: {title:'浅杯里的亮点',gmNote:'她注意到了杯里的光。',episodes:[
        {id:'cup',title:'桌边的浅杯',startTurn:1,endTurn:2,summary:'她发现杯里的亮点随杯子一起移动。',
          highlight:'杯子里的亮点，也跟着过来了。',deltas:[]},
      ]},
    },
    finishDiningSeason: { tool: 'advance_season', input: { nextSeasonMemo: '浅杯仍在餐桌上。' } },
  },
  writer: {
    opening: tableScene,
    continue: tableScene,
    whisper:
      '<lutie>我听到了。窗上的水纹还在动。</lutie><cue>{"expr":"curious","glow":"steady"}</cue>',
    close:
      '<beat speaker="lutie"><text>明天再来看它，好吗？</text></beat><snapshot>明天再来看它，好吗？</snapshot><journal>她把杯子留在原处。</journal>',
  },
}
