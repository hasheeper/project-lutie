import type { GameV3, RunV3, SceneReplay } from './core-types.ts';
import type { AuthoredScript, Choice } from './providers.ts';
import { FIRST_MEETING, familiarSense } from './nursery-memory.ts';

const places: Record<string, [string, string]> = {
  bay: ['水纹从哪边回来', '一圈水纹从池壁折回来。露缇把手停在半路，等水纹碰了一下指尖，才向前伸。'],
  shoal: ['空出来的一小块', '斜照进来的光贴在露缇肩头。她往旁边让了让，空出一小块亮亮的水面。'],
  well: ['慢一点的影子', '水面暗下来，露缇胸口却又亮了一下。她看看水里的影子，又低头看自己。'],
  tide: ['窗外第三点光', '两点光顺着浪影游过窗框。第三点慢了些，露缇借着回流追过去，正好停在我面前。'],
};

type Gesture = {
  teaser: string;
  followUp: string;
  opening: string;
  again: string;
  choices: [string, string, string, string];
  repeated: [string, string, string, string];
  voice: [string, string];
  signal: RegExp;
};
const gestures: Record<string, Gesture> = {
  knock: {
    followUp: '她把两声轻响换成了一长一短。',
    teaser: '只响了一声，她就抬起了手。', opening: '我在玻璃上轻敲一下。她抬起手，指尖悬在那一小块玻璃前。',
    again: '这回轮到她先敲了。两根手指一前一后，在玻璃上敲出一长一短。',
    choices: ['补上第二声', '我又敲了一下。她的指尖落在同一个地方，两颗小泡从手边冒了出来。', '等她来敲', '我没动。隔了一小会儿，玻璃里面传来很轻的一声。她把手指留在了那里。'],
    repeated: ['照着她的节奏敲', '她把耳侧贴近玻璃，等那一长一短走完。', '把长短换个顺序', '这次她抢先敲了短的那一下，自己先笑起来。'],
    voice: ['……这下，正好两声。', '换我。你听好哦。'],
    signal: /敲|叩|第二声|两下/,
  },
  palm: {
    followUp: '掌影沿着窗框往旁边挪了挪。',
    teaser: '一只小手先摊在了玻璃上。', opening: '我还没伸手，她就先把手掌摊在玻璃上。五根手指，一根一根地张开。',
    again: '她把手放回刚才我们贴过的地方，侧过身，把掌影轻轻拖向窗沿。',
    choices: ['把掌心贴过去', '她的指尖挨个对上我的，最短的那根还差一点。', '慢慢移开手', '我的手退开半寸，她也跟了半寸。最后只剩小指尖还贴在一起。'],
    repeated: ['跟到窗沿', '两片影子一路贴着，到了窗角才分开。', '让她带路', '她绕过一抹光，回头看我的手有没有跟来。'],
    voice: ['我的手……还差一点点。', '还跟得上吗？'],
    signal: /掌|贴手|指尖|摊开/,
  },
  lamp: {
    followUp: '她想把光从手背滚到指尖。',
    teaser: '她在试探那一线暖光。', opening: '我把灯拧暖了些。她伸出一根手指，试着碰了碰光的边缘。',
    again: '她又找到了那一小片暖光。手腕一转，光就从手背滚到了指尖。',
    choices: ['把光斑挪近', '亮边靠过去，她的手心也跟着翻过来，接住那一点暖。', '让光停在原处', '灯没动。她慢慢伸出手，把一根手指浸进了亮处。'],
    repeated: ['把光分成两片', '她一手接住一片，合起来时，两片又连上了。', '留一条窄窄的光', '她用手腕截住那条光，像戴了一圈亮亮的线。'],
    voice: ['暖暖的。这里也是。', '你看，光会跑。'],
    signal: /灯|光斑|暖光|亮边/,
  },
  watch: {
    followUp: '窗角漏出了一线发亮的伞缘。',
    teaser: '等水静下来，她会先探出头吗？', opening: '我放下手，安静地坐着。过了一会儿，窗角先露出一点伞缘，又露出两只眼睛。',
    again: '她忽然缩到窗框后面，只留下一小截发亮的伞缘。',
    choices: ['靠近一点', '我往前挪了挪。她也探出头，和我隔着玻璃对望。', '留给她一点时间', '水静了好一会儿。她自己游了出来，把下巴轻轻搁在窗沿。'],
    repeated: ['从另一侧看她', '我们在窗角撞了个正着。', '等她露面', '她从另一边绕出来，偷偷看了我一眼。'],
    voice: ['我出来啦。', '这次……你先看到我？'],
    signal: /安静|探出|等她|静静|停下/,
  },
};

export function meetingCue(run: RunV3) {
  const tank = run.nurseryTank!;
  const [title] = places[tank.sampleId!];
  const gesture = gestures[tank.firstGesture];
  return { eventId: FIRST_MEETING, kind: 'fixed', room: 'pool',
    teaser: title + ' · ' + (run.nurseryMemory?.echo ? gesture.followUp : gesture.teaser) } as const;
}

// Only an echo that can actually happen at the window may attest to the
// object's sensation. The prop itself stays in its own room.
const echoes: Record<string, { gesture: string; reaction: string; evidence: RegExp }> = {
  'music-box': { gesture: 'knock', reaction: '声音停了。她的指尖还跟着余颤点了几下，一下比一下慢。', evidence: /一下比一下慢|越来越慢|渐慢|慢慢停/ },
  ring: { gesture: 'knock', reaction: '一圈低颤沿着玻璃散开，她把耳侧贴在了那一圈上。', evidence: /低颤|嗡嗡|低低的颤/ },
  pebble: { gesture: 'palm', reaction: '水珠从圆圆的指腹底下滑走。她追着又抹了一圈。', evidence: /滑走|滑开|滑溜/ },
  shard: { gesture: 'lamp', reaction: '亮光在波纹上碎成了好几片。她摊开手，想把它们一起拢住。', evidence: /碎成|碎光|碎亮/ },
  'lamp-prism': { gesture: 'lamp', reaction: '水里散开几圈彩晕，她的手指跟着换了个方向。', evidence: /彩晕|彩色|七彩/ },
  'magnifying-glass': { gesture: 'lamp', reaction: '光聚成了一个小点。她碰了一下，搓了搓发暖的指尖。', evidence: /聚成|聚拢|小亮点/ },
  'glass-float': { gesture: 'palm', reaction: '她把掌心往下压，松手时指尖跟着水弹了回来。', evidence: /弹了回来|往上顶/ },
  'moisture-blanket': { gesture: 'palm', reaction: '掌影移开了，软软的膜上还挂着一层水。', evidence: /挂着一层水|挂水/ },
  'ocean-shell': { gesture: 'knock', reaction: '低低的潮声从远处绕回来。她把耳侧转向那边。', evidence: /低低的潮声|远处绕回/ },
  'sound-box': { gesture: 'knock', reaction: '最后一点低鸣拖得很长，她的手指也慢慢放平了。', evidence: /低鸣|长长的响/ },
  'nacre-shell': { gesture: 'lamp', reaction: '她转了转手腕，冷亮的光沿着弧面流过去。', evidence: /冷亮|流光/ },
};

function resonance(run: RunV3) {
  const memory = run.nurseryMemory!;
  const tank = run.nurseryTank!;
  if (!familiarSense(run)) return;
  switch (memory.impression.trigger) {
    case 'object': {
      const echo = echoes[tank.decorId!];
      if (echo?.gesture === tank.firstGesture) return echo;
      break;
    }
    case 'sand':
      if (tank.substrate === 'white' && tank.firstGesture === 'palm')
        return { reaction: '她把手放低，让那片软软的掌影从下面托住自己。' };
      if (tank.substrate === 'basalt' && tank.sampleId === 'bay')
        return { reaction: '水纹再次折回时，她先缩了缩指尖，等它轻轻弹开。' };
      if (tank.substrate === 'ether' && tank.firstGesture === 'lamp')
        return { reaction: '她收住胸口的光，低头去看水底那点晚了一拍的亮。' };
      break;
    case 'water':
      return { reaction: waterReactions[tank.sampleId!] };
    case 'light':
      if (tank.firstGesture === 'lamp' && memory.trace.lightReturn)
        return { reaction: '我把亮边移开。她从阴影里探出头，碰了碰那点柔光。' };
      break;
    case 'gesture':
      if (memory.trace.followed) return { reaction: '我把掌心往旁边挪，她的手紧跟着滑过来。' };
      return { reaction: memory.trace.answered ? '她又停了一会儿，像是在等我也回她一下。' : '她把刚才的动作偷偷又试了一次。' };
  }
}

const waterReactions: Record<string, string> = {
  bay: '水纹绕过手背，她的肩膀也跟着慢慢松下来。',
  shoal: '她把肩头往亮处再送近一点，直到那层暖光贴满半边身子。',
  well: '她低头数着，等胸口那一点微光又亮了一回，才抬头看我。',
  tide: '又一股水托了过来。她收了下伞，正好借着这股力游到窗边。',
};

function meeting(run: RunV3) {
  const tank = run.nurseryTank!;
  const [title, setting] = places[tank.sampleId!];
  const gesture = gestures[tank.firstGesture];
  const echoed = run.nurseryMemory!.echo;
  const rhythm = tank.temperature === 19 ? '她先往回缩了一点，等了一拍，又悄悄探出来。'
    : tank.temperature === 21 ? '她在原处多停了好一会儿，才慢慢松开。' : '';
  const opening = (echoed ? gesture.again : gesture.opening) + rhythm;
  const options = echoed ? gesture.repeated : gesture.choices;
  const sense = resonance(run)?.reaction;
  const voice = gesture.voice[echoed ? 1 : 0];
  return { title, setting, opening, options, sense, voice };
}

export function meetingPremise(run: RunV3) {
  const { title, setting, opening, options, sense } = meeting(run);
  return [title, setting, opening, sense && '玩家回应后，可以接上这个动作。' + sense,
    '把动作停在她回应的一刻，让我可以选择「' + options[0] + '」或「' + options[2] + '」，也可以有别的回应。'].filter(Boolean).join('\n');
}

export function meetingScript(run: RunV3): AuthoredScript {
  const { title, setting, opening, options, sense, voice } = meeting(run);
  const glass = run.nurseryTank!.firstGesture === 'palm' || run.nurseryTank!.firstGesture === 'knock';
  function choice(id: string, label: string, text: string): Choice {
    return { id, label, nodeId: 'water', effects: [], hint: '', snapshotQuote: text,
      then: [{ speaker: 'inner', text, glassTouch: glass },
        { speaker: 'lutie', text: voice, expression: 'happy', glow: 'warm', glassTouch: glass }] };
  }
  return {
    id: FIRST_MEETING, where: title,
    beats: [
      { speaker: 'inner', text: setting, expression: 'curious', body: 'peek' },
      { speaker: 'inner', text: opening, glassTouch: glass, choices: [
        choice('answer', options[0], options[1]), choice('wait', options[2], options[3]),
      ] },
    ],
    close: [{ speaker: 'inner', text: sense ?? '水光慢慢从她的指尖滑了下去。', glassTouch: false }],
    journal: { entry: setting },
  };
}

export function canAnswerWindow(run: RunV3) {
  return !!run.nurseryMemory && !run.nurseryMemory.echo && run.slice <= 14 &&
    (run.phase === 'brief' || run.phase === 'choose') && !run.turn && run.firstSolo !== 'pending' &&
    !run.seenRunEventIds?.includes(FIRST_MEETING);
}

export function answerWindow(game: GameV3, gesture: string, echo: 'player' | 'lutie'): GameV3 {
  const { run } = game;
  if (!canAnswerWindow(run) || gesture !== run.nurseryTank?.firstGesture) return game;
  if ((gesture === 'watch' && echo !== 'lutie') || (gesture !== 'watch' && gesture !== 'knock' && echo !== 'player')) return game;
  const answered = { ...run, nurseryMemory: { ...run.nurseryMemory!, echo } };
  if (answered.activeEventCue?.eventId === FIRST_MEETING) answered.activeEventCue = meetingCue(answered);
  return { ...game, run: answered };
}

// A preview, an unrelated room and an unplayed option cannot attest to an encounter.
export function rememberEncounter(game: GameV3, replay: SceneReplay, memoryId: string): GameV3 {
  const { run } = game;
  const memory = run.nurseryMemory;
  if (!memory || run.cycle >= 7) return game;
  const item = run.items.find(i => i.source === 'nursery');
  const recognized = item && run.recognitions?.some(r => r.itemId === item.id && r.memoryId === memoryId);
  if (run.turn?.eventId !== FIRST_MEETING) {
    if (!recognized || memory.confirmedAt) return game;
    return { ...game, run: { ...run, nurseryMemory: { ...memory, confirmedAt: run.slice } } };
  }
  const gesture = gestures[run.nurseryTank!.firstGesture];
  const decision = replay.decisions?.[0];
  if (!decision) return game;
  const before = replay.beats.slice(0, decision.afterBeat + 1).map(b => b.text).join('');
  const after = replay.beats.slice(decision.afterBeat + 1);
  const response = after.map(b => b.text).join('');
  const authored = !run.turn.externalScript && replay.sceneId === FIRST_MEETING;
  const branch = run.turn.script?.beats.at(-1)?.choices?.[decision.index]?.id;
  const performed = authored ? branch === 'answer' || branch === 'wait'
    : gesture.signal.test(before + decision.label) && after.some(b => b.speaker === 'lutie' || /她|露缇/.test(b.text));
  if (!performed) return game;
  const player = authored ? branch === 'answer' : /补上|贴过去|挪近|靠近|我来敲/.test(decision.label);
  const echo = memory.echo ?? (player ? 'player' : 'lutie');
  const sense = resonance(run);
  const confirmed = sense && 'evidence' in sense && sense.evidence.test(response);
  return { ...game, run: { ...run, nurseryMemory: {
    ...memory, echo, ...(confirmed && { confirmedAt: run.slice }),
  } } };
}
