// Single-file self-contained ES Module (no external imports)
// The face selects art independently of the continuous jellyfish propulsion cycle.
function expression(eye, brow, mouth, blush, strain, motion, symbol = '', warmth = 1) {
  return { eye, brow, mouth, blush, strain, motion, symbol, warmth }
}
const EXPRESSIONS = {
  calm: expression('live', 'live', 'default', 0, 0, 'drift'),
  happy: expression('happy', 'happy', 'smile_open', .45, 0, 'bloom', 'note'),
  sparkle: expression('sparkle', 'raised', 'small_o', .28, 0, 'bloom', 'star'),
  curious: expression('live', 'question', 'small_o', .08, 0, 'bloom', 'question'),
  squeeze: expression('squeeze', 'squeeze', 'cat_w', .65, 0, 'bloom', 'heart'),
  yummy: expression('wet', 'soft_droop', 'yummy', .52, 0, 'bloom', 'gold'),
  puzzled: expression('worried', 'worried', 'pout', 0, .12, 'drift', 'dots'),
  dizzy: expression('dizzy', 'dizzy', 'wavy', .18, .15, 'drift', 'spiral'),
  shock: expression('shock', 'high', 'gasp_o', .10, 0, 'bloom', 'exclaim'),
  teary: expression('teary', 'sad', 'sad', .22, .32, 'deep', 'tear'),
  drowsy: expression('drowsy', 'drowsy', 'drowsy_o', .05, .08, 'deep', 'bubble'),
  blank: expression('blank', 'flat', 'flat', 0, .18, 'deep'),
  overload: expression('blank', 'sad', 'flat', 0, .68, 'strained', 'stress', .12),
  pout: expression('live', 'serious', 'pout_puff', .30, 0, 'bloom', 'puff', .30),
  deadpan: expression('jitome_flat', 'flat', 'flat', 0, 0, 'drift', '', .85),
  serious: expression('live', 'serious', 'flat', 0, 0, 'drift', '', .85),
  weary: expression('drowsy', 'sad', 'flat', 0, .24, 'deep', 'sigh', .25),
  closed: expression('happy', 'live', 'smile_soft', .20, 0, 'deep'),
  shy: expression('live', 'worried', 'awawa', .90, 0, 'bloom', 'fluster', .10),
  wink: expression('live', 'raised', 'laugh_soft', .26, 0, 'bloom', 'glint', .40),
  humble: expression('live', 'soft_droop', 'smile_soft', .28, 0, 'drift', 'ripple', .36),
  sheepish: expression('live', 'worried', 'wavy', .33, .08, 'drift', 'sweat', .38),
  stunned: expression('comic_circle', 'high', 'flat', 0, 0, 'bloom', 'exclaim'),
  cry_panic: expression('squeeze_cry', 'sad', 'panic_open', .16, .18, 'strained', 'splash'),
}
// Historical pose fixtures remain addressable by old recordings, outside the Live palette.
const PALETTE = Object.keys(EXPRESSIONS)
Object.assign(EXPRESSIONS, {
  gentle: expression('live', 'happy', 'smile_soft', .15, 0, 'drift'),
  cat_plump: expression('happy', 'happy', 'cat_plump', .30, 0, 'bloom', 'note'),
  huff: expression('serious_bite', 'serious', 'bite', .23, 0, 'bloom', 'huff'),
  sleepy: expression('sleepy_slit', 'drowsy', 'huh', .08, .06, 'deep', 'bubble', .42),
  closed_chill: expression('closed_chill', 'flat', 'smile_soft', .08, 0, 'deep'),
  hollow: expression('blank', 'flat', 'flat', 0, .52, 'deep', '', .15),
  heart: expression('live', 'happy', 'laugh_soft', .38, 0, 'bloom', 'heart'),
  drool: expression('wet', 'soft_droop', 'drool', .24, 0, 'bloom', 'gold'),
  chu: expression('live', 'question', 'chu', .18, 0, 'drift', 'kiss'),
})
const ALIASES = { drift: 'calm', bloom: 'curious', deep: 'drowsy' }
const ACCENT_SECONDS = { wink: .82, stunned: .95, cry_panic: 1.08 }
const LIGHTS = ['steady', 'warm', 'bright', 'soft', 'pulse', 'flicker']
const BODY_CUES = new Set([
  'rest', 'open', 'peek', 'pause', 'bounce', 'nod', 'double', 'droop', 'flinch',
  'sway', 'nestle', 'sleep', 'shake', 'brace', 'agree', 'hands_back', 'turn_away', 'freeze',
])
const MOUTHS = ['default', ...new Set(Object.values(EXPRESSIONS).map(e => e.mouth).filter(m => m !== 'default'))]
const SPEECH_REST = {
  smile_open: 'default', small_o: 'default', yummy: 'default', gasp_o: 'small_o',
  laugh_soft: 'smile_soft', drowsy_o: 'default', huh: 'default', panic_open: 'awawa', drool: 'default',
}
const EYES = new Set([...Object.values(EXPRESSIONS).map(e => e.eye), 'closed_serene'])
const BROWS = new Set(Object.values(EXPRESSIONS).map(e => e.brow))
const BROW_CASTERS = Array.from(BROWS).flatMap(key => key === 'live' ? ['brow_r', 'brow_l'] : ['expr_brow_' + key])
const STARS = ['expr_sparkle_white', 'expr_sparkle_iris', 'expr_sparkle_hi', 'expr_sparkle_lash']
const CLOSED = new Set(['happy', 'squeeze', 'closed_serene', 'closed_chill', 'squeeze_cry', 'comic_circle'])
const HEARTS = ['expr_fx_eye_heart_r', 'expr_fx_eye_heart_l']
// Rest-canvas samples: x, open upper lash, painted closed seam, live lower rim.
const LID_GUIDES = [
  [[669,639,639,640],[685,638,639,641],[697,630,637,644],[704,625,634,648],[712,609,639,654],
   [726,594.5,644,659],[744,586,646,660],[758,584,646,660],[774,585,643,657.5],[782,587.5,641,655],[794,594,637,654]],
  [[891,589,637,650],[900,583.5,639,655],[909,580.5,642,657],[922,578.5,644,657.5],
   [941,581,647,656.5],[955,587,645,654],[971,602,642,648],[982,625,637,643],[990,629,635,640],
   [1002,634.5,638,640],[1019,637,639,640]],
]
function lidAt(x, which) {
  const points = LID_GUIDES[x < 844 ? 0 : 1]
  let i = 1
  while (i < points.length - 1 && points[i][0] < x) i++
  const a = points[i - 1], b = points[i]
  const f = clamp((x - a[0]) / (b[0] - a[0]), 0, 1)
  return a[which] + f * (b[which] - a[which])
}
const LIVE_EYE_LAYERS = ['eye_white_r','eye_white_l','iris_r','iris_l','highlight_r','highlight_l',
  'lash_up_r','lash_up_l','lash_low_r','lash_low_l','lid_low_r','lid_low_l']
const LIVE_LOWER_LID = ['lash_low_r','lash_low_l','lid_low_r','lid_low_l']
const LID_COLUMNS = [660, ...LID_GUIDES.flat().map(p => p[0]), 1030]
// The upper ink sits at different heights on the registered expression sheets.
const LASH_OFFSET = {
  sparkle: -4, shock: -4, blank: 1, worried: 3, dizzy: 5, teary: 7, wet: 7,
}
// Resting centreline of each independent upper lash, from the outer corner
// toward the nose. Samples start at x=695 and 993, spaced 20 art pixels apart.
const UPPER_LASH = {
  serious_flat: [629, 604, 596, 592, 591, 592],
  drowsy:       [628, 614, 606, 602, 600, 601],
  serious_bite: [630, 604, 593, 587, 588, 593],
  sleepy_slit:  [639, 630, 626, 625, 624, 626],
  jitome_flat:  [615, 612, 609, 608, 607, 606],
}
const layeredEye = eye => eye === 'live' || eye === 'sparkle'
// Centres of the painted pupils. The local displacement dies out inside each iris.
const PAINTED_PUPILS = {
  worried: [773, 630, 916, 627], wet: [774, 630, 918, 627],
  teary: [773, 629, 916, 626], shock: [777, 629, 912, 627],
  serious_flat: [767, 626, 919, 624], drowsy: [768, 634, 915, 633],
  serious_bite: [768, 630, 914, 629],
  sleepy_slit: [764, 638, 925, 638], jitome_flat: [764, 625, 927, 624],
}
// Preserve the intentional stillness of the original single-painting reactions.
const PAINTED_TRACK = { serious_flat: .8, drowsy: .55, serious_bite: .8, sleepy_slit: .18, jitome_flat: 0 }
const canBlink = eye => layeredEye(eye) || Object.hasOwn(UPPER_LASH, eye)
// Temporary double-eye meshes share a 96-vertex grid, in the same Pixi batch mode as their resting quads.
const EYE_DETAIL_GRID = [15, 5]
// Each half is the ink's x interval followed by its centreline y at five stations.
const BROW_GUIDES = {
  live: [714,787,590,578,572,572,579, 894,968,572,566,566,572,582],
  happy: [717,791,599,582,572,567,568, 897,971,568,566,571,580,597],
  raised: [718,792,586,571,564,562,568, 896,967,569,561,560,566,577],
  squeeze: [717,787,597,585,578,574,576, 899,969,576,575,578,586,598],
  flat: [721,791,574,568,564,563,565, 895,964,564,562,563,566,572],
  worried: [763,801,573,573,571,569,563, 886,924,562,568,570,571,571],
  dizzy: [757,794,569,569,568,565,560, 895,931,559,565,567,569,569],
  sad: [751,795,576,573,569,563,554, 892,932,554,562,568,571,574],
  high: [732,786,565,549,541,538,539, 905,957,538,537,541,549,563],
  soft_droop: [719,795,597,586,579,574,564, 896,969,565,572,575,581,590],
  serious: [734,803,562,564,567,571,573, 889,957,573,571,567,564,561],
  question: [732,796,551,546,544,542,541, 895,935,560,554,551,549,550],
  drowsy: [731,796,572,566,562,561,563, 897,952,562,560,560,562,565],
}

function browField(source, guide) {
  return (_u, _v, x) => {
    const i = x < 844 ? 0 : 7
    const t = clamp((x - source[i]) / (source[i + 1] - source[i]), 0, 1)
    const k = Math.min(3, Math.floor(4 * t)), f = 4 * t - k
    const left = guide[i] - source[i], right = guide[i + 1] - source[i + 1]
    const y0 = guide[i + 2 + k] - source[i + 2 + k], y1 = guide[i + 3 + k] - source[i + 3 + k]
    const w = smoothstep(Math.abs(x - 844) / 40)
    return [w * (left + (right - left) * t), w * (y0 + (y1 - y0) * f)]
  }
}

function lidOpening(eye, x) {
  const guide = UPPER_LASH[eye]
  if (guide) {
    const t = clamp((149 - Math.abs(x - 844)) / 20, 0, 5)
    const i = Math.min(4, Math.floor(t))
    const offset = eye === 'jitome_flat' ? (x < 844 ? 2 : -2) : 0
    return guide[i] + (guide[i + 1] - guide[i]) * (t - i) + offset
  }
  const open = lidAt(x, 1), closed = lidAt(x, 2)
  const arch = clamp((closed - open) / 42, 0, 1)
  return open + (LASH_OFFSET[eye] ?? 0) * arch
}

function lowerLift(x, smile) {
  const distance = (x - (x < 844 ? 751 : 934)) / 60
  return smile * 9 * Math.max(0, 1 - distance * distance)
}

function paintedAperture(eye, lidAtX) {
  const upper = [], lower = []
  for (const x of LID_COLUMNS) {
    const close = lidAtX(x)
    const seam = lidAt(x, 2)
    const open = lidOpening(eye, x)
    // Let the moving ink cover the cut edge. Initially allow room for the full
    // thickness of the painted upper lash; the bottom clears even the tear beads.
    const pad = canBlink(eye) ? 0 : 15 * (1 - smoothstep(close / .23))
    upper.push([x, seam + (open - pad - seam) * (1 - close)])
    const rim = lidAt(x, 3) - seam
    // The split paintings lift the lower ink with the eye itself. Keep the
    // bottom stencil clear of that line throughout the blink.
    const lowerTravel = UPPER_LASH[eye] ? 0 : eye === 'teary' ? smoothstep((close - .45) / .55) : close
    const margin = (eye === 'teary' ? 17 : 12) * (1 - lowerTravel)
    lower.push([x, seam + (rim + margin) * (1 - lowerTravel)])
  }
  return upper.concat(lower.reverse())
}

// Draw in small local coordinates; the head anchor sets the on-screen size.
// The bell shines through the film. The thicker gel inside it catches a warm
// reflection at the top and a band of refracted light along its lower edge.
const MINT = { edge: '#226476', body: '#65ead8', light: '#dbfff0' }
const ROSE = { edge: '#884c69', body: '#ff8fa5', light: '#ffe2c5' }
const HONEY = { edge: '#98674e', body: '#ffbf67', light: '#fff6b8' }
const ICE = { edge: '#386289', body: '#74d3ff', light: '#ccfff7' }
const LILAC = { edge: '#4c578a', body: '#afa6fb', light: '#e2f1ff' }

function gleam(g, x, y, rx, ry = rx, angle = 0) {
  g.beginPath()
  g.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
  g.fillStyle = '#fffef4'
  g.fill()
}

function gel(g, tint, width = 0) {
  const ink = g.createLinearGradient(-2, -12, 0, 12)
  ink.addColorStop(0, '#fffef0')
  ink.addColorStop(.28, tint.light)
  ink.addColorStop(.66, tint.body)
  ink.addColorStop(1, tint.light)
  g.strokeStyle = tint.edge + 'e6'
  if (width) {
    g.lineWidth = width + 1.85
    g.stroke()
    g.strokeStyle = ink
    g.lineWidth = width
    g.stroke()
  } else {
    g.lineWidth = 2
    g.stroke()
    g.fillStyle = ink
    g.fill()
  }
}

function pearl(g, x, y, r, tint = MINT) {
  const body = g.createRadialGradient(x + r * .2, y + r * .42, 0, x, y, r)
  body.addColorStop(0, tint.light)
  body.addColorStop(.58, tint.body + 'dc')
  body.addColorStop(1, tint.edge + 'cc')
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fillStyle = body
  g.fill()
  g.lineWidth = Math.min(.8, r * .19)
  g.strokeStyle = '#ecfff9'
  g.stroke()
  gleam(g, x - r * .32, y - r * .42, r * .31, r * .18, -.57)
}

function bubbleFilm(g, tint, age, radius = 24) {
  const swell = Math.sin(age * 2.4) * .031
  const glint = Math.sin(age * 1.8) * .08
  pearl(g, -radius * .87, radius * .82 + 1.5 * Math.sin(age * 2), 4.2, tint)
  pearl(g, -radius * 1.13, radius * 1.10 + Math.cos(age * 2), 1.85)
  g.save()
  g.scale(radius * (1 + swell), radius * (1 - swell))
  const film = g.createRadialGradient(.12, .24, .08, 0, 0, 1)
  film.addColorStop(0, '#32688458')
  film.addColorStop(.67, '#2857788c')
  film.addColorStop(.83, '#38879ca0')
  film.addColorStop(.96, tint.body + 'b0')
  film.addColorStop(1, '#eefffcd9')
  g.beginPath()
  g.arc(0, 0, 1, 0, Math.PI * 2)
  g.fillStyle = film
  g.fill()
  g.strokeStyle = '#3459759c'
  g.lineWidth = .081
  g.stroke()
  const rim = g.createLinearGradient(-.68, -.76, .65, .76)
  rim.addColorStop(0, '#fffdef')
  rim.addColorStop(.32, '#9ff6f5')
  rim.addColorStop(.60, '#f1d7ff')
  rim.addColorStop(.84, tint.light)
  rim.addColorStop(1, '#fbffff')
  g.strokeStyle = rim
  g.lineWidth = .044
  g.stroke()
  // Two broken reflections leave the centre clear for the silhouette.
  g.rotate(glint)
  g.beginPath()
  g.moveTo(-.84, -.24)
  g.bezierCurveTo(-.82, -.61, -.41, -.91, -.04, -.86)
  g.bezierCurveTo(-.39, -.77, -.59, -.65, -.73, -.33)
  g.quadraticCurveTo(-.80, -.17, -.84, -.24)
  g.fillStyle = '#fffff4e8'
  g.fill()
  gleam(g, -.84, -.075, .055)
  gleam(g, .48, -.73, .117, .058, .53)
  g.beginPath()
  g.moveTo(-.26, .88)
  g.quadraticCurveTo(.58, .96, .88, .16)
  g.bezierCurveTo(.87, .57, .33, 1.10, -.26, .88)
  g.fillStyle = tint.light
  g.fill()
  gleam(g, .58, .62, .098, .04, -.73)
  g.restore()
}

function waterStar(g, x, y, size, tint) {
  g.save()
  g.translate(x, y)
  g.scale(size, size)
  g.beginPath()
  g.moveTo(0, -14)
  g.quadraticCurveTo(1.8, -2.1, 11.8, 0)
  g.quadraticCurveTo(1.8, 2.1, 0, 14)
  g.quadraticCurveTo(-1.8, 2.1, -11.8, 0)
  g.quadraticCurveTo(-1.8, -2.1, 0, -14)
  gel(g, tint)
  gleam(g, -1.8, -2.1, 2.3, .95, -.82)
  g.restore()
}

function waterHeart(g) {
  g.beginPath()
  g.moveTo(0, 12)
  g.bezierCurveTo(-3, 11, -17, 1, -12, -8)
  g.bezierCurveTo(-9, -13, -3, -12, 0, -7)
  g.bezierCurveTo(4, -13, 11, -12, 13, -6)
  g.bezierCurveTo(15, 1, 5, 10, 0, 12)
  gel(g, ROSE)
  gleam(g, -7.9, -6.8, 2.9, 1.45, -.72)
  gleam(g, -10, -3, .95)
  gleam(g, 8, -7.6, 1.8, 1, .42)
}

function waterDrop(g, tint) {
  g.beginPath()
  g.moveTo(0, -14)
  g.bezierCurveTo(-1, -7, -9, -1, -8.6, 5)
  g.bezierCurveTo(-8.1, 16, 8.6, 16, 8.6, 5)
  g.bezierCurveTo(8.6, -1, 2, -6, 0, -14)
  gel(g, tint)
  gleam(g, -4.1, 1, 1.55, 3.25, .45)
  gleam(g, -5.1, 6.1, .94)
  gleam(g, 3.6, 8.1, 2.15, .84, -.58)
}

function paintMark(g, kind, age) {
  const wave = Math.sin(age * 3)
  const beat = Math.max(0, Math.cos(age * 3.8)) ** 6
  switch (kind) {
    case 'question':
      bubbleFilm(g, MINT, age)
      g.rotate(wave * .12 - .1)
      g.beginPath()
      g.moveTo(-7.2, -6.4)
      g.bezierCurveTo(-6.4, -16.8, 10, -15, 8, -5.9)
      g.bezierCurveTo(7, -1, .2, -1.4, .2, 4)
      gel(g, MINT, 5.6)
      gleam(g, -5.9, -9.6, 2.7, 1, -.94)
      pearl(g, .2, 11.6 + .6 * wave, 3.5)
      break
    case 'exclaim':
      bubbleFilm(g, ROSE, age)
      g.translate(0, -2.3 * beat)
      g.rotate(.12 + wave * .055)
      g.beginPath()
      g.moveTo(-2.2, 3)
      g.bezierCurveTo(-3, -2, -6, -10, -4.3, -13)
      g.bezierCurveTo(-2.2, -17.4, 5.3, -16.6, 5, -10.9)
      g.quadraticCurveTo(4.4, -4, 2.1, 3)
      g.quadraticCurveTo(0, 5, -2.2, 3)
      gel(g, ROSE)
      gleam(g, -2.1, -10.1, 1.1, 3, -.11)
      pearl(g, 0, 11.1, 3.9, ROSE)
      break
    case 'note':
      bubbleFilm(g, ROSE, age)
      g.rotate(.14 + .12 * wave)
      g.beginPath()
      g.moveTo(-3, 4)
      g.lineTo(-3, -13)
      g.quadraticCurveTo(-2.4, -15.7, 0, -14)
      g.bezierCurveTo(4, -10, 15, -11, 10, -.5)
      g.quadraticCurveTo(7, -5, 2, -5)
      g.lineTo(2, 7)
      g.bezierCurveTo(2, 15, -13, 16, -12, 9)
      g.quadraticCurveTo(-11, 3.5, -3, 4)
      gel(g, ROSE)
      gleam(g, -7.4, 7.1, 2.7, 1.2, -.41)
      gleam(g, -.9, -8, .74, 3.2)
      break
    case 'gold':
    case 'star':
      bubbleFilm(g, kind === 'gold' ? HONEY : MINT, age)
      g.rotate(.12 * wave)
      waterStar(g, -1, 0, .94 + .11 * wave, kind === 'gold' ? HONEY : MINT)
      waterStar(g, 11, -9, .39 + .08 * Math.cos(age * 4), HONEY)
      gleam(g, -11, 8, 1.35)
      break
    case 'glint':
      waterStar(g, 0, 0, .94 + wave * .16, HONEY)
      waterStar(g, 14, -12, .48 - wave * .10, MINT)
      pearl(g, 15, 5 + wave, 2.7, HONEY)
      break
    case 'heart':
    case 'kiss': {
      if (kind === 'heart') bubbleFilm(g, ROSE, age)
      else pearl(g, -13, 13 + wave, 3.4, ROSE)
      const pulse = 1 + .11 * beat
      g.scale(pulse, pulse)
      g.rotate(.11 * wave - .1)
      waterHeart(g)
      break
    }
    case 'huff':
      bubbleFilm(g, ROSE, age)
      g.rotate(-.16 + .12 * beat)
      for (let i = 0; i < 4; i++) {
        g.beginPath()
        g.moveTo(3.8, -11.2)
        g.quadraticCurveTo(3, -3, 11.2, -3.8)
        gel(g, ROSE, 4.4)
        g.rotate(Math.PI / 2)
      }
      break
    case 'spiral':
      bubbleFilm(g, LILAC, age)
      g.rotate(wave * .16)
      g.beginPath()
      for (let i = 0; i <= 56; i++) {
        const u = i / 56
        const a = u * 2.10 * Math.PI + age * 1.35
        const r = 1 + 14 * u
        g.lineTo(Math.cos(a) * r, Math.sin(a) * r * .84)
      }
      gel(g, LILAC, 3.5)
      pearl(g, 14 * Math.cos(age * 1.35 + 3), 13 * Math.sin(age * 1.35 + 3), 2.3, HONEY)
      break
    case 'bubble': {
      // The little Zs drift up in the wake of the breathing sleep bubble.
      for (let i = 0; i < 3; i++) {
        const breath = Math.sin(age * 1.85 - i * .9)
        g.save()
        g.translate([0, 21, 33][i], [0, -15, -28][i] - i * 1.4 * breath)
        const size = [1, .64, .44][i] * (1 + .055 * breath)
        g.scale(size, size)
        if (i === 0) bubbleFilm(g, ICE, age, 16)
        g.rotate(-.18 + .09 * breath + i * .14)
        g.beginPath()
        g.moveTo(-5.6, -6)
        g.quadraticCurveTo(0, -6.8, 5.5, -6.1)
        g.lineTo(-5.6, 6)
        g.quadraticCurveTo(-.5, 5.1, 5.7, 6)
        gel(g, i === 1 ? LILAC : ICE, 3.8)
        g.restore()
      }
      break
    }
    case 'dots':
    case 'think_calm':
    case 'think_excited':
    case 'think_sad': {
      const excited = kind === 'think_excited'
      const sad = kind === 'think_sad'
      const speed = { dots: 3.9, think_calm: 2.4, think_excited: 5.6, think_sad: 1.5 }[kind]
      for (let i = 0; i < 3; i++) {
        const lift = .5 + .5 * Math.sin(age * speed - i * .96)
        const y = 3 - (excited ? 9 : sad ? 2.5 : 5) * lift
        const tint = sad ? LILAC : excited && i === 1 ? HONEY : MINT
        pearl(g, (i - 1) * 13, y, 4.3 + .85 * lift, tint)
      }
      if (excited) waterStar(g, 17, -17, .42 + wave * .08, HONEY)
      break
    }
    case 'ripple': {
      const phase = age / 2.15
      const fall = Math.sin(Math.PI * (phase % 1))
      for (let i = 0; i < 2; i++) {
        const u = (phase + i * .5) % 1
        g.save()
        g.globalAlpha *= 1 - smoothstep((u - .55) / .45)
        g.beginPath()
        g.ellipse(0, 8, 6 + 15 * u, 2 + 5 * u, 0, -.42, Math.PI + .42)
        gel(g, MINT, 1.9 - .7 * u)
        g.restore()
      }
      pearl(g, 0, 5 - 13 * fall, 5.9 + .6 * fall)
      waterStar(g, 11, -7, .27 + .12 * fall, HONEY)
      break
    }
    case 'sweat':
      g.translate(0, 5 * Math.sin(age * 1.8 - 1))
      g.rotate(-.21)
      waterDrop(g, ICE)
      pearl(g, 10, -8, 2.7, ICE)
      break
    case 'tear':
      waterDrop(g, ICE)
      break
    case 'stress':
    case 'fluster':
    case 'splash': {
      const stress = kind === 'stress'
      const tint = stress ? LILAC : kind === 'fluster' ? ROSE : ICE
      for (let i = -1; i <= 1; i++) {
        const lift = Math.sin(age * 4 - i)
        g.save()
        if (stress) {
          g.translate(i * 9, i * 3 + lift)
          g.rotate(.09)
          g.scale(.37, .87 - i * .13)
        } else {
          g.rotate(.71 + i * .69)
          g.translate(0, -13 - 1.6 * lift)
          g.rotate(Math.PI)
          g.scale(.41, i ? .51 : .74)
        }
        waterDrop(g, tint)
        g.restore()
      }
      break
    }
    case 'puff':
      g.translate(3 * wave, -2 * wave)
      g.beginPath()
      g.moveTo(-15, 7)
      g.quadraticCurveTo(-8, 5, -9, -2)
      g.bezierCurveTo(-10, -13, 2, -16, 6, -10)
      g.bezierCurveTo(16, -14, 21, -2, 15, 3)
      g.bezierCurveTo(16, 11, 5, 14, 1, 9)
      g.quadraticCurveTo(-2, 6, -15, 7)
      gel(g, ROSE)
      gleam(g, -4, -7, 3.1, 1.35, -.79)
      gleam(g, 11, -6, 1.6, .97, .41)
      pearl(g, -19, 10, 2.6, ROSE)
      break
    case 'sigh':
      g.translate(3 * wave, -2 * wave)
      pearl(g, -16, 8, 3.2)
      pearl(g, -5, 3, 5.1, ICE)
      pearl(g, 11, -6, 9 + wave, ICE)
      break
  }
}

// Most symbols float just outside the hair. Drops and short accents sit
// closer to the temple, closed eye or cheek that starts the motion.
const MARK_ANCHORS = {
  sweat: [1041, 538, 3.25],
  splash: [1012, 588, 2.28],
  fluster: [1043, 490, 2.65],
  glint: [1034, 578, 2.12],
  spiral: [1115, 480, 2.22],
  stress: [1030, 520, 2.58],
  puff: [1139, 645, 2.65],
  sigh: [1125, 674, 2.25],
  kiss: [1128, 634, 2.75],
  ripple: [1148, 466, 3.05],
  bubble: [1132, 471, 2.9],
  dots: [1126, 472, 2.95],
}
const BUBBLE_ANCHOR = [1164, 450, 2.9]

export function touchRegion(x, y) {
  if (x >= 300 && x <= 1390 && y >= 30 && y <= 440) return 'pat_bell'
  if (x >= 665 && x <= 1030 && y >= 500 && y <= 780) return 'poke_cheek'
  if (y >= 360 && y <= 1520) return 'tap'
  return null
}

// Positive smiling expressions suppress heavy passive forehead strain shadows to avoid creepy dark smiles.
const BRIGHT_SMILE_MOODS = new Set([
  'happy', 'sparkle', 'squeeze', 'yummy', 'closed', 'closed_chill', 'gentle', 'humble', 'wink', 'heart', 'cat_plump',
])
// Only spontaneous cheerful reactions need permission to change the face.
const PLAYFUL_MOODS = new Set(['calm', 'curious', 'gentle', 'happy', 'sparkle', 'squeeze', 'yummy', 'wink'])
export function canPlay(mood, vitals) {
  return PLAYFUL_MOODS.has(mood) && (vitals?.press ?? 0) <= 70 && (vitals?.hyd ?? 100) >= 28
}

export const meta = {
  format: 'koma-rig.performance.v1',
  title: 'Lutie · 水母浮游活立绘',
  states: PALETTE,
  triggers: [
    'pulse', 'blink', ...BODY_CUES, 'glass_touch',
    ...LIGHTS.map(light => 'glow_' + light),
    'greet', 'think_calm', 'think_excited', 'think_sad', 'think',
    'tap', 'pat_bell', 'poke_cheek', 'expr', 'speak', 'vitals', 'fx',
  ],
  layers: { back: '2d', front: '2d' },
}

const THINK_MODES = {
  calm: {
    eye: 'live', brow: 'worried', mouth: 'pout', blush: 0.05, strain: 0, motion: 'drift', symbol: 'think_calm',
    pulseScale: 0.84, lightScale: 1.0, waveScale: 0.72, floatY: -3.5, tuck: 2.0, bellOpen: -0.04,
    shY: -0.8, armU: 1.6, armF: 1.4, armH: 2.0,
  },
  excited: {
    eye: 'sparkle', brow: 'raised', mouth: 'small_o', blush: 0.34, strain: 0, motion: 'bloom', symbol: 'think_excited',
    pulseScale: 1.24, lightScale: 1.08, waveScale: 1.12, floatY: -12.0, tuck: -1.4, bellOpen: -0.18,
    shY: -3.2, armU: 5.4, armF: 4.2, armH: 5.8,
  },
  sad: {
    eye: 'teary', brow: 'sad', mouth: 'sad', blush: 0.14, strain: 0.22, motion: 'deep', symbol: 'think_sad',
    pulseScale: 0.68, lightScale: 0.82, waveScale: 0.42, floatY: 14.0, tuck: 6.5, bellOpen: 0.14,
    shY: 4.4, armU: -1.2, armF: -0.8, armH: -4.2,
  },
}

const DEG = Math.PI / 180
// Keep ~8% internal headroom inside the 1696x2528 RenderTexture so bell apex (y=0)
// and toes (y=2525) never clip even under peak sparkle + bounce + pulse + tilt.
const ROOT_SAFE_SCALE = 0.918

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v)
const softRange = (v, lo, hi) => {
  const mid = (lo + hi) * 0.5
  const half = (hi - lo) * 0.5
  return mid + half * Math.tanh((v - mid) / half)
}
// Sleek inward contraction ("收", p > 0) vs gentle buoyant bloom ("开", p < 0)
const shapeStreamline = (p, inGain = 1.28, outGain = 0.86) => (p >= 0 ? p * inGain : p * outGain)
const smoothstep = (u) => {
  const x = clamp(u, 0, 1)
  return x * x * (3 - 2 * x)
}
const smootherstep = (u) => {
  const x = clamp(u, 0, 1)
  return x * x * x * (x * (x * 6 - 15) + 10)
}

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function createSpring(stiffness, damping, maxVal = 18) {
  return {
    k: stiffness,
    c: damping,
    max: maxVal,
    pos: 0,
    vel: 0,
    acc: 0,
    reset() {
      this.pos = 0
      this.vel = 0
      this.acc = 0
    },
    step(target, dtSec) {
      if (dtSec <= 0) return this.pos
      const steps = Math.max(1, Math.ceil(dtSec / 0.01))
      const h = dtSec / steps
      for (let i = 0; i < steps; i++) {
        const a = this.k * (target - this.pos) - this.c * this.vel
        this.vel += a * h
        this.pos += this.vel * h
        this.acc = a
      }
      if (this.pos > this.max) {
        this.pos = this.max
        if (this.vel > 0) this.vel *= 0.25
      } else if (this.pos < -this.max) {
        this.pos = -this.max
        if (this.vel < 0) this.vel *= 0.25
      }
      return this.pos
    },
  }
}

// Unified asymmetric moon-jellyfish propulsion wave in [-0.30, +1.0] (mean ≈ +0.135)
function jellyPulse(phase) {
  const u = ((phase % 1) + 1) % 1
  if (u < 0.32) {
    return -0.14 + 1.14 * smootherstep(u / 0.32)
  }
  const r = (u - 0.32) / 0.68
  if (r < 0.56) {
    return 1.0 - 1.30 * smootherstep(r / 0.56)
  }
  return -0.30 + 0.16 * smoothstep((r - 0.56) / 0.44)
}

const PULSE_MEAN = 0.135

// Only involuntary reactions have an automatic cue. The rest is posture, not an action.
const BODY_BY_MOOD = { shock: 'flinch', stunned: 'freeze', cry_panic: 'brace', sleepy: 'sleep' }

// The shoulders open by mirrored local angles. Pelvis and chest counterrotate around the float axis.
const POSTURE_KEYS = [
  'floatY', 'pelvisRot', 'chestRot', 'chestY', 'neckRot', 'headRot', 'headX', 'tuck', 'yawBias', 'pitchBias',
  'shRY', 'shLY', 'armUR', 'armUL', 'armFR', 'armFL', 'handR', 'handL',
  'bellTilt', 'bellOpen', 'wingSpread', 'legSpread', 'tideScale', 'armWaveScale',
]
function zeroPosture() {
  const p = {}
  for (const k of POSTURE_KEYS) p[k] = 0
  p.tideScale = 1
  p.armWaveScale = 1
  p.strength = 1
  return p
}
function moodPostureTarget(name, dir, t, still) {
  const p = zeroPosture()
  const breath = still ? 0 : Math.sin(t * 1.35)
  const cozy = still ? 0 : Math.sin(t * 2.1)
  switch (name) {
    case 'calm':
      p.armUR = 2.0; p.armUL = 2.4
      p.armFR = 1.6; p.armFL = 2.0
      p.handR = 2.8; p.handL = 3.2
      break
    case 'happy':
      p.floatY = -9 + breath * 2; p.chestY = -1.8; p.pelvisRot = 0.45; p.chestRot = -0.85
      p.neckRot = -1.4; p.headRot = -4.8 + breath * 1.4; p.tuck = -1.6
      p.yawBias = -0.14; p.pitchBias = -0.18
      p.shRY = -3.6; p.shLY = -4.2
      p.armUR = 5; p.armUL = 5.4; p.armFR = 3.5; p.armFL = 4
      p.handR = 7.8; p.handL = 8.4
      p.bellTilt = 2.6; p.bellOpen = -0.20; p.wingSpread = 3.4; p.legSpread = 1.6
      p.tideScale = 1.15; p.armWaveScale = 1.08
      break
    case 'sparkle':
      // Buoyant joyful lift + lively jellyfish bounce accent; follows gaze side cleanly.
      p.floatY = -10 + breath * 2.4; p.chestY = -2.8; p.pelvisRot = -dir * 0.5; p.chestRot = dir * 0.9
      p.neckRot = dir * 1.6; p.headRot = dir * 5.2 + breath * 1.4; p.tuck = -1.8
      p.yawBias = dir * 0.20; p.pitchBias = -0.24
      p.shRY = -4.0; p.shLY = -4.8
      p.armUR = 9.6; p.armUL = 10.4; p.armFR = 6.6; p.armFL = 7.2
      p.handR = 8.8; p.handL = 9.4; p.armWaveScale = 1.12
      p.bellTilt = -dir * 2.8; p.bellOpen = -0.24; p.wingSpread = 4.4; p.legSpread = 2.2
      p.tideScale = 1.22
      break
    case 'curious':
      // Cute attentive "こてっ！" head-tilt & graceful same-side outward float (zero flail or inward fold).
      p.floatY = -9.5; p.chestY = -2.0; p.pelvisRot = -dir * 0.35; p.chestRot = dir * 0.65; p.tuck = -1.2
      p.neckRot = dir * 1.8; p.headRot = dir * 6.4; p.headX = dir * 2.8
      p.yawBias = dir * 0.24; p.pitchBias = -0.10
      p.shRY = -2.2 + dir * 1.8; p.shLY = -1.8 - dir * 1.8
      p.armUR = 4.8 - dir * 1.4; p.armUL = 4.8 + dir * 1.4
      p.armFR = 3.4 - dir * 1.1; p.armFL = 3.4 + dir * 1.1
      p.handR = 4.8 - dir * 1.4; p.handL = 4.8 + dir * 1.4
      p.bellTilt = -dir * 3.2; p.bellOpen = -0.12; p.wingSpread = 2.6; p.legSpread = 1.0
      p.tideScale = 1.05; p.armWaveScale = 1.02
      break
    case 'yummy':
      p.floatY = -9 + cozy * 3.6; p.chestY = 1.2; p.pelvisRot = 0.35; p.chestRot = -0.65 + cozy * 0.35
      p.neckRot = -1.2; p.headRot = -4.6 + cozy * 1.5; p.tuck = 3.0 + cozy * 1.5
      p.yawBias = -0.16; p.pitchBias = 0.24
      p.shRY = -3.4 + cozy * 0.9; p.shLY = -2.8 - cozy * 0.9
      p.armUR = 7.0; p.armUL = 6.0
      p.armFR = 4.8 + cozy * 2.0; p.armFL = 4.2 - cozy * 2.0
      p.handR = 6.6 + cozy * 1.8; p.handL = 5.8 - cozy * 1.8
      p.bellTilt = 2.4 - cozy * 0.6; p.bellOpen = -0.14; p.wingSpread = 2.8; p.legSpread = 0.9
      p.armWaveScale = 1.04
      break
    case 'puzzled':
      p.floatY = 2; p.chestY = 1.0; p.pelvisRot = dir * 0.3; p.chestRot = -dir * 0.6; p.tuck = 1.4
      p.neckRot = -dir * 1.7; p.headRot = -dir * 6.2; p.headX = -dir * 2.2
      p.yawBias = -dir * 0.20; p.pitchBias = 0.08
      p.shRY = -2.4 - dir * 2.0; p.shLY = -0.8 + dir * 2.0
      p.armUR = 3.8 - dir * 1.2; p.armUL = 4.0 + dir * 1.2
      p.armFR = 2.6 - dir * 0.9; p.armFL = 2.8 + dir * 0.9
      p.handR = 3.8 - dir * 1.2; p.handL = 4.0 + dir * 1.2
      p.bellTilt = dir * 2.6; p.bellOpen = 0.05; p.wingSpread = 1.4
      p.tideScale = 0.88; p.armWaveScale = 0.88
      break
    case 'squeeze':
      p.floatY = 4; p.chestY = 3.2; p.chestRot = dir * 0.45; p.tuck = 4.2
      p.neckRot = dir * 1.6; p.headRot = dir * 5.8
      p.yawBias = dir * 0.16; p.pitchBias = 0.20
      p.shRY = -5.4; p.shLY = -5.8
      p.armUR = -1.6; p.armUL = -1.4; p.armFR = -1.0; p.armFL = -0.8
      p.handR = -4.2; p.handL = -3.8
      p.bellTilt = -dir * 2.4; p.bellOpen = 0.20; p.wingSpread = -3.0
      p.tideScale = 0.8; p.armWaveScale = 0.68
      break
    case 'shock':
      // Crisp startled jolt (alert buoyant outward lift, smooth joint line).
      p.floatY = -13; p.chestY = -2.8; p.tuck = 2.4
      p.pitchBias = -0.18; p.shRY = p.shLY = -3.2
      p.armUR = 8.4; p.armUL = 8.8; p.armFR = 5.6; p.armFL = 6.0
      p.handR = 7.2; p.handL = 7.6
      p.bellOpen = 0.24; p.wingSpread = 4.2; p.legSpread = 1.8
      p.tideScale = 0.75; p.armWaveScale = 0.75
      break
    case 'teary':
      p.floatY = 9; p.chestY = 2.9; p.chestRot = -0.4; p.tuck = 3.8
      p.neckRot = -1.1; p.headRot = -2.8; p.pitchBias = 0.24
      p.shRY = 3.2; p.shLY = 3.5
      p.armUR = -1.6; p.armUL = -1.4; p.armFR = -1.0; p.armFL = -0.8
      p.handR = -4.8; p.handL = -4.4
      p.bellTilt = 1.8; p.bellOpen = 0.16; p.wingSpread = -3.6
      p.tideScale = 0.6; p.armWaveScale = 0.55
      break
    case 'pout':
      p.yawBias = -dir * .32
      p.pitchBias = -.10
      p.headRot = -dir * 3.2
      p.chestRot = dir * .65
      p.shRY = p.shLY = -2.2
      p.armUR = p.armUL = -2.4
      p.bellOpen = -.12
      break
    case 'huff':
      p.yawBias = -dir * .23
      p.pitchBias = .12
      p.headRot = -dir * 2.5
      p.shRY = p.shLY = -2.2
      p.bellOpen = -.12
      break
    case 'gentle':
    case 'closed':
    case 'closed_chill':
      p.headRot = dir * (2.4 + breath * .6)
      p.pitchBias = .07
      p.armWaveScale = .65
      p.tideScale = .82
      break
    case 'humble':
      p.tuck = 3.8 + .6 * breath
      p.pitchBias = .28
      p.headRot = dir * (2.8 + .45 * breath)
      p.shRY = p.shLY = 1.4
      p.handR = p.handL = -2.2
      p.armWaveScale = .55
      p.tideScale = .72
      break
    case 'sheepish':
      p.tuck = 2.8
      p.yawBias = dir * .46
      p.pitchBias = .10
      p.headRot = dir * 3.6
      p.shRY = -2.6 - dir
      p.shLY = -2.6 + dir
      p.armUR = -1.5 + dir * 1.2; p.armUL = -1.5 - dir * 1.2
      p.armFR = -3.2 + dir * 2.2; p.armFL = -3.2 - dir * 2.2
      p.handR = -4 + cozy * 1.8; p.handL = -4 - cozy * 1.8
      p.armWaveScale = .38
      break
    case 'deadpan':
      p.armUR = p.armUL = 3.4
      p.armFR = p.armFL = 2
      p.armWaveScale = .52
      break
    case 'shy':
      p.tuck = 3.4
      p.yawBias = -dir * .16
      p.pitchBias = .22
      p.headRot = -dir * 3.2
      p.shRY = p.shLY = -2.6
      // Keep the wrists near the hem. Only hands_back tucks them behind the skirt.
      p.armUR = 1.2; p.armUL = 1
      p.armFR = -3.6 + dir * .8; p.armFL = -3.6 - dir * .8
      p.handR = p.handL = -3
      p.armWaveScale = .35
      break
    case 'wink':
      p.headRot = 3.6 + breath * .45
      p.bellTilt = -2
      p.floatY = -6
      break
    case 'sleepy':
    case 'drowsy': {
      p.floatY = 14 + breath * 4.5; p.chestY = 3.8
      p.chestRot = 0.55 + breath * 0.30
      p.neckRot = 1.1
      p.headRot = name === 'sleepy' ? 1.05 : 2.2
      p.tuck = 4.0
      p.pitchBias = name === 'sleepy' ? .27 : .16
      p.shRY = 4.2; p.shLY = 5.2
      p.armUR = 1.0; p.armUL = 0.6; p.armFR = -0.6; p.armFL = -0.8
      p.handR = -4.4; p.handL = -4.8
      p.bellTilt = -2.0; p.bellOpen = 0.09; p.wingSpread = -1.4; p.legSpread = 0.4
      p.tideScale = 0.92; p.armWaveScale = 0.78
      break
    }
    case 'dizzy': {
      const sway = still ? 0 : Math.sin(t * 1.24 - .9) * .64
      const bob = still ? 0 : Math.sin(t * 2.4)
      p.floatY = 5 + bob * 6.5; p.chestY = 2.4; p.pelvisRot = breath * 0.75
      p.chestRot = sway * 0.9
      p.neckRot = sway * 1.6; p.headRot = sway * 5.8; p.headX = sway * 3.0; p.tuck = 3.0
      p.yawBias = sway * 0.40; p.pitchBias = 0.14 + bob * 0.16
      p.shRY = -1.0 + breath * 2.4; p.shLY = -1.0 - breath * 2.4
      p.armUR = 5.8 + sway * 2.8; p.armUL = 6.4 - sway * 2.8
      p.armFR = 4.0 + sway * 2.4; p.armFL = 4.4 - sway * 2.4
      p.handR = 5.8 + sway * 3.2; p.handL = 6.2 - sway * 3.2
      p.bellTilt = -breath * 3.8; p.bellOpen = -0.06; p.wingSpread = 2.6; p.legSpread = 0.9
      p.armWaveScale = 0.94
      break
    }
    case 'overload':
      p.floatY = 7; p.chestY = 3.4; p.tuck = 5.4; p.pitchBias = 0.30
      p.shRY = p.shLY = -3.8
      p.armUR = -1.4; p.armUL = -1.2; p.armFR = -1.0; p.armFL = -0.9
      p.handR = -4.0; p.handL = -3.6
      p.bellOpen = 0.32; p.wingSpread = -3.2
      p.tideScale = 0.5; p.armWaveScale = 0.42
      break
    case 'weary':
      p.floatY = 15; p.chestY = 3.4; p.tuck = 3.2; p.pitchBias = 0.18
      p.shRY = p.shLY = 3.8
      p.armUR = p.armUL = -0.4; p.armFR = p.armFL = -0.8
      p.handR = p.handL = -3.6
      p.bellOpen = 0.06; p.wingSpread = -2.0
      p.tideScale = 0.5; p.armWaveScale = 0.40
      break
    case 'hollow':
      p.floatY = 24; p.chestY = 6; p.tuck = 7.0; p.pitchBias = 0.44
      p.shRY = p.shLY = 6.2
      p.armUR = p.armUL = -1.4; p.armFR = p.armFL = -1.0
      p.handR = p.handL = -4.8
      p.bellOpen = 0.16; p.wingSpread = -3.6
      p.tideScale = 0.28; p.armWaveScale = 0.25
      break
  }
  return p
}
const CALM_POSTURE = moodPostureTarget('calm', 0, 0, true)

function initialBody() {
  return { cue: '', aimX: 0, age: 0, tapAge: Infinity, temporary: false, quiet: false, speechPulse: false,
    floatY: 0, chestX: 0, chestY: 0, lean: 0, tuck: 0, shoulderY: 0, gazeY: 0,
    nodPitch: 0, shakeYaw: 0, bellNod: 0, bellShake: 0, squash: 0, armBloom: 0 }
}

// Spend only the remaining travel when the eyes and the gesture turn toward the same edge.
function offsetGaze(look, offset) {
  const base = clamp(look, -1, 1)
  const room = 1 - Math.max(0, base * Math.sign(offset))
  return base + clamp(offset, -1, 1) * room
}

// A single stroke with a defined accent and a slower release, timed in seconds.
function accent(t, from, peak, to) {
  return t < peak ? smoothstep((t - from) / (peak - from)) : 1 - smoothstep((t - peak) / (to - peak))
}

// Smooth propulsion lift lagging the bell contraction stroke
function jellyLift(phase) {
  const u = ((phase % 1) + 1) % 1
  return (
    Math.sin(u * Math.PI * 2 - 1.15) * 0.74 +
    Math.sin(u * Math.PI * 4 - 2.45) * 0.21 +
    Math.sin(u * Math.PI * 6 - 0.5) * 0.05
  )
}

function buildRigKinematics(bonesSpec) {
  const byId = new Map(bonesSpec.map((b) => [b.boneId, b]))
  const worldRestDeg = new Map()
  const resolveDeg = (id) => {
    if (worldRestDeg.has(id)) return worldRestDeg.get(id)
    const b = byId.get(id)
    const deg = (b?.parentBoneId ? resolveDeg(b.parentBoneId) : 0) + (b?.restRotation ?? 0)
    worldRestDeg.set(id, deg)
    return deg
  }
  for (const b of bonesSpec) resolveDeg(b.boneId)
  return { byId, worldRestDeg }
}

function canvasDeltaToParentLocal(dx, dy, parentWorldRestDeg) {
  const rad = -parentWorldRestDeg * DEG
  const c = Math.cos(rad)
  const s = Math.sin(rad)
  return { x: dx * c - dy * s, y: dx * s + dy * c }
}

const STATE_PRESETS = {
  drift: {
    pulseFreq: 1 / 3.85,
    amp: 1.04,
    floatPx: 14.0,
    glowBase: 0.24,
    glowPulse: 0.24,
    dropletRate: 0.38,
    bubbleRate: 0.9,
  },
  bloom: {
    pulseFreq: 1 / 2.88,
    amp: 1.38,
    floatPx: 19.5,
    glowBase: 0.32,
    glowPulse: 0.38,
    dropletRate: 0.85,
    bubbleRate: 1.85,
  },
  deep: {
    pulseFreq: 1 / 5.15,
    amp: 0.70,
    floatPx: 9.5,
    glowBase: 0.28,
    glowPulse: 0.16,
    dropletRate: 0.2,
    bubbleRate: 0.5,
  },
  strained: {
    pulseFreq: 1 / 2.65,
    amp: 0.62,
    floatPx: 6.5,
    glowBase: 0.30,
    glowPulse: 0.16,
    dropletRate: 0.38,
    bubbleRate: 0.9,
  },
}

const DRIP_ANCHORS = {
  inner: [448, 322],
  right: [396, 796],
  bead: [382, 862],
  left: [1345, 766],
}

// Exact rest geometry of the 3-segment glass-touch right arm & 8 interior glass-contact pads
// (5 flattened fingertips + upper palm + thenar + hypothenar, all verified 100% inside the hand outline)
const GLASS_ARM = {
  shRest: [680.0, 875.0],
  elbRest: [582.0, 1110.0],
  wrRest: [683.0, 983.0],
  L1: Math.hypot(582.0 - 680.0, 1110.0 - 875.0),
  L2: Math.hypot(683.0 - 582.0, 983.0 - 1110.0),
  A1: Math.atan2(1110.0 - 875.0, 582.0 - 680.0),
  A2: Math.atan2(983.0 - 1110.0, 683.0 - 582.0),
  palmRest: [714.0, 912.0],
  axisTip: [698.0, 798.0],
  restAxisAngle: Math.atan2(798.0 - 912.0, 698.0 - 714.0),
  tipPads: [
    { pt: [640.0, 853.0], rx: 6.0, ry: 12.5, rot: -0.44, delay: 0.05, w: 0.88 }, // pinky
    { pt: [666.5, 811.0], rx: 6.2, ry: 15.0, rot: -0.14, delay: 0.02, w: 0.95 }, // ring
    { pt: [698.0, 798.0], rx: 7.5, ry: 17.5, rot: -0.06, delay: 0.00, w: 1.00 }, // middle (touches first)
    { pt: [745.0, 799.0], rx: 8.0, ry: 18.5, rot:  0.16, delay: 0.01, w: 0.98 }, // index
    { pt: [788.0, 892.0], rx: 8.0, ry: 16.0, rot:  0.84, delay: 0.06, w: 0.94 }, // thumb
  ],
  palmPads: [
    { pt: [704.0, 887.0], rx: 34.0, ry: 15.0, rot: -0.15, delay: 0.00, w: 0.86 }, // upper metacarpal cushion
    { pt: [738.0, 935.0], rx: 20.0, ry: 32.0, rot:  0.54, delay: 0.03, w: 0.96 }, // thenar (thumb base)
    { pt: [684.0, 938.0], rx: 16.5, ry: 29.0, rot: -0.22, delay: 0.05, w: 0.90 }, // hypothenar (outer palm)
  ],
}

function wrapDeg180(deg) {
  let d = deg
  while (d > 180) d -= 360
  while (d <= -180) d += 360
  return d
}

// Exact 2D affine FK along root -> pelvis -> waist -> spine -> chest -> shoulder_r
// Returns live canvas position of shoulder_r end (glass arm socket) & cumulative rotation delta
function evalShoulderSocketWorld(kin, bones) {
  const chain = ['root', 'pelvis', 'waist', 'spine', 'chest', 'shoulder_r']
  let a = 1, b = 0, c = 0, d = 1, tx = 0, ty = 0
  let rotDeltaSum = 0
  let lastLen = 0
  for (const id of chain) {
    const spec = kin.byId.get(id)
    if (!spec) continue
    const ov = bones[id] ?? {}
    const lx = (spec.x ?? 0) + (ov.x ?? 0)
    const ly = (spec.y ?? 0) + (ov.y ?? 0)
    const drot = ov.rotation ?? 0
    rotDeltaSum += drot
    const rad = ((spec.restRotation ?? 0) + drot) * DEG
    const cr = Math.cos(rad), sr = Math.sin(rad)
    const sx = ov.scaleX ?? 1, sy = ov.scaleY ?? 1
    const la = cr * sx, lb = sr * sx, lc = -sr * sy, ld = cr * sy
    const na = a * la + c * lb
    const nb = b * la + d * lb
    const nc = a * lc + c * ld
    const nd = b * lc + d * ld
    const ntx = a * lx + c * ly + tx
    const nty = b * lx + d * ly + ty
    a = na; b = nb; c = nc; d = nd; tx = ntx; ty = nty
    lastLen = spec.length ?? 0
  }
  const scale = Math.sqrt(Math.max(1e-6, Math.abs(a * d - b * c)))
  return {
    x: a * lastLen + tx,
    y: b * lastLen + ty,
    rotDelta: rotDeltaSum,
    scale,
  }
}

// Analytical 2-bone 2D IK for arm_r_glass_upper + arm_r_glass_forearm + upright glass-pinned palm
function solveGlassArmIK(shX, shY, shRotDeltaDeg, targetX, targetY, scale) {
  const l1 = GLASS_ARM.L1 * scale
  const l2 = GLASS_ARM.L2 * scale
  const dx = targetX - shX
  const dy = targetY - shY
  const rawD = Math.hypot(dx, dy)
  // Softly guard folded-elbow and full-extension boundaries so elbow never snaps or flips
  const dMin = Math.abs(l1 - l2) + 8.5 * scale
  const dMax = l1 + l2 - 16.0 * scale
  const d = clamp(rawD, dMin, dMax)
  const phi = Math.atan2(dy, dx)
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / Math.max(1e-6, 2 * l1 * d), -1, 1)
  // Rest elbow sits screen-left/below shoulder->wrist (A1 > phi), so +acos preserves anatomical bend
  const a1 = phi + Math.acos(cosA)
  const elbX = shX + Math.cos(a1) * l1
  const elbY = shY + Math.sin(a1) * l1
  const invRaw = rawD > 1e-6 ? d / rawD : 0
  const twX = shX + dx * invRaw
  const twY = shY + dy * invRaw
  const a2 = Math.atan2(twY - elbY, twX - elbX)
  const upper = softRange(wrapDeg180((a1 - GLASS_ARM.A1) / DEG - shRotDeltaDeg), -16, 16)
  const fore = softRange(wrapDeg180((a2 - GLASS_ARM.A2) / DEG - (shRotDeltaDeg + upper)), -20, 20)
  // Counter-rotate hand so the 5 fingertips stay serenely upright on the glass pane
  const hand = softRange(wrapDeg180(-(shRotDeltaDeg + upper + fore) * 0.92), -20, 20)
  return { upper, fore, hand }
}

export default function createPerformance(ctx) {
  const { puppet, size, back, front } = ctx
  const kin = buildRigKinematics(puppet.spec.bones)

  // Underwater viscous damping (zeta ~ 0.85..0.95 -> silky fluid glide, generous maxVal to prevent hard-clamp sticking)
  const springs = {
    bellTilt: createSpring(16, 6.4, 16),

    // Back hair 3-bone chain (silky heavily-damped underwater drape, zeta ~ 0.94)
    hairBack2: createSpring(15, 7.4, 22),
    hairBack3: createSpring(12, 6.6, 24),

    // Long hair-wings 4-bone smooth conduction chains (high viscous drag, zero stiff snapping)
    wingR2: createSpring(15, 7.6, 22),
    wingR3: createSpring(11.5, 6.6, 24),
    wingR4: createSpring(9.0, 5.8, 24),

    wingL2: createSpring(15, 7.6, 22),
    wingL3: createSpring(11.5, 6.6, 24),
    wingL4: createSpring(9.0, 5.8, 24),

    // Sidelocks + teardrop tips (soft gravity-draped tendrils)
    sideR1: createSpring(18, 8.2, 16),
    sideR2: createSpring(14, 7.2, 18),
    sideR3: createSpring(11, 6.4, 20),

    sideL1: createSpring(18, 8.2, 16),
    sideL2: createSpring(14, 7.2, 18),
    sideL3: createSpring(11, 6.4, 20),

    // Front bangs (subtle cohesive root sway; tip softness handled by deform)
    bangC: createSpring(24, 9.2, 8),
    bangR: createSpring(22, 8.8, 9),
    bangL: createSpring(22, 8.8, 9),

    // Graduated critically-damped underwater arm cascade (graceful jellyfish follow-through: shoulder -> elbow -> feathered wrist)
    upperArmR: createSpring(20, 8.6, 36),
    forearmR: createSpring(15, 7.0, 36),
    handR: createSpring(11.5, 5.8, 38),

    upperArmL: createSpring(20, 8.6, 36),
    forearmL: createSpring(15, 7.0, 36),
    handL: createSpring(11.5, 5.8, 38),

    // Floating legs pendulum
    thighR: createSpring(15, 5.8, 18),
    shinR: createSpring(13, 5.2, 20),
    footR: createSpring(12, 4.8, 22),

    thighL: createSpring(15, 5.8, 18),
    shinL: createSpring(13, 5.2, 20),
    footL: createSpring(12, 4.8, 22),

    // Hanging bell droplets (lively surface-tension elasticity)
    dripInnerRot: createSpring(24, 3.6, 24),
    dripInnerStretch: createSpring(48, 5.4, 0.22),

    dripRightRot: createSpring(20, 3.2, 28),
    dripRightStretch: createSpring(42, 4.8, 0.24),

    dripLeftRot: createSpring(16, 2.9, 26),
    dripLeftStretch: createSpring(35, 4.4, 0.24),

    dripBeadX: createSpring(14, 2.8, 24),
    dripBeadY: createSpring(18, 3.0, 26),
    dripBeadJelly: createSpring(44, 4.4, 0.16),

    // ACGN Live2D jelly-eye springs
    eyeJelly: createSpring(185, 9.4, 0.075),
    hiJellyX: createSpring(125, 7.6, 3.5),
    hiJellyY: createSpring(125, 7.6, 3.5),

    // Three-tier vestibular follow springs (snappy eyes -> lively head -> buoyant water-mass body)
    headLookX: createSpring(26, 9.6, 1.4),
    headLookY: createSpring(26, 9.6, 1.4),
    bodyLookX: createSpring(9.5, 5.8, 1.4),
    bodyLookY: createSpring(9.5, 5.8, 1.4),

    // Contact tilt and glow
    tapTilt: createSpring(38, 11.8, 12.0),
    tapGlow: createSpring(22, 6.4, 0.72),

    // Glass-touch 3-part arm IK smoothing springs (crisp critically-damped tracking -> zero lag or overshoot)
    glassUpper: createSpring(95, 19.5, 28.0),
    glassFore: createSpring(95, 19.5, 34.0),
    glassHand: createSpring(90, 19.0, 32.0),
  }

  // Unconditionally-stable exponential cascaded lag bank (powers washout fluid drag & bell added mass)
  function createCascade(taus) {
    const s = taus.map(() => 0)
    return {
      s,
      reset() {
        for (let i = 0; i < s.length; i++) s[i] = 0
      },
      step(input, dtSec) {
        if (dtSec === 0 && !face.first) return s
        let prev = input
        for (let i = 0; i < s.length; i++) {
          const alpha = dtSec > 0 ? 1 - Math.exp(-dtSec / taus[i]) : 1
          s[i] += (prev - s[i]) * alpha
          prev = s[i]
        }
        return s
      },
    }
  }

  // 4-stage cascaded washout chains for underwater S-wave hair lag (crown -> shoulder -> mid -> flare -> tip)
  const hairRotLag = createCascade([0.16, 0.24, 0.34, 0.46])
  const hairPosLag = createCascade([0.16, 0.24, 0.34, 0.46])
  const wingYawLag = createCascade([.52])
  // Heavy fluid added-mass lag for the giant water-filled jellyfish canopy
  const bellMassRot = createCascade([0.52])
  const bellMassX = createCascade([0.46])
  const bellMassY = createCascade([0.42])

  let state = 'calm'
  let baseOverrides = {}
  let reaction = null
  let accentFace = null
  let gesture = null
  let light = initialLight()
  let speaking = 0
  let hostPointer = false
  let still = false
  let vitals = { hyd: 100, press: 0, cycle: 1 }
  let face = initialFace()
  let contact = initialContact()
  let body = initialBody()
  let posture = zeroPosture()
  function initialGlassTouch() {
    return {
      active: false,
      progress: 0,
      holdRemaining: 0,
      pressLevel: 0.88,
      kissTriggered: false,
      kissAge: 9,
      pointerNear: 0,
      holdGlassTime: 0,
      heldByPointer: false,
      seeded: false,
      vaporAge: 9,
      vaporSnap: null,
    }
  }
  let glassTouch = initialGlassTouch()
  function initialGreeting() {
    return { active: false, age: 0, duration: 2.35, style: 'wave', side: 1, ackWindow: 0, acked: false }
  }
  function initialThinking() {
    return { mode: null, active: false, weight: 0, age: 0, lastBubbleSec: -99 }
  }
  function initialHoverGlass() {
    return { dwell: 0, active: false, noticing: false, anchorX: 0, anchorY: 0, cooldown: 0 }
  }
  let greeting = initialGreeting()
  let thinking = initialThinking()
  let hoverGlass = initialHoverGlass()

  function releaseGlass() {
    if (contact.down) contact.waitForLift = true
    glassTouch.active = false
    glassTouch.heldByPointer = false
    glassTouch.holdRemaining = 0
    glassTouch.holdGlassTime = 0
    if (still) glassTouch.progress = 0
    hoverGlass.active = false
    hoverGlass.dwell = 0
    hoverGlass.noticing = false
    greeting.ackWindow = 0
  }

  function endInteraction() {
    releaseGlass()
    greeting.active = false
    contact.kind = ''
    contact.held = 0
  }

  function setThinkingMode(raw) {
    const mode = typeof raw === 'string' && Object.hasOwn(THINK_MODES, raw) ? raw : null
    if (mode) {
      if (thinking.mode !== mode) {
        thinking.age = 0
        thinking.lastBubbleSec = simTimeSec
      }
      thinking.mode = mode
      thinking.active = true
      if (still) thinking.weight = 1
      endInteraction()
    } else {
      thinking.active = false
      if (still) {
        thinking.weight = 0
        thinking.mode = null
      }
    }
  }

  function startGreeting(payload) {
    const opts = payload && typeof payload === 'object' ? payload : null
    if (thinking.active || reaction || contact.down || glassTouch.active) return
    const playful = canPlay(state, vitals)
    let style = opts?.style
    if (style === 'glass' && (!glassAvailable || opts.allowGlass === false)) return
    if (style !== 'wave' && style !== 'glass' && style !== 'shy') {
      style = !playful || vitals.cycle >= 7 ? 'shy' : 'wave'
    }
    const side = opts?.side === -1 ? -1 : opts?.side === 1 ? 1 : (rand() < 0.72 ? 1 : -1)
    greeting = {
      active: true,
      age: 0,
      duration: style === 'glass' ? 2.85 : style === 'shy' ? 2.1 : 2.60,
      style,
      side,
      ackWindow: 3.4,
      acked: false,
    }
    if (!still && face.phase === 'idle' && layeredEye(face.eye)) requestBlink(0.20)
    if (style === 'wave') {
      springs.tapGlow.vel = Math.max(springs.tapGlow.vel, 1.55)
      if (impulses.length < 4) impulses.push({ age: 0, strength: 0.34 })
      if (playful) {
        react('happy', 2.6, { body: 'open', symbol: 'note' }, 0.45)
        reaction.aimX = side * 0.22
      }
      if (fxAmbient) {
        spawnBubble(side > 0 ? 1140 : 540, 1380, 0.85)
        spawnBubble(side > 0 ? 1190 : 490, 1440, 0.65)
      }
    } else if (style === 'glass') {
      springs.tapGlow.vel = Math.max(springs.tapGlow.vel, 1.65)
      if (playful) {
        react('curious', 2.85, { body: 'peek', symbol: '' }, 0.76)
        reaction.aimX = -0.25
      }
      if (!still && vitals.cycle < 8) {
        glassTouch.active = true
        glassTouch.heldByPointer = false
        glassTouch.holdRemaining = 2.65
        glassTouch.pressLevel = 0.88
        if (glassTouch.progress < 0.5) glassTouch.kissTriggered = false
        glassTouch.vaporAge = 9
      }
    } else {
      springs.tapGlow.vel = Math.max(springs.tapGlow.vel, 0.90)
      body.cue = ''
      react(state, 1.9, { body: 'nestle' }, 0.65)
    }
  }

  function acknowledgeGreeting() {
    if (greeting.ackWindow <= 0 || greeting.acked || !canPlay(state, vitals)) return false
    greeting.acked = true
    greeting.ackWindow = 0
    springs.tapGlow.vel = Math.max(springs.tapGlow.vel, 2.1)
    if (impulses.length < 4) impulses.push({ age: 0, strength: 0.45 })
    react('happy', 2.2, { eye: 'squeeze', brow: 'happy', mouth: 'smile_open', symbol: 'heart', body: 'open' }, 0.88)
    if (fxAmbient) {
      for (let i = 0; i < 3; i++) spawnBubble(844 + (i - 1) * 140, 1460, 0.95)
    }
    return true
  }

  function stepPosture(name, dir, t, dt, strength, cue) {
    const poseName = name === 'blank' && vitals.cycle >= 7 ? 'hollow' : name
    const target = moodPostureTarget(poseName, dir, t, still)
    if (cue === 'hands_back' && !glassTouch.active) {
      // Ease the wrists behind the skirt independently of the expression.
      const reach = still ? 1 : 1 - smoothstep((body.age - 1.15) / .85)
      const arms = { armUR: -2.4, armUL: -2.6, armFR: -13 + dir * .8, armFL: -13 - dir * .8,
        handR: -5.5, handL: -4.8, shRY: -4, shLY: -4, armWaveScale: .25 }
      for (const k of Object.keys(arms)) target[k] += reach * (arms[k] - target[k])
    }
    if (cue === 'shake' || cue === 'turn_away') target.yawBias *= .24
    if (cue === 'freeze') {
      const settle = .1 + .9 * smoothstep((body.age - .68) / .56)
      target.tideScale *= settle
      target.armWaveScale *= settle
    }
    const rate = name === 'shock' ? 16 : name === 'sparkle' || name === 'happy' ? 8.5 : name === 'curious' || name === 'puzzled' || name === 'yummy' || name === 'squeeze' ? 7.5 : 5.5
    const alpha = still || face.first ? 1 : dt > 0 ? 1 - Math.exp(-rate * dt) : 0
    for (const k of POSTURE_KEYS) {
      const value = CALM_POSTURE[k] + strength * (target[k] - CALM_POSTURE[k])
      posture[k] += (value - posture[k]) * alpha
    }
    posture.strength += (strength - posture.strength) * alpha
  }

  function initialFace() {
    return { first: true, name: '', tiltDir: 1, gazeBiasScale: 1, age: 0, eye: 'live', brow: 'live', phase: 'idle', phaseTime: 0, startClose: 0, close: 0, squint: 0, focus: 0,
      browWeights: { live: 1 }, browFrom: null, browTime: 0, closedFrom: '', closedU: 1,
      mouth: 'default', from: 'default', mouthU: 1, talkTime: 0, talkTail: 0, marks: {}, blush: 0, strain: 0,
      warmth: 1, hatch: 0, wink: 0, smile: 0, heart: 0, puff: 0, gaze: 1, glance: 0, light: 1 }
  }
  function initialContact() {
    return { down: false, waitForLift: false, kind: '', held: 0, pressure: 0, cheek: 0, x: 844, y: 200 }
  }
  function react(name, seconds, overrides = {}, strength = 1) {
    reaction = { name, remaining: seconds, overrides, strength }
  }
  function validName(name) {
    if (Object.hasOwn(EXPRESSIONS, name)) return name
    return Object.hasOwn(ALIASES, name) ? ALIASES[name] : 'calm'
  }
  function channels(payload) {
    const out = {}
    if (EYES.has(payload.eye)) out.eye = payload.eye
    if (BROWS.has(payload.brow)) out.brow = payload.brow
    if (MOUTHS.includes(payload.mouth)) out.mouth = payload.mouth
    if (BODY_CUES.has(payload.body)) out.body = payload.body
    if (LIGHTS.includes(payload.glow) && payload.glow !== 'pulse' && payload.glow !== 'flicker') out.glow = payload.glow
    for (const key of ['blush', 'strain']) {
      if (Number.isFinite(payload[key])) out[key] = clamp(payload[key], 0, 1)
    }
    return out
  }

  // Sustained colour and short signals share the same material, but run on separate clocks.
  function initialLight() {
    return { age: Infinity, flash: '', warm: 0, bright: 0, soft: 0, shimmer: 0 }
  }

  function startFlash(kind) {
    if (still) return
    light.flash = kind
    light.age = 0
  }

  function stepLight(glow, name, dt) {
    light.age += dt
    const ease = still || face.first ? 1 : 1 - Math.exp(-dt * 5)
    for (const key of ['warm', 'bright', 'soft']) {
      light[key] += ((key === glow ? 1 : 0) - light[key]) * ease
    }
    const strain = name === 'overload' ? .48 : 0
    const wobble = light.flash === 'flicker' ? accent(light.age, 0, .17, 1.28) : 0
    const ripple = still ? 0 : .31 * Math.sin(simTimeSec * 12) + .15 * Math.sin(simTimeSec * 19)
    light.shimmer = Math.max(strain, wobble) * (.54 + ripple)
  }

  function pulseAt(delay) {
    if (light.flash !== 'pulse' || still) return 0
    const t = light.age - delay
    return accent(t, 0, .19, .67) + .38 * accent(t, .40, .58, 1.06)
  }

  // Fade the assembled body once. Per-slice alpha exposes the hidden ends of joints.
  function fadeBody(amount) {
    const style = puppet.canvas?.style
    if (!style) return
    if (amount < .004) {
      if (style.maskImage) style.maskImage = ''
      return
    }
    const [, chin] = puppet.projectRestPoint('face', [844, 770])
    const neck = Math.round(chin * 100 / size.height)
    const chest = (1 - .18 * amount).toFixed(3)
    const hem = (1 - .24 * amount).toFixed(3)
    const mask = `linear-gradient(#000 ${neck}%, rgba(0,0,0,${chest}) ${neck + 9}%, rgba(0,0,0,${hem}) 64%)`
    if (style.maskImage !== mask) style.maskImage = mask
  }

  function gelLight(breath) {
    const warm = light.warm
    const bright = light.bright
    if (warm + bright + light.shimmer < .004 && !(light.flash === 'pulse' && light.age < 1.5)) return
    const power = face.light * (1 - .26 * light.soft)
    // The pulse reaches the rim, skirt and fingertips in sequence.
    const wave = (delay, gain) => {
      const swell = still ? 0 : Math.sin(simTimeSec * 2.3 - delay * 4)
      const base = warm * (.52 + .04 * breath) + bright * (.54 + .07 * swell)
      return clamp(power * (gain * (base + .44 * light.shimmer) + .68 * pulseAt(delay)), 0, 1)
    }
    const crown = wave(0, 1)
    const rim = wave(.14, .92)
    const skirt = wave(.24, .87)
    const tips = wave(.36, .65)
    const color = [108 + 147 * warm, 243 - 44 * warm, 234 - 109 * warm].map(Math.round)
    // Lighten the painted membranes in their own UVs, under the hair and face.
    const gloss = (strength, y) => ({
      dirX: 1, shadeOpacity: 0, specularShift: 0,
      specularColor: (color[0] << 16) | (color[1] << 8) | color[2],
      specularCenter: [.5, y], specularRadius: [.72, .68], specularOpacity: .39 * strength,
    })
    const shading = { bell_ribs: gloss(crown, .49), bell_rim: gloss(rim, .45), skirt: gloss(skirt, .52) }
    return { crown, rim, skirt, tips, color: color.join(','), shading }
  }

  function drawInnerLight(g, glass, emission) {
    if (!emission || typeof puppet.projectRestPoint !== 'function') return
    const { crown, rim, skirt, tips, color } = emission
    const scale = vitals.cycle >= 8 ? .84 : vitals.cycle === 7 ? .92 : vitals.cycle === 2 ? .88 : 1
    function glowAt(layer, point, rx, ry, strength) {
      if (strength < .004) return
      const [x, y] = puppet.projectRestPoint(layer, point)
      g.save()
      g.translate(x, y)
      g.scale(rx * scale, ry * scale)
      g.globalAlpha = strength
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      grad.addColorStop(0, 'rgba(254,255,235,.95)')
      grad.addColorStop(.32, 'rgba(' + color + ',.69)')
      grad.addColorStop(.7, 'rgba(' + color + ',.22)')
      grad.addColorStop(1, 'rgba(' + color + ',0)')
      g.fillStyle = grad
      g.fillRect(-1, -1, 2, 2)
      g.restore()
    }
    glowAt('bell_ribs', [844, 266], 346, 175, crown * .81)
    glowAt('bell_rim', [496, 515], 184, 226, rim * .69)
    glowAt('bell_rim', [1192, 515], 184, 226, rim * .69)
    glowAt('skirt', [844, 1250], 271, 284, skirt * .74)
    glowAt('arm_l_hand', [1280, 1462], 107, 93, tips)
    glowAt('arm_r_hand', [408, 1482], 107, 93, tips * (1 - glass))
    glowAt('arm_r_glass_hand', GLASS_ARM.palmRest, 106, 110, tips * glass)
  }

  function stepBody(cue, temporary, aimX, name, dt, strength) {
    if (body.cue !== cue || body.temporary !== temporary || body.quiet || still) {
      const resume = body.temporary && !temporary
      body.age = still || body.quiet || resume ? 3 : 0
      body.cue = cue
      body.temporary = temporary
      body.aimX = aimX
    }
    const direction = reaction?.aimX ?? body.aimX
    if (body.age === 0 && dt > 0) {
      const push = { bounce: .85, double: .55, flinch: .85, shake: .25 }[cue]
      if (push && impulses.length < 4 && !impulses.some(i => i.age < .16)) {
        impulses.push({ age: 0, strength: push * strength, bodyLift: true })
      }
      if (cue === 'bounce') {
        springs.tapGlow.vel += 1.6
        if (fxAmbient) {
          for (let i = 0; i < 4; i++) spawnBubble(844, 1520, 1.05)
        }
      } else if (cue === 'nod' || cue === 'agree') {
        if (face.eye === 'live' && face.phase === 'idle') requestBlink(.26)
      } else if (cue === 'shake') {
        if (face.eye === 'live' && face.phase === 'idle') requestBlink(.19)
      }
    }
    body.age += dt
    const t = body.age
    let floatY = 0, chestX = 0, chestY = 0, lean = 0, tuck = 0, shoulderY = 0, gazeY = 0
    let nodPitch = 0, shakeYaw = 0, bellNod = 0, bellShake = 0, squash = 0, armBloom = 0
    let rate = 15, doze = 0
    switch (cue) {
      case 'double': {
        const first = accent(t, 0, .16, .29), echo = accent(t, .28, .44, .71)
        floatY = -20 * first - 11.0 * echo
        lean = 2.2 * first - 1.2 * echo
        chestX = 5.0 * first - 2.6 * echo
        chestY = -3.2 * first - 1.8 * echo
        shoulderY = -3.8 * first - 2.2 * echo
        nodPitch = -.18 * first - .12 * echo
        squash = -.018 * first - .012 * echo
        armBloom = 5.5 * first + 3.2 * echo
        rate = 32
        break
      }
      case 'peek': {
        // Brisk attentive perk-up (0 px at 65ms, crisp peak at 240ms, graceful return to center by 1.15s).
        const reach = accent(t, .070, .24, 1.15)
        floatY = (name === 'yummy' ? -6.5 : -11.5) * reach
        lean = direction * 2.4 * reach
        chestX = direction * 9.2 * reach
        chestY = (name === 'yummy' ? 1.8 : -2.4) * reach
        shoulderY = -2.8 * reach
        tuck = (name === 'yummy' ? 3.6 : -2.0) * reach
        gazeY = (name === 'yummy' ? .34 : -.06) * reach
        nodPitch = (name === 'yummy' ? .22 : -.20) * reach
        bellNod = (name === 'yummy' ? .22 : -.32) * reach
        armBloom = 3.6 * reach
        rate = 20
        break
      }
      case 'nod': {
        // Earnest 2.5D head-pitch nod over steady shoulders + delayed jellyfish canopy dip follow-through!
        const prep = accent(t, 0, .045, .10)
        const down = accent(t, 0, .165, .45)
        const rebound = accent(t, .30, .48, .74)
        tuck = 8.2 * down - 1.35 * rebound
        gazeY = .34 * down
        nodPitch = -.10 * prep + .82 * down - .15 * rebound
        bellNod = .72 * accent(t, .08, .27, .66) - .16 * accent(t, .44, .64, .92)
        rate = 34
        break
      }
      case 'agree': {
        // Two nods. The second is softer, with a delayed canopy dip.
        const n1 = accent(t, 0, .15, .38)
        const n2 = accent(t, .34, .50, .78)
        const lift = accent(t, .36, .62, 1.05)
        tuck = 7.6 * n1 + 5.2 * n2 - 1.1 * accent(t, .68, .86, 1.08)
        nodPitch = .78 * n1 + .58 * n2 - .14 * accent(t, .68, .86, 1.08)
        gazeY = .30 * n1 + .22 * n2
        chestY = 2.2 * n1 - 2.0 * lift
        floatY = 1.6 * n1 - 1.3 * lift
        lean = .6 * n2
        bellNod = .65 * accent(t, .09, .26, .52) + .52 * accent(t, .43, .61, .95)
        rate = 30
        break
      }
      case 'shake': {
        // Organic 3-stroke decaying 2.5D head-shake ("不要 / 才没有") + water-lagging canopy & hair follow-through!
        const s1 = accent(t, 0, .12, .27)
        const s2 = accent(t, .22, .38, .56)
        const s3 = accent(t, .49, .64, .86)
        const hold = accent(t, 0, .20, .86)
        shakeYaw = -.84 * s1 + .90 * s2 - .54 * s3
        lean = 2.0 * s1 - 2.2 * s2 + 1.3 * s3
        tuck = 3.2 * hold
        nodPitch = .12 * hold
        shoulderY = -2.2 * accent(t, 0, .18, .75)
        armBloom = -2.8 * accent(t, 0, .20, .80)
        bellShake = -.75 * accent(t, .08, .22, .42) + .80 * accent(t, .30, .48, .68) - .45 * accent(t, .58, .74, .98)
        rate = 32
        break
      }
      case 'droop':
        floatY = 12.0; chestY = 4.6; shoulderY = 3.6; tuck = 8.2; gazeY = .52; nodPitch = .22; rate = 4
        break
      case 'flinch': {
        const recoil = accent(t, 0, .09, .49)
        shoulderY = -7.6 * recoil
        chestY = -4.2 * recoil
        tuck = 8.8 * recoil
        nodPitch = .16 * recoil
        armBloom = -2.6 * recoil
        squash = .018 * recoil
        rate = 40
        break
      }
      case 'open': chestY = -2.8; tuck = -1.6; nodPitch = -.06; armBloom = 2.2 * accent(t, .06, .45, 1.2); rate = 13; break
      case 'brace': shoulderY = -4.2; tuck = 4.0; nodPitch = .12; break
      case 'rest':
        if (name !== 'drowsy') { rate = 13; break }
        // The resting face occasionally dips once. Explicit sleep adds a second, deeper dip.
      case 'sleep': {
        if (name !== 'sleepy' && name !== 'drowsy') {
          const settle = accent(t, .05, .48, 1.12)
          tuck = 4 + 3.6 * settle; chestY = 2.2; gazeY = .28; nodPitch = .16 * settle
          rate = 5
          break
        }
        // The lids lead the chin. A second, slower dip catches her mid-recovery.
        const deep = name === 'sleepy' || cue === 'sleep'
        const phase = deep ? t : (face.age + dt) % 5.2
        const dip = deep
          ? accent(phase, .42, .71, 1.43) + .84 * accent(phase, 1.30, 1.59, 2.62)
          : accent(phase, .83, 1.12, 1.74)
        const nod = still || thinking.active || body.quiet ? 0 : dip * (deep ? 1 : .52)
        tuck = 3.2 + 12 * nod
        chestY = 2.2 + 3 * nod
        gazeY = .18 + .28 * nod
        nodPitch = .53 * nod
        bellNod = .34 * nod
        lean = 1.15 * nod
        rate = 19
        if (nod > 0 && face.phase === 'idle' && (face.eye === 'sleepy_slit' || face.eye === 'drowsy')) {
          doze = smoothstep((dip - .10) / (deep ? .62 : .87))
        }
        break
      }
      case 'nestle': lean = direction * 2.4; shoulderY = -2.4; tuck = 2.8; break
      case 'turn_away': {
        const turn = accent(t, 0, .34, 1.54)
        shakeYaw = -face.tiltDir * .58 * turn
        bellShake = -face.tiltDir * .46 * accent(t, .08, .47, 1.64)
        lean = -face.tiltDir * 1.7 * turn
        break
      }
      case 'freeze': {
        const halt = accent(t, 0, .10, .85)
        tuck = 2.6 * halt
        shoulderY = -2.8 * halt
        rate = 36
        break
      }
      case 'pause': lean = direction * 1.4; break
      case 'sway': lean = 2.8 * accent(t, 0, .23, .69) - 1.2 * accent(t, .39, .67, 1.0); break
    }
    // Filling the cheeks belongs to the face, even during a pause or a reply.
    if (name === 'pout' && !still && !body.quiet && !thinking.active) {
      const inhale = accent(face.age, 0, .11, .28)
      shoulderY -= 3.5 * inhale
      chestY -= 2.6 * inhale
      if (!['shake', 'turn_away', 'nod', 'agree'].includes(cue)) {
        const turn = accent(face.age, .09, .32, .87)
        tuck += 2.8 * inhale - 1.7 * turn
        shakeYaw -= face.tiltDir * .20 * turn
        lean -= face.tiltDir * .9 * turn
      }
    }
    // Sparkle and tap share one hop. Keep the underlying gesture and its clock running.
    body.tapAge += dt
    const tapped = cue !== 'bounce' || body.tapAge < t
    const hop = tapped ? body.tapAge : t
    if (hop < 1.10) {
      const amplitude = tapped ? .8 : 1
      const gather = amplitude * accent(hop, 0, .09, .20)
      const rise = amplitude * accent(hop, .085, .24, .61)
      const settle = amplitude * accent(hop, .46, .62, .80)
      floatY += 10.0 * gather - 28.0 * rise + 3.0 * settle
      chestY += 5.5 * gather - 4.8 * rise
      shoulderY += 3.5 * gather - 5.0 * rise
      tuck += 3.8 * gather - 2.8 * rise
      lean += 2.2 * rise - 1.2 * gather
      nodPitch += .22 * gather - .24 * rise
      bellNod += .34 * gather - .32 * amplitude * accent(hop, .13, .32, .74)
      squash += .028 * gather - .010 * rise
      // The hands open a beat after the shoulders lift.
      armBloom += 13.5 * amplitude * accent(hop, .09, .36, 1.10) - 2.4 * gather
      rate = 38
    }
    const ease = still ? 1 : 1 - Math.exp(-rate * dt)
    body.floatY += (strength * floatY - body.floatY) * ease
    body.chestX += (strength * chestX - body.chestX) * ease
    body.chestY += (strength * chestY - body.chestY) * ease
    body.lean += (strength * lean - body.lean) * ease
    body.tuck += (strength * tuck - body.tuck) * ease
    body.shoulderY += (strength * shoulderY - body.shoulderY) * ease
    body.nodPitch += (strength * nodPitch - body.nodPitch) * ease
    body.shakeYaw += (strength * shakeYaw - body.shakeYaw) * ease
    body.bellNod += (strength * bellNod - body.bellNod) * ease
    body.bellShake += (strength * bellShake - body.bellShake) * ease
    body.squash += (strength * squash - body.squash) * ease
    body.armBloom += (strength * armBloom - body.armBloom) * ease
    const gazeRate = cue !== 'nod' && cue !== 'agree' && body.gazeY > gazeY + .08 ? 5 : Math.max(rate, 16)
    body.gazeY += (gazeY - body.gazeY) * (still ? 1 : 1 - Math.exp(-gazeRate * dt))
    return doze
  }
  function touch(kind, pointer = {}) {
    const playful = !thinking.active && canPlay(reaction?.name ?? state, vitals)
    contact.kind = kind
    contact.held = 0
    contact.x = Number.isFinite(pointer.x) ? pointer.x : (kind === 'poke_cheek' ? 940 : 844)
    contact.y = Number.isFinite(pointer.y) ? pointer.y : (kind === 'poke_cheek' ? 650 : 190)
    if (kind === 'pat_bell') {
      contact.pressure = .8
      springs.tapGlow.vel = Math.max(springs.tapGlow.vel, 1.9)
      if (impulses.length < 4) impulses.push({ age: 0, strength: .28 })
      if (playful) react('happy', 3.1)
    } else if (kind === 'poke_cheek') {
      contact.cheek = 1
      if (playful) {
        const mood = ['puzzled', 'yummy', 'squeeze'][Math.floor(rand() * 3)]
        react(mood, 2.8)
        const px = clamp((contact.x - 844) / 145, -1, 1)
        reaction.aimX = Math.abs(px) < 0.2 ? (contact.x >= 844 ? 0.5 : -0.5) : px
      }
      focusContact(contact.x, contact.y, .85)
      springs.tapTilt.vel += (contact.x < 844 ? 18 : -18)
      springs.tapGlow.vel = Math.max(springs.tapGlow.vel, 1.5)
      if (impulses.length < 4) impulses.push({ age: 0, strength: .32 })
    }
  }

  function deferBlink() {
    blinkAge = -1
    pendingDoubleBlink = false
    nextBlinkSec = simTimeSec + 2.8 + rand() * 1.4
  }

  function beginLidTravel(phase) {
    face.phase = phase
    face.phaseTime = 0
    face.startClose = face.close
  }

  function updateEyes(target, dt) {
    const cut = face.eye !== target.eye && target.eye === 'shock'
    if (face.first || still || cut) {
      if (cut && !still && !face.first) springs.eyeJelly.vel += .95
      if (face.eye !== target.eye || face.phase !== 'idle') deferBlink()
      face.eye = target.eye
      face.closedFrom = ''
      face.phase = 'idle'
      face.close = 0
      return
    }
    if (CLOSED.has(face.eye) && CLOSED.has(target.eye) && target.eye !== face.eye) {
      face.closedU = face.closedFrom === target.eye ? 1 - face.closedU : 0
      face.closedFrom = face.eye
      face.eye = target.eye
    }
    if (face.closedFrom) {
      face.closedU = Math.min(1, face.closedU + dt / .14)
      if (face.closedU === 1 || !CLOSED.has(face.eye)) face.closedFrom = ''
    }
    const changed = face.eye !== target.eye
    if (face.phase === 'idle') {
      if (!changed) return
      face.close = prevBlink
      deferBlink()
      beginLidTravel('closing')
    } else if (face.phase === 'opening' && changed) {
      beginLidTravel('closing')
    } else if (face.phase === 'closing' && !changed) {
      beginLidTravel('opening')
    }
    face.phaseTime += dt
    if (face.phase === 'hold') {
      // Every open painting is invisible here. The most recent request wins.
      face.eye = target.eye
      if (face.phaseTime < .019) return
      face.phase = 'opening'
      face.phaseTime -= .019
      face.startClose = 1
    }
    const closing = face.phase === 'closing'
    const end = closing ? 1 : 0
    const folded = CLOSED.has(face.eye)
    const release = target.eye === 'teary' || target.eye === 'wet' || target.eye === 'live' && target.brow === 'flat' ? .235 : .205
    const travel = closing ? (folded ? .085 : .122) : (folded ? .115 : release)
    const duration = travel * Math.abs(end - face.startClose)
    const u = duration > 0 ? Math.min(1, face.phaseTime / duration) : 1
    // Open briskly from the seam, then ease into the last few pixels of travel.
    const curve = smoothstep(closing ? u : 1 - (1 - u) ** 1.45)
    face.close = face.startClose + (end - face.startClose) * curve
    if (u === 1) {
      if (closing) face.eye = target.eye
      face.phase = closing ? 'hold' : 'idle'
      face.phaseTime = Math.max(0, face.phaseTime - duration)
      if (face.phase === 'idle') face.close = 0
    }
  }

  function poseBrows(target, dt, deform) {
    if (target !== face.brow) {
      face.browFrom = face.browWeights
      face.browTime = 0
      face.brow = target
    }
    if (!face.browFrom) return
    face.browTime += dt
    const u = face.first || still ? 1 : Math.min(1, face.browTime / (target === 'high' ? .155 : .225))
    if (u === 1) {
      face.browFrom = null
      face.browWeights = { [target]: 1 }
      return
    }
    const f = smoothstep(u), weights = {}
    for (const [key, weight] of Object.entries(face.browFrom)) {
      const remaining = weight * (1 - f)
      if (remaining > .001) weights[key] = remaining
    }
    weights[target] = (weights[target] ?? 0) + f
    face.browWeights = weights
    const guide = [...BROW_GUIDES[target]]
    for (const [key, weight] of Object.entries(weights)) {
      for (let i = 0; i < guide.length; i++) guide[i] += weight * (BROW_GUIDES[key][i] - BROW_GUIDES[target][i])
    }
    for (const key of Object.keys(weights)) {
      const field = browField(BROW_GUIDES[key], guide)
      if (key === 'live') deform.brow_l = deform.brow_r = { grid: [8, 1], field }
      else deform['expr_brow_' + key] = { grid: [16, 1], field }
    }
    return { brow_expr: weights }
  }

  function poseMouth(base, dt, slots, opacity, deform) {
    if (speaking > 0) {
      face.talkTime += dt
      face.talkTail = .065
    } else if (face.talkTail > 0) {
      face.talkTime += dt
      face.talkTail = Math.max(0, face.talkTail - dt)
    } else {
      face.talkTime = 0
    }
    const activeSpeak = speaking > 0 ? speaking : (face.talkTail > 0 ? .85 : 0)
    // Crisp ~4.2 Hz syllable cadence starting near open peak so even 1–2 char Chinese clauses visibly animate.
    const phase = face.talkTime * 2 * Math.PI / .24 + .72
    const wave = .5 + .5 * Math.sin(phase)
    const mod = .72 + .28 * Math.cos(phase * .37)
    const voice = activeSpeak * wave * mod
    // Every expression — including open-mouth bases (happy, curious, sparkle, yummy, shock) — alternates open <-> closed during speech.
    let openMouth = 'small_o'
    if (['smile_open', 'cat_w', 'cat_plump'].includes(base) || face.name === 'sparkle') openMouth = 'smile_open'
    if (['laugh_soft', 'smile_soft'].includes(base)) openMouth = 'laugh_soft'
    if (['gasp_o', 'panic_open', 'huh', 'drowsy_o'].includes(base)) openMouth = base
    const closedMouth = SPEECH_REST[base] ?? base
    const target = activeSpeak > 0 ? (voice > .34 ? openMouth : closedMouth) : base
    if (still || face.first) {
      face.mouth = face.from = target
      face.mouthU = 1
    }
    if (face.mouthU >= 1 && face.mouth !== target) {
      face.from = face.mouth
      face.mouth = target
      face.mouthU = 0
    }
    face.mouthU = Math.min(1, face.mouthU + dt / .090)
    const u = face.mouthU
    opacity.mouth = 0
    function show(key, alpha, envelope) {
      if (alpha <= 0) return
      const id = key === 'default' ? 'mouth' : 'expr_mouth_' + key
      if (key !== 'default') slots['mouth_' + key] = 'on'
      opacity[id] = alpha
      const purse = key === 'pout_puff' ? face.puff : 0
      const sx = (1 - .32 * envelope - .08 * purse) * (key === 'panic_open' ? .79 : 1)
      const sy = (1 - .46 * envelope) * (key === 'panic_open' ? .74 : 1) * (activeSpeak > 0 && key === openMouth ? .80 + .26 * voice : 1)
      // Keep a slight tilt in the soft laugh and level the two lobes of the cat mouth.
      const tremble = key === 'sad' && face.name === 'teary' && !still
        ? Math.sin(face.age * 21) * Math.exp(-face.age * 1.25) * 1.4 : 0
      const slope = key === 'laugh_soft' ? .045 : key === 'cat_plump' ? .043 : 0
      deform[id] = { grid: [4, 3], field: (_u, _v, x, y) =>
        [(x - 846.5) * (sx - 1), (y - 704) * (sy - 1) + slope * (x - 846.5) - 1.8 * purse + tremble] }
    }
    if (u < 1) {
      const out = smoothstep(u / .52)
      show(face.from, 1 - smoothstep((u - .10) / .42), out)
      const enter = smoothstep((u - .32) / .68)
      show(face.mouth, smoothstep((u - .32) / .36), 1 - enter)
    } else show(face.mouth, 1, 0)
  }

  // Character marks share the projection of the animated head in the game and the workbench.
  function drawEmotion(g, mood, dt) {
    const selected = contact.pressure > .14 && face.name === 'happy' ? 'heart' : mood.symbol
    if (selected && !face.marks[selected]) face.marks[selected] = { weight: 0, age: 0 }
    for (const [kind, item] of Object.entries(face.marks)) {
      const active = kind === selected
      item.weight += ((active ? 1 : 0) - item.weight) * (still ? 1 : 1 - Math.exp(-dt * (active ? 13 : 19)))
      if (!active && item.weight < .015) { delete face.marks[kind]; continue }
      item.age += dt
      const age = still ? .65 : item.age
      g.save()
      g.globalAlpha = item.weight * .96
      g.lineCap = g.lineJoin = 'round'
      if (kind === 'tear') {
        const [x, y] = puppet.projectRestPoint('expr_eyes_teary', [968, 656])
        const u = age % 3.45 / 3.45
        const fall = smoothstep((u - .58) / .42)
        g.translate(x + 2 * fall, y + 51 * fall)
        const grow = .34 + .48 * smoothstep(u / .58)
        g.scale(grow, grow * (1 + .18 * fall))
        g.globalAlpha *= .82 * smoothstep(u / .24) * (1 - smoothstep((u - .78) / .22))
        if (face.eye !== 'teary') g.globalAlpha = 0
        else g.globalAlpha *= 1 - face.close
      } else {
        const anchor = kind.startsWith('think_') ? 'dots' : kind
        const [ax, ay, size] = MARK_ANCHORS[anchor] ?? BUBBLE_ANCHOR
        const [x, y] = puppet.projectRestPoint('face', [ax, ay])
        const pop = still ? 1 : 1 - Math.exp(-age * 8.5) * Math.cos(age * 11)
        const breath = Math.sin(age * (kind === 'bubble' ? 2.2 : 3))
        const rise = kind === 'sweat' ? -18 : 22
        g.translate(x + 3.5 * Math.sin(age * 2), y + rise * (1 - pop) - 5 * breath)
        const scale = size * (.55 + .45 * pop) * (1 + .024 * breath)
        const wobble = still ? 0 : .16 * Math.sin(age * 17) * Math.exp(-age * 6)
        g.scale(scale * (1 - wobble), scale * (1 + wobble))
        g.rotate(-.08 * (1 - pop))
      }
      paintMark(g, kind, age)
      g.restore()
    }
  }

  let blend = { ...STATE_PRESETS.drift }
  let pulsePhase = 0
  let simTimeSec = 0
  let rand = mulberry32(20261122)

  let impulses = []
  let prevRim = { inner: [0, 0], right: [0, 0], left: [0, 0] }
  let lastDripTipR = [408, 845]
  let lastDripTipL = [1326, 868]

  // Optional pane rings are independent of the character's performance.
  let tapEvents = []
  let tapTiltTarget = 0
  let tapTiltHold = 0
  let focusX = 0
  let focusY = 0
  let tapLookHold = 0
  function focusContact(x, y, seconds) {
    focusX = clamp((x / size.width - .5) * 2, -1, 1)
    focusY = clamp((y / size.height - .5) * 2, -1, 1)
    tapLookHold = seconds
  }
  // Physical pane availability and idle pointer input are independent of scripted cues.
  let fxAmbient = true
  let fxTapRipple = false
  let glassAvailable = true
  let fxHoverGlass = true

  let eyeLookX = 0
  let eyeLookY = 0
  let prevEyeLookX = 0
  let prevEyeLookY = 0
  let saccadeX = 0
  let saccadeY = 0
  let nextSaccadeSec = 1.8
  let blinkAge = -1
  let blinkDuration = 0.22
  let prevBlink = 0
  let nextBlinkSec = 2.4
  let pendingDoubleBlink = false

  let motes = []
  let droplets = []
  let bubbles = []
  let dropletCooldown = 0.9
  let bubbleCooldown = 0.45

  function initParticles() {
    motes = []
    for (let i = 0; i < 20; i++) {
      motes.push({
        x: 160 + rand() * (size.width - 320),
        y: 120 + rand() * (size.height - 240),
        r: 2.2 + rand() * 5.2,
        vy: 10 + rand() * 16,
        phase: rand() * Math.PI * 2,
        amp: 6 + rand() * 14,
        alpha: 0.10 + rand() * 0.18,
      })
    }
    droplets = []
    bubbles = []
    dropletCooldown = 0.85
    bubbleCooldown = 0.45
  }

  // Buoyant bioluminescent gel pearls: slow 18..28 px/s underwater drift with lateral current
  function spawnDroplet(originX, originY, extraBoost = 0) {
    if (droplets.length >= 12) return
    const targetVy = 18 + rand() * 10
    droplets.push({
      x: originX + (rand() - 0.5) * 6,
      y: originY,
      vx: (rand() - 0.5) * 9,
      vy: 14 + rand() * 8 + extraBoost * 0.25,
      targetVy,
      r: 3.2 + rand() * 2.1,
      age: 0,
      life: 2.8 + rand() * 1.4,
      wobble: rand() * Math.PI * 2,
      driftPhase: rand() * Math.PI * 2,
    })
    ctx.onDew?.()
  }

  function spawnBubble(originX, originY, rScale = 1) {
    if (bubbles.length >= 16) return
    bubbles.push({
      x: originX + (rand() - 0.5) * 260,
      y: originY + (rand() - 0.5) * 50,
      r: (2.0 + rand() * 4.0) * rScale,
      vy: 26 + rand() * 34,
      age: 0,
      life: 2.8 + rand() * 2.0,
      wobble: rand() * Math.PI * 2,
      wobbleAmp: 7 + rand() * 12,
    })
  }

  function clear2D() {
    back?.ctx2d?.clearRect(0, 0, size.width, size.height)
    front?.ctx2d?.clearRect(0, 0, size.width, size.height)
  }

  function resetAll() {
    for (const s of Object.values(springs)) s.reset()
    hairRotLag.reset()
    hairPosLag.reset()
    wingYawLag.reset()
    bellMassRot.reset()
    bellMassX.reset()
    bellMassY.reset()
    blend = { ...STATE_PRESETS[EXPRESSIONS[state].motion] }
    face = initialFace()
    contact = initialContact()
    body = initialBody()
    posture = zeroPosture()
    glassTouch = initialGlassTouch()
    greeting = initialGreeting()
    thinking = initialThinking()
    hoverGlass = initialHoverGlass()
    reaction = accentFace = gesture = null
    light = initialLight()
    baseOverrides = {}
    speaking = 0
    vitals = { hyd: 100, press: 0, cycle: 1 }
    pulsePhase = 0
    simTimeSec = 0
    rand = mulberry32(20261122)
    impulses = []
    prevRim = { inner: [0, 0], right: [0, 0], left: [0, 0] }
    lastDripTipR = [408, 845]
    lastDripTipL = [1326, 868]
    tapEvents = []
    tapTiltTarget = 0
    tapTiltHold = 0
    focusX = 0
    focusY = 0
    tapLookHold = 0
    eyeLookX = 0
    eyeLookY = 0
    prevEyeLookX = 0
    prevEyeLookY = 0
    saccadeX = 0
    saccadeY = 0
    nextSaccadeSec = 1.8
    blinkAge = -1
    blinkDuration = 0.22
    prevBlink = 0
    nextBlinkSec = 2.4
    pendingDoubleBlink = false
    initParticles()
    puppet.reset()
    clear2D()
  }

  initParticles()

  // Unified traveling propulsion wave at anatomical depth d in [0..0.75]
  function sampleWave(depth) {
    let v = jellyPulse(pulsePhase - depth) * blend.amp
    for (let i = 0; i < impulses.length; i++) {
      const imp = impulses[i]
      const center = imp.age * 0.44
      const dist = (depth - center) / 0.14
      if (Math.abs(dist) < 3.2) {
        const env = Math.exp(-dist * dist) * Math.exp(-imp.age * 0.85)
        v += imp.strength * env * (1 - 0.55 * Math.max(0, center - depth) * 5)
      }
    }
    return clamp(v, -0.58, 1.45)
  }

  // Zero-mean centered wave for symmetrical hair/veil breathing:
  // > 0 = propulsion inward streamline ("收"), < 0 = glide outward bloom ("开")
  function sampleCenteredWave(depth, inGain = 1.25, outGain = 0.88) {
    return shapeStreamline(sampleWave(depth) - PULSE_MEAN * blend.amp, inGain, outGain)
  }

  function stepBlink(dt) {
    if (blinkAge >= 0) {
      blinkAge += dt
      if (blinkAge >= blinkDuration) {
        blinkAge = -1
        if (pendingDoubleBlink) {
          pendingDoubleBlink = false
          nextBlinkSec = simTimeSec + 0.14
        } else {
          nextBlinkSec = simTimeSec + (face.gaze < .5 ? 4.8 : 3.0) + rand() * 2.8
          if (rand() < 0.22) pendingDoubleBlink = true
        }
      }
    } else if (simTimeSec >= nextBlinkSec) {
      blinkAge = 0
      const resting = face.eye === 'sleepy_slit' || face.eye === 'drowsy'
      blinkDuration = (resting ? .60 : .38) + rand() * .035
    }

    if (blinkAge < 0) return 0
    const u = clamp(blinkAge / blinkDuration, 0, 1)
    if (u < .44) return smoothstep(u / .44)
    if (u < .53) return 1
    return 1 - smoothstep((u - .53) / .47)
  }

  function requestBlink(duration) {
    if (still || face.phase !== 'idle' || !canBlink(face.eye)) return
    blinkAge = 0
    blinkDuration = duration
    pendingDoubleBlink = false
  }

  return {
    setState(next) {
      endInteraction()
      const name = validName(next)
      if (!still && Object.hasOwn(ACCENT_SECONDS, name)) {
        accentFace = { name, remaining: ACCENT_SECONDS[name] }
      } else {
        state = name
        accentFace = null
      }
      gesture = null
      baseOverrides = { glow: baseOverrides.glow }
      if (reaction) body.temporary = false
      reaction = null
      thinking.active = false
      if (still) { thinking.weight = 0; thinking.mode = null }
      body.quiet = body.speechPulse = false
    },
    trigger(name, payload) {
      if (name === 'expr') {
        endInteraction()
        const opts = payload ?? {}
        const requested = opts.accent ?? opts.name
        const transient = Object.hasOwn(ACCENT_SECONDS, requested)
        const key = validName(transient && !opts.accent ? state : opts.name ?? state)
        accentFace = transient && !opts.quietBody && !still
          ? { name: requested, remaining: ACCENT_SECONDS[requested] } : null
        gesture = null
        const flash = opts.flash ?? opts.glow
        if (opts.quietBody || still) light.age = Infinity
        else if (flash === 'pulse' || flash === 'flicker') startFlash(flash)
        if (!opts.keepThinking) {
          thinking.active = false
          if (still) { thinking.weight = 0; thinking.mode = null }
        }
        if (Number.isFinite(opts.holdMs) && opts.holdMs > 0) react(key, opts.holdMs / 1000, channels(opts))
        else {
          state = key
          baseOverrides = channels(opts)
          if (reaction) body.temporary = false
          reaction = null
        }
        body.quiet = opts.quietBody === true
        body.speechPulse = opts.speechPulse === true
        // A repeated line may arrive mid-bounce. Let the current stroke land first.
        if (opts.body === body.cue && (body.age >= 1.2 || ['nod', 'agree', 'shake'].includes(opts.body))) body.cue = ''
      } else if (name === 'greet') {
        startGreeting(payload)
      } else if (name === 'think') {
        const nextMode = typeof payload === 'string'
          ? payload
          : payload && typeof payload === 'object'
            ? (payload.active === false ? null : payload.mode)
            : null
        setThinkingMode(nextMode)
      } else if (name === 'think_calm' || name === 'think_excited' || name === 'think_sad') {
        const targetMode = name.slice(6)
        setThinkingMode(thinking.active && thinking.mode === targetMode ? null : targetMode)
      } else if (name === 'speak') {
        speaking = payload?.active ? clamp(Number.isFinite(payload.intensity) ? payload.intensity : 1, 0, 1) : 0
      } else if (name === 'vitals') {
        for (const key of ['hyd', 'press', 'cycle', 'hydCap', 'pressCap']) {
          if (Number.isFinite(payload?.[key])) vitals[key] = payload[key]
        }
      } else if (name === 'pat_bell' || name === 'poke_cheek') {
        if (name === 'pat_bell' && acknowledgeGreeting()) return
        touch(name, payload)
      } else if (name === 'fx' && payload && typeof payload === 'object') {
        if (typeof payload.ambient === 'boolean') fxAmbient = payload.ambient
        if (typeof payload.tapRipple === 'boolean') fxTapRipple = payload.tapRipple
        if (typeof payload.hostPointer === 'boolean') hostPointer = payload.hostPointer
        if (typeof payload.glassAvailable === 'boolean' && glassAvailable !== payload.glassAvailable) {
          glassAvailable = payload.glassAvailable
          endInteraction()
          glassTouch = initialGlassTouch()
          hoverGlass = initialHoverGlass()
          tapEvents = []
        }
        if (typeof payload.hoverGlass === 'boolean') {
          fxHoverGlass = payload.hoverGlass
          if (!fxHoverGlass && (hoverGlass.active || glassTouch.heldByPointer)) releaseGlass()
        }
        if (typeof payload.still === 'boolean') {
          still = payload.still
          if (still) body.tapAge = Infinity
        }
        if (!fxAmbient) bubbles = []
      } else if (name === 'pulse') {
        if (impulses.length < 4) impulses.push({ age: 0, strength: 0.72 })
        springs.dripRightStretch.vel += 1.6
        springs.dripLeftStretch.vel += 1.5
        springs.dripBeadY.vel += 48
        springs.dripBeadJelly.vel += 1.4
        spawnDroplet(lastDripTipR[0], lastDripTipR[1], 22)
        spawnDroplet(lastDripTipL[0], lastDripTipL[1], 22)
        if (fxAmbient) {
          for (let i = 0; i < 4; i++) spawnBubble(844, 1620, 1.15)
        }
      } else if (name === 'blink') {
        requestBlink(.22)
      } else if (BODY_CUES.has(name) || name === 'no') {
        // A delayed answer never replaces the face, light or palm contact.
        body.cue = ''
        gesture = { cue: name === 'no' ? 'shake' : name, remaining: name === 'sleep' ? 3.1 : 1.65 }
      } else if (name.startsWith('glow_')) {
        const glow = name.slice(5)
        if (glow === 'pulse' || glow === 'flicker') startFlash(glow)
        else if (LIGHTS.includes(glow)) {
          baseOverrides.glow = glow
          light.age = Infinity
        }
      } else if (name === 'glass_touch') {
        // Gentle palm-against-glass gesture (toggle in Koma Live, or { active, holdMs, press } from theatre.js)
        const opts = payload && typeof payload === 'object' ? payload : null
        const nextActive = typeof opts?.active === 'boolean'
          ? opts.active
          : Number.isFinite(opts?.holdMs) && opts.holdMs > 0
            ? true
            : !glassTouch.active
        if (!nextActive || !glassAvailable) return releaseGlass()
        glassTouch.active = true
        glassTouch.heldByPointer = false
        glassTouch.holdRemaining = Number.isFinite(opts?.holdMs) && opts.holdMs > 0
          ? opts.holdMs / 1000
          : 0
        if (Number.isFinite(opts?.press)) glassTouch.pressLevel = clamp(opts.press, 0.2, 1.2)
        if (glassTouch.progress < .5) glassTouch.kissTriggered = false
        glassTouch.vaporAge = 9
        if (still) {
          glassTouch.progress = 1
          glassTouch.kissTriggered = true
          glassTouch.kissAge = 0.35
        }
      } else if (name === 'tap') {
        // Finish takeoff before accepting another hop, even during a burst of clicks.
        if (!still && body.tapAge >= .46 && (body.cue !== 'bounce' || body.age >= .46)) body.tapAge = 0
        const opts = payload && typeof payload === 'object' ? payload : null
        const showRipple = typeof opts?.ripple === 'boolean' ? opts.ripple : fxTapRipple
        if (!showRipple || !glassAvailable || still || !Number.isFinite(opts?.x) || !Number.isFinite(opts?.y)) return
        if (tapEvents.length >= 4) tapEvents.shift()
        tapEvents.push({ x: opts.x, y: opts.y, age: 0, duration: 1.75 })
      }
    },
    reset() {
      resetAll()
    },
    update({ timeMs, dtMs, pointer }) {
      const t = timeMs / 1000
      const dt = Math.min(Math.max(dtMs, 0), 50) / 1000
      simTimeSec += dt

      if (reaction && (reaction.remaining -= dt) <= 0) reaction = null
      if (accentFace && (accentFace.remaining -= dt) <= 0) {
        accentFace = null
        body.quiet = true
      }
      if (gesture && (gesture.remaining -= dt) <= 0) gesture = null
      const down = Boolean(pointer?.inside && pointer.down)
      if (!down) contact.waitForLift = false
      if (down && !contact.down && !hostPointer) {
        const kind = touchRegion(pointer.x, pointer.y)
        if (kind === 'tap') this.trigger('tap', pointer)
        else if (kind) touch(kind, pointer)
      }
      if (down && contact.kind === 'pat_bell' && touchRegion(pointer.x, pointer.y) === 'pat_bell') {
        contact.held += dt
        contact.x = pointer.x
        contact.y = pointer.y
        if (contact.held >= .65 && !thinking.active && canPlay(reaction?.name ?? state, vitals)) react('squeeze', 2.8)
      } else if (contact.down) { contact.kind = ''; contact.held = 0 }
      // Press & hold on the observation glass (>= 0.35 s) invites Lutie to meet your hand against the pane!
      const holdingGlass = down && !contact.waitForLift && contact.kind !== 'pat_bell' && contact.kind !== 'poke_cheek' &&
        Number.isFinite(pointer.x) && Number.isFinite(pointer.y) && touchRegion(pointer.x, pointer.y) === 'tap'
      const glassInput = glassAvailable && fxHoverGlass && !still && !thinking.active && vitals.cycle < 8
      if (holdingGlass && glassInput) {
        glassTouch.holdGlassTime += dt
        if (glassTouch.holdGlassTime >= 0.35) {
          if (!glassTouch.heldByPointer) {
            glassTouch.heldByPointer = true
            glassTouch.active = true
            glassTouch.holdRemaining = 0
            glassTouch.pressLevel = 0.94
            if (glassTouch.progress < 0.5) glassTouch.kissTriggered = false
            glassTouch.vaporAge = 9
            springs.tapGlow.vel = Math.max(springs.tapGlow.vel, 1.8)
            if (!reaction && state === 'calm') react('curious', 1.8, {}, 0.78)
          }
          tapLookHold = Math.max(tapLookHold, 0.45)
        }
      } else {
        glassTouch.holdGlassTime = 0
        if (glassTouch.heldByPointer) {
          glassTouch.heldByPointer = false
          glassTouch.holdRemaining = 1.5
        }
      }
      // Quiet middle-glass hover dwell -> Lutie gradually notices your resting hand and presses her palm to the pane
      if (hoverGlass.cooldown > 0) hoverGlass.cooldown = Math.max(0, hoverGlass.cooldown - dt)
      const hoverEligible = glassInput && !down && canPlay(reaction?.name ?? state, vitals) &&
        pointer?.inside && Number.isFinite(pointer.x) && Number.isFinite(pointer.y) &&
        pointer.x >= 380 && pointer.x <= 1316 && pointer.y >= 460 && pointer.y <= 1460
      if (hoverEligible && hoverGlass.cooldown <= 0) {
        const hoverThreshold = vitals.cycle <= 2 ? 4.0 : vitals.cycle >= 7 ? 4.2 : 3.3
        if (hoverGlass.dwell === 0 && !hoverGlass.active) {
          hoverGlass.anchorX = pointer.x
          hoverGlass.anchorY = pointer.y
        }
        const moveDist = Math.hypot(pointer.x - hoverGlass.anchorX, pointer.y - hoverGlass.anchorY)
        if (!hoverGlass.active) {
          if (moveDist > 44) {
            hoverGlass.anchorX = pointer.x
            hoverGlass.anchorY = pointer.y
            hoverGlass.dwell = Math.max(0, hoverGlass.dwell - dt * 6)
            if (hoverGlass.dwell < 1.2) hoverGlass.noticing = false
          } else {
            hoverGlass.dwell += dt
            hoverGlass.anchorX += (pointer.x - hoverGlass.anchorX) * Math.min(1, dt * 1.5)
            hoverGlass.anchorY += (pointer.y - hoverGlass.anchorY) * Math.min(1, dt * 1.5)
            if (hoverGlass.dwell >= 1.6 && !hoverGlass.noticing) {
              hoverGlass.noticing = true
              springs.tapGlow.vel = Math.max(springs.tapGlow.vel, 1.05)
              tapTiltTarget = clamp((pointer.x - 848) / 520, -0.8, 0.8) * 1.9
              tapTiltHold = Math.max(tapTiltHold, 1.4)
            }
            if (hoverGlass.dwell >= hoverThreshold && !glassTouch.active) {
              hoverGlass.active = true
              glassTouch.active = true
              glassTouch.heldByPointer = false
              glassTouch.holdRemaining = 0
              glassTouch.pressLevel = (vitals.press > 70 || vitals.cycle >= 7) ? 0.68 : 0.86
              if (glassTouch.progress < 0.5) glassTouch.kissTriggered = false
              glassTouch.vaporAge = 9
              springs.tapGlow.vel = Math.max(springs.tapGlow.vel, 1.6)
              greeting.ackWindow = Math.max(greeting.ackWindow, 3.6)
              greeting.acked = false
              greeting.style = 'glass'
              if (!reaction && state === 'calm') react('curious', 2.0, { body: 'peek' }, 0.68)
            }
          }
        } else {
          tapLookHold = Math.max(tapLookHold, 0.45)
          if (moveDist > 220) {
            hoverGlass.active = false
            hoverGlass.dwell = 0
            hoverGlass.noticing = false
            hoverGlass.cooldown = 25
            if (!glassTouch.heldByPointer && glassTouch.active && glassTouch.holdRemaining === 0) {
              glassTouch.holdRemaining = 1.5
            }
          }
        }
      } else if (hoverGlass.active) {
        hoverGlass.active = false
        hoverGlass.dwell = 0
        hoverGlass.noticing = false
        hoverGlass.cooldown = 25
        if (!glassTouch.heldByPointer && glassTouch.active && glassTouch.holdRemaining === 0) {
          glassTouch.holdRemaining = 1.5
        }
      } else if (hoverGlass.dwell > 0) {
        hoverGlass.dwell = Math.max(0, hoverGlass.dwell - dt * 3.5)
        if (hoverGlass.dwell === 0) hoverGlass.noticing = false
      }
      contact.down = down
      contact.pressure += ((down && contact.kind === 'pat_bell' ? 1 : 0) - contact.pressure) * (1 - Math.exp(-dt * 4.8))
      contact.cheek *= Math.exp(-dt * 4)

      // Advance active greeting choreography & mutual acknowledgement window
      if (greeting.active) {
        greeting.age += dt
        if (greeting.age >= greeting.duration) greeting.active = false
      }
      if (greeting.ackWindow > 0) {
        greeting.ackWindow = Math.max(0, greeting.ackWindow - dt)
      }
      // Advance continuous thinking-idle envelope (calm / excited / sad)
      if (thinking.active) {
        thinking.age += dt
        const rampIn = still || face.first ? 1 : 1 - Math.exp(-6.5 * dt)
        thinking.weight += (1 - thinking.weight) * rampIn
        if (thinking.mode === 'excited' && !still && fxAmbient && simTimeSec - thinking.lastBubbleSec >= 1.15) {
          thinking.lastBubbleSec = simTimeSec
          spawnBubble(844 + (rand() - 0.5) * 320, 1420, 0.72)
        }
      } else if (thinking.weight > 0) {
        const rampOut = still || face.first ? 1 : 1 - Math.exp(-8.5 * dt)
        thinking.weight += (0 - thinking.weight) * rampOut
        if (thinking.weight < 0.004) {
          thinking.weight = 0
          thinking.mode = null
        }
      }
      const thinkSpec = thinking.mode ? THINK_MODES[thinking.mode] : null
      const thinkW = thinkSpec ? thinking.weight : 0

      const name = accentFace?.name ?? reaction?.name ?? state
      const mood = { ...EXPRESSIONS[name], ...(reaction?.overrides ?? baseOverrides) }
      if (name === 'overload' && vitals.press > 70) { mood.eye = 'worried'; mood.mouth = 'wavy' }
      if (thinking.active && thinkSpec) {
        mood.eye = thinkSpec.eye
        mood.brow = thinkSpec.brow
        mood.mouth = thinkSpec.mouth
        mood.blush = thinkSpec.blush
        mood.strain = Math.max(mood.strain, thinkSpec.strain)
        mood.motion = thinkSpec.motion
        mood.symbol = thinkSpec.symbol
      }
      const directedAim = reaction?.aimX
      const aimX = directedAim ?? (pointer?.inside ? clamp(pointer.nx, -1, 1) : 0)
      // Choose the side of the acting pose on entry or on a directed touch.
      if ((face.name !== name || directedAim !== undefined) && Math.abs(aimX) > .14) face.tiltDir = Math.sign(aimX)
      if (face.name !== name) {
        face.name = name
        face.age = body.quiet ? 2 : 0
      }
      const cue = name === 'hollow' ? 'rest' : (gesture?.cue ?? mood.body ?? BODY_BY_MOOD[name] ?? 'rest')
      const strength = name === 'hollow' ? 1 : (reaction?.strength ?? 1)
      const doze = stepBody(cue, !!(gesture || reaction) && name !== 'hollow', aimX, name, dt, strength)
      stepPosture(name, face.tiltDir, t, dt, strength, cue)
      // Speech uses the ordinary bell pulse only on neutral, unchoreographed lines.
      if (body.speechPulse && !body.quiet && !still && !reaction && name === 'calm' && !mood.body && cue === 'rest') this.trigger('pulse')
      body.quiet = body.speechPulse = false
      face.age += dt
      const ease = (rate) => still || face.first ? 1 : 1 - Math.exp(-rate * dt)
      const dry = clamp((30 - vitals.hyd) / 30, 0, 1)
      const pressure = clamp((vitals.press - 70) / 30, 0, 1)
      face.blush += (mood.blush - face.blush) * ease(6)
      const directed = !thinking.active
      const pouting = directed && mood.mouth === 'pout_puff'
      let puff = 0
      if (pouting) {
        // Seal the lips before the cheeks inflate, then ease back to a held pout.
        const fill = still ? 1 : smoothstep((face.age - .05) / .21)
        const peak = still ? 0 : accent(face.age, .13, .30, .59)
        puff = fill * (.84 + .20 * peak) * (speaking > 0 ? .32 : 1)
      }
      face.puff += (puff - face.puff) * ease(puff > face.puff ? 19 : 12)
      const hatched = directed && name === 'shy'
      const cooling = Math.max(dry * .8, pressure * .75, clamp((vitals.cycle - 6) * .35, 0, .7))
      const warm = Math.min(mood.warmth, 1 - .90 * smoothstep(mood.blush / .54), 1 - cooling)
      face.warmth += (warm - face.warmth) * ease(8)
      face.hatch += ((hatched ? 1 : 0) - face.hatch) * ease(12)
      const liveMood = directed && mood.eye === 'live'
      const listening = liveMood && name === 'humble'
      const focusing = liveMood && name === 'serious'
      const smileTarget = listening ? .24 : liveMood && name === 'gentle' ? 1 : 0
      face.smile += (smileTarget - face.smile) * ease(12)
      face.focus += ((focusing ? 1 : 0) - face.focus) * ease(10)
      face.heart += ((liveMood && name === 'heart' ? 1 : 0) - face.heart) * ease(15)
      const wink = liveMood && name === 'wink' ? 1 : 0
      face.wink += clamp(wink - face.wink, -dt / .21, dt / .16)
      if (still || face.first) face.wink = wink
      const passiveStrain = BRIGHT_SMILE_MOODS.has(name)
        ? pressure * (vitals.press >= 95 ? .24 : .08)
        : pressure * .68
      face.strain += (Math.max(mood.strain, dry * .22, passiveStrain) - face.strain) * ease(5)
      const desiredGaze = name === 'hollow' ? .17 : name === 'blank' ? .25 : 1
      face.gaze += (desiredGaze - face.gaze) * ease(4)
      const faded = name === 'hollow' || (name === 'blank' && vitals.cycle >= 7)
      const desiredLight = (faded ? .42 : 1) * (vitals.cycle >= 8 ? .88 : vitals.cycle >= 7 ? .94 : 1) * (1 - .22 * dry) * (thinkSpec ? 1 + (thinkSpec.lightScale - 1) * thinkW : 1)
      face.light += (desiredLight - face.light) * ease(3)
      stepLight(mood.glow ?? baseOverrides.glow ?? 'steady', name, dt)
      updateEyes(mood, dt)
      const lowered = listening ? .17 : focusing ? .05 : 0
      const squint = mood.eye === 'live' ? Math.max(lowered, dry * .19) : 0
      face.squint += (squint - face.squint) * ease(10)
      const targetPreset = STATE_PRESETS[mood.motion]
      const lerpRate = dt === 0 && face.first ? 1 : 1 - Math.exp(-3.0 * dt)
      for (const key of Object.keys(targetPreset)) {
        blend[key] += (targetPreset[key] - blend[key]) * lerpRate
      }

      const thinkPulseMul = thinkSpec ? 1 + (thinkSpec.pulseScale - 1) * thinkW : 1
      pulsePhase += dt * blend.pulseFreq * (name === 'hollow' ? .55 : 1) * (1 + pressure * .15) * thinkPulseMul
      for (let i = impulses.length - 1; i >= 0; i--) {
        impulses[i].age += dt
        if (impulses[i].age > 3.2) impulses.splice(i, 1)
      }

      // Ambient ocean current (~10s period) + smooth depth-lagged water drag helper
      const tidePhase = t * 0.62 + 0.35
      const tide = Math.sin(tidePhase)
      const tideSlow = Math.sin(t * 0.37 + 1.4)
      // When body drifts right (tide > 0), trailing elements lag smoothly with depth
      const sampleTide = (depth) => Math.sin(tidePhase - depth * 2.1)

      const pBellApex = sampleWave(0.0)
      const pBellRim = sampleWave(0.14)
      const pSkirtTop = sampleWave(0.16)

      // Upward propulsion glide
      let liftBoost = 0
      for (let i = 0; i < impulses.length; i++) {
        if (impulses[i].bodyLift) continue
        const a = impulses[i].age
        liftBoost += impulses[i].strength * Math.sin(clamp(a / 0.9, 0, 1) * Math.PI) * Math.exp(-a * 1.1) * 14
      }
      const suspension = cue === 'freeze' ? 1 - .92 * accent(body.age, 0, .12, 1.15) : 1
      const pLift = jellyLift(pulsePhase - 0.08) * blend.floatPx * suspension + liftBoost

      for (const ev of tapEvents) ev.age += dt
      while (tapEvents.length && tapEvents[0].age >= tapEvents[0].duration) tapEvents.shift()
      if (tapTiltHold > 0) {
        tapTiltHold = Math.max(0, tapTiltHold - dt)
        if (tapTiltHold === 0) tapTiltTarget = 0
      }
      if (tapLookHold > 0) {
        tapLookHold = Math.max(0, tapLookHold - dt)
      }
      const tapTilt = springs.tapTilt.step(tapTiltTarget, dt)
      const tapGlow = Math.max(0, springs.tapGlow.step(0, dt))

      // Advance glass-touch palm gesture state machine (clean crossfade transition -> gentle palm settle -> translucent glass imprints)
      if (glassTouch.active && glassTouch.holdRemaining > 0) {
        glassTouch.holdRemaining = Math.max(0, glassTouch.holdRemaining - dt)
        if (glassTouch.holdRemaining === 0 && !glassTouch.heldByPointer) glassTouch.active = false
      }
      const prevGlassProgress = glassTouch.progress
      if (still) {
        glassTouch.progress = glassTouch.active ? 1 : 0
      } else if (glassTouch.active) {
        glassTouch.progress = Math.min(1, glassTouch.progress + dt / 0.68)
      } else {
        glassTouch.progress = Math.max(0, glassTouch.progress - dt / 0.62)
      }
      if (!glassTouch.active && prevGlassProgress >= 0.56 && glassTouch.progress < 0.56 && glassTouch.vaporSnap) {
        glassTouch.vaporAge = 0
      }
      if (glassTouch.vaporAge < 1.2) glassTouch.vaporAge += dt
      const glassRaiseEase = smootherstep(glassTouch.progress)
      // Clean, distortion-free overlapping opacity crossfade (zero forced arm twisting or foreshortening!)
      const glassOldArmAlpha = 1 - smootherstep(glassTouch.progress / 0.58)
      const glassArmAlpha = smootherstep((glassTouch.progress - 0.14) / 0.54)
      const glassApproach = 1 - smootherstep((glassTouch.progress - 0.14) / 0.72)
      const glassTipContact = smootherstep((glassTouch.progress - 0.52) / 0.28)
      const glassPalmContact = smootherstep((glassTouch.progress - 0.64) / 0.28)
      const glassSeat = smootherstep((glassTouch.progress - 0.56) / 0.34)
      if (glassTouch.active && !glassTouch.kissTriggered && glassTouch.progress >= 0.68) {
        glassTouch.kissTriggered = true
        glassTouch.kissAge = 0
        springs.tapGlow.vel = Math.max(springs.tapGlow.vel, 1.15)
      }
      if (glassTouch.kissAge < 4.0) glassTouch.kissAge += dt
      // Interactive palm-meets-palm warmth when cursor hovers near her raised hand on the glass
      let targetNearHand = 0
      if (glassSeat > 0.12 && pointer?.inside) {
        const px = Number.isFinite(pointer.x) ? pointer.x : (pointer.nx * 0.5 + 0.5) * size.width
        const py = Number.isFinite(pointer.y) ? pointer.y : (pointer.ny * 0.5 + 0.5) * size.height
        const distHand = Math.hypot(px - 720, py - 920)
        targetNearHand = 1 - smoothstep((distHand - 65) / 185)
      }
      glassTouch.pointerNear += (targetNearHand - glassTouch.pointerNear) * (still ? 1 : 1 - Math.exp(-dt * 5.5))
      if (greeting.ackWindow > 0 && !greeting.acked && greeting.style === 'glass' && glassTouch.pointerNear > 0.65) {
        acknowledgeGreeting()
      }
      const glassKissPulse = glassTouch.kissAge < 1.15
        ? Math.sin(clamp(glassTouch.kissAge / 0.42, 0, 1) * Math.PI) * Math.exp(-glassTouch.kissAge * 1.8)
        : 0
      const glassPressAmt = glassSeat * clamp(
        glassTouch.pressLevel * (0.78 + 0.22 * Math.sin(t * 1.48 - 0.3)) + glassKissPulse * 0.34 + glassTouch.pointerNear * 0.36 + (glassTouch.heldByPointer ? 0.14 : 0),
        0,
        1.25,
      )

      // Three-tier vestibular follow:
      // 1) eyeLook (fast ocular dart) -> 2) headLook (medium critically-damped spring) -> 3) bodyLook (slow heavy water mass)
      if (simTimeSec >= nextSaccadeSec) {
        saccadeX = (rand() - 0.5) * 0.30
        saccadeY = (rand() - 0.5) * 0.18
        nextSaccadeSec = simTimeSec + 2.2 + rand() * 2.8
      }
      // A live pointer always owns the gaze. Touch release can linger at its last actual position.
      if (pointer?.inside) {
        focusX = clamp(pointer.nx, -1, 1)
        focusY = clamp(pointer.ny, -1, 1)
      }
      const focus = pointer?.inside ? 1 : smoothstep(tapLookHold / .30)
      let targetLookX = saccadeX + (focusX - saccadeX) * focus
      let targetLookY = saccadeY + (focusY - saccadeY) * focus
      // Thinking-idle eye choreography (gentle recall glance / eager peek / melancholy downcast)
      if (thinkW > 0.004 && thinkSpec) {
        const ta = still ? 0.6 : thinking.age
        let tGX = 0, tGY = 0
        if (thinking.mode === 'calm') {
          const driftCycle = Math.sin(ta * 1.15)
          tGX = (driftCycle >= 0 ? 0.58 : -0.48) * smoothstep(Math.abs(driftCycle) * 2.2) + Math.sin(ta * 1.7) * 0.06
          tGY = -0.46 + Math.cos(ta * 1.15) * 0.07
        } else if (thinking.mode === 'excited') {
          // Alternates between bright upward spark and peeking happily back at the player
          const peekU = 0.5 + 0.5 * Math.sin(ta * 2.25)
          const sideSign = Math.sin(ta * 1.12) >= 0 ? 1 : -1
          tGX = sideSign * 0.44 * peekU
          tGY = -0.42 * peekU - 0.08 * (1 - peekU)
        } else if (thinking.mode === 'sad') {
          tGX = Math.sin(ta * 0.68 + 0.4) * 0.28
          tGY = 0.72 + Math.sin(ta * 0.95) * 0.08
        }
        const gazeHold = pointer?.inside ? 0.72 * thinkW : thinkW
        targetLookX += (tGX - targetLookX) * gazeHold
        targetLookY += (tGY - targetLookY) * gazeHold
      } else if (greeting.active && greeting.style === 'wave') {
        const gEnv = smoothstep(greeting.age / 0.25) * (1 - smoothstep((greeting.age - 1.85) / 0.45))
        if (!pointer?.inside) {
          targetLookX += (greeting.side * 0.14 - targetLookX) * gEnv * 0.85
          targetLookY += (-0.10 - targetLookY) * gEnv * 0.85
        }
      }
      if (listening) {
        const dip = still ? .35 : accent(face.age, 0, .36, 1.48)
        targetLookY = offsetGaze(targetLookY, .14 + .42 * dip)
      }
      let glance = 0
      if (pouting && liveMood) {
        const peek = still ? 1 : smoothstep((face.age - .26) / .30)
        glance = face.tiltDir * (.15 + .36 * peek)
        targetLookY = offsetGaze(targetLookY, -.09 * peek)
      }
      if (liveMood && name === 'sheepish') {
        // A quick sidelong glance, then a hesitant check back toward the listener.
        const peek = still ? 0 : accent(face.age % 4.8, 1.45, 1.83, 2.55)
        const avert = 1 - .84 * peek
        glance = -face.tiltDir * avert
        targetLookX += (-face.tiltDir * .90 - targetLookX) * .87 * avert
        targetLookY = offsetGaze(targetLookY, .24 * avert)
      }
      face.glance += (glance - face.glance) * ease(16)
      if (hatched && !still) targetLookX = offsetGaze(targetLookX, .28 * Math.sin(face.age * 5.5) * Math.exp(-face.age))
      const eyeAlpha = dt === 0 && face.first ? 1 : 1 - Math.exp(-18.5 * dt)
      prevEyeLookX = eyeLookX
      prevEyeLookY = eyeLookY
      eyeLookX += (targetLookX * face.gaze - eyeLookX) * eyeAlpha
      eyeLookY += (offsetGaze(targetLookY, body.gazeY) * face.gaze - eyeLookY) * eyeAlpha
      const eyeVelX = dt > 1e-4 ? clamp((eyeLookX - prevEyeLookX) / dt, -10, 10) : 0
      const eyeVelY = dt > 1e-4 ? clamp((eyeLookY - prevEyeLookY) / dt, -10, 10) : 0

      const headLookX = springs.headLookX.step(eyeLookX, dt)
      const headLookY = springs.headLookY.step(eyeLookY, dt)
      // The head follows the eyes with water drag. Per-mood yaw/pitch bias gently colors
      // hands-off silhouettes while keeping calm pointer-center neutral for gaze tracking.
      face.gazeBiasScale += ((pointer?.inside ? .25 : 1) - face.gazeBiasScale) * ease(8)
      const posedYaw = offsetGaze(headLookX, posture.yawBias * face.gazeBiasScale)
      const posedPitch = offsetGaze(headLookY, posture.pitchBias * face.gazeBiasScale)
      const headYaw = offsetGaze(posedYaw, body.shakeYaw)
      const headPitch = offsetGaze(posedPitch, body.tuck * .018 + body.nodPitch)
      const bodyLookX = springs.bodyLookX.step(headLookX, dt)
      const bodyLookY = springs.bodyLookY.step(headLookY, dt)

      // Blink & Jelly-Eye physics (eyes lead crisply on eyeLook!)
      const natural = !still && face.phase === 'idle' && canBlink(face.eye) ? stepBlink(dt) : 0
      const blink = Math.max(face.close, natural, doze, face.eye === 'live' ? face.squint : 0)
      const tapSurprise = face.eye === 'live' ? accent(body.tapAge, .025, .18, .54) * (1 - smoothstep(blink / .65)) : 0
      let eyeJelly = 0, hiJellyX = 0, hiJellyY = 0
      const paintedPupils = PAINTED_PUPILS[face.eye]
      if (!still && (layeredEye(face.eye) || paintedPupils)) {
        // Integrate by lid travel so the same blink delivers the same impulse at 30 or 60 Hz.
        const release = Math.max(0, prevBlink - blink)
        springs.eyeJelly.vel += release * 1.65
        springs.hiJellyY.vel -= release * 26
        eyeJelly = springs.eyeJelly.step(0, dt) * (1 - smoothstep(blink / .65))
        hiJellyX = springs.hiJellyX.step(-eyeVelX * .30, dt)
        hiJellyY = springs.hiJellyY.step(-eyeVelY * .28 + eyeJelly * 16, dt)
      } else {
        springs.eyeJelly.reset()
        springs.hiJellyX.reset()
        springs.hiJellyY.reset()
      }
      prevBlink = blink

      // Thinking & greeting subtle body/head modulation (stays strictly inside safe 2.5D head-turn bounds)
      const greetWaveEnv = greeting.active && greeting.style === 'wave'
        ? smoothstep((greeting.age - 0.12) / 0.24) * (1 - smoothstep((greeting.age - 1.98) / 0.52))
        : 0
      const greetWavePhase = (greeting.age - 0.12) * 5.6
      const greetWaveOsc = greetWaveEnv > 0 && !still ? Math.sin(greetWavePhase) : 0
      const thinkAge = still ? 0.6 : thinking.age
      const thinkFloatY = thinkSpec
        ? (thinkSpec.floatY + (thinking.mode === 'excited' && !still ? Math.sin(thinkAge * 3.4) * 4.2 : thinking.mode === 'sad' && !still ? Math.sin(thinkAge * 1.2) * 2.5 : 0)) * thinkW
        : 0
      const thinkHeadRoll = thinkSpec
        ? (thinking.mode === 'calm'
            ? (4.8 * Math.sin(thinkAge * 1.05 + 0.5))
            : thinking.mode === 'excited'
              ? (5.2 * Math.sin(thinkAge * 2.1))
              : (-4.6 + Math.sin(thinkAge * 0.75) * 1.6)) * thinkW
        : 0
      const thinkTuck = thinkSpec
        ? (thinkSpec.tuck + (thinking.mode === 'excited' && !still ? Math.sin(thinkAge * 4.2) * 1.4 : 0)) * thinkW
        : 0
      const thinkShY = thinkSpec ? thinkSpec.shY * thinkW : 0
      const thinkBellOpen = thinkSpec ? thinkSpec.bellOpen * thinkW : 0

      // 1. Core floating body (grounded CG — turns in 3D Yaw rather than tipping forward!) & expressive head
      const ts = posture.tideScale
      const rootX = tide * 5.2 * ts + bodyLookX * 1.8
      const rootY = -pLift + tideSlow * 2.8 * ts + bodyLookY * 1.6 + posture.floatY + body.floatY + thinkFloatY - greetWaveEnv * 7.5
      const rootRot = tide * 0.48 * ts + bodyLookX * 0.14
      const pelvisRot = -tide * 0.26 * ts + posture.pelvisRot
      const waistRot = tide * 0.16 * ts + .07 * body.lean + .28 * posture.chestRot
      const spineRot = tide * 0.23 * ts + bodyLookX * 0.10 + .12 * body.lean + .32 * posture.chestRot
      const chestRot = tide * 0.30 * ts + bodyLookX * 0.13 - posture.pelvisRot + .20 * body.lean + .40 * posture.chestRot
      const chestDX = body.chestX - glassRaiseEase * 3.4
      const chestDY = -pBellApex * 2.0 + posture.chestY + body.chestY - glassRaiseEase * 1.6
      const chestLift = canvasDeltaToParentLocal(chestDX, chestDY, kin.worldRestDeg.get('spine'))
      // On a curious lean the near shoulder comes up first; torsoYaw softly tucks far shoulder into 2.5D depth.
      // Evaluate torso's exact 2.5D shoulder turn & coaxial shrug ONCE so torso and BOTH arm sockets move pixel-locked!
      const torsoYaw = clamp(bodyLookX * 0.48 + headYaw * 0.36, -1, 1)
      const torsoPitch = clamp(bodyLookY * 0.35 + headPitch * 0.22, -1, 1)
      const shLiftR = clamp(posture.shRY * 0.40 + body.shoulderY + body.lean * 0.72 + thinkShY * 0.45 - (greeting.side < 0 ? greetWaveEnv * 2.2 : 0), -5.5, 5.5)
      const shLiftL = clamp(posture.shLY * 0.40 + body.shoulderY - body.lean * 0.72 + thinkShY * 0.45 - (greeting.side > 0 ? greetWaveEnv * 2.2 : 0), -5.5, 5.5)
      const evalTorsoTurn = (x, y) => {
        const tx = clamp((x - 842.5) / 147.5, -1.1, 1.1)
        const ty = clamp((y - 758) / 296, 0, 1)
        const yawSign = torsoYaw === 0 ? 0 : Math.sign(torsoYaw)
        const yawAbs = Math.abs(torsoYaw)
        const neckPin = smoothstep(ty / 0.16)
        // Lock the bottom waist collar (y >= 1036) to 0 slip so torso <-> skirt seam stays pixel-welded
        const waistPin = smoothstep((1036 - y) / 68)
        const throat = Math.exp(-((tx / 0.55) ** 4)) * (1 - smoothstep((y - 766) / 164))
        const centerGlide = torsoYaw * (1 - throat) * 12.5 * Math.exp(-1.15 * tx * tx) * (0.55 + 0.45 * neckPin) * waistPin
        const farU = tx * yawSign
        const farTuck = farU > 0.2 ? -yawSign * yawAbs * 10.0 * smoothstep((farU - 0.2) / 0.8) * neckPin * waistPin : 0
        const nearOpen = farU < -0.2 ? -yawSign * yawAbs * 3.8 * smoothstep((-farU - 0.2) / 0.8) * neckPin * waistPin : 0
        const pitchDy = torsoPitch * 5.5 * Math.exp(-0.9 * tx * tx) * smoothstep((0.88 - Math.abs(tx)) / 0.38) * smoothstep((0.88 - ty) / 0.45) * neckPin * waistPin
        const shBandY = smoothstep((y - 778) / 36) * smoothstep((1015 - y) / 115)
        const shSideR = smoothstep((815 - x) / 95)
        const shSideL = smoothstep((x - 870) / 95)
        const shDeformY = (shSideR * shLiftR + shSideL * shLiftL) * shBandY
        return [centerGlide + farTuck + nearOpen, pitchDy + shDeformY]
      }
      const torsoShR = evalTorsoTurn(698, 845)
      const torsoShL = evalTorsoTurn(984, 845)
      const chestRest = kin.worldRestDeg.get('chest')
      // Pin shoulder_r / shoulder_l sockets directly to torso's live deformed shoulder edges (0 px seam separation!)
      const shoulderR = canvasDeltaToParentLocal(torsoShR[0], torsoShR[1], chestRest)
      const shoulderL = canvasDeltaToParentLocal(torsoShL[0], torsoShL[1], chestRest)

      // Full-strength Abyssa-matched yaw-tilt arc + single clean sustained-tilt budget (no double soft-clamping!)
      const neckTurn = headYaw * 1.45
      const headTurn = headYaw * 3.10
      const rawSustainedHead = posture.neckRot + posture.headRot + neckTurn + headTurn + thinkHeadRoll + greeting.side * greetWaveEnv * 3.6
      const budgetedHead = 8.6 * Math.tanh(rawSustainedHead / 8.6)
      const neckRot = softRange(
        budgetedHead * 0.28 + tide * 0.30 * ts + tapTilt * 0.30 + .12 * body.lean,
        -3.8,
        3.8,
      )
      const headRot = softRange(
        budgetedHead * 0.72 - tide * 0.36 * ts + tapTilt * 0.72 + .52 * body.lean +
          contact.cheek * (contact.x < 844 ? 2.6 : -2.6),
        -11.0,
        11.0,
      )
      const parentTilt = rootRot + pelvisRot + waistRot + spineRot + chestRot + neckRot
      const headWorldRot = parentTilt + headRot
      // Seat head snugly on neck socket during Pitch UP (matches Abyssa's pitchUpSeatY) & keep cranium CG centered over neck!
      const pitchUpSeatY = Math.max(0, -headLookY) * 10.5
      const headDY = -pBellApex * 1.4 + headLookY * 2.0 + pitchUpSeatY + posture.tuck + body.tuck + thinkTuck
      const headDX = headYaw * 2.4 + posture.headX
      const headShift = canvasDeltaToParentLocal(
        headDX,
        headDY,
        kin.worldRestDeg.get('neck'),
      )

      // Approximate cumulative head world rotation & horizontal/vertical translation for fluid inertia!
      const headWorldX =
        rootX +
        (rootRot + waistRot + spineRot + chestRot) * 5.2 +
        headDX + chestDX
      const headWorldY = rootY + chestDY + headDY

      // 2. Fluid Added Mass on Giant Jellyfish Canopy (Counter-Rotation + Viscous Rim Drag Shear!)
      const bellLagRot = bellMassRot.step(headWorldRot, dt)[0]
      const bellLagX = bellMassX.step(headWorldX, dt)[0]
      const bellLagY = bellMassY.step(headWorldY, dt)[0]

      // Counter-rotate & counter-shift bell relative to head so the heavy water dome resists fast turns
      const bellCounterRot = softRange((bellLagRot - headWorldRot) * 0.80, -5.8, 5.8)
      const bellCounterDX = softRange((bellLagX - headWorldX) * 0.48, -16, 16)
      const bellCounterDY = softRange((bellLagY - headWorldY) * 0.35, -10, 10)

      const bellTilt = softRange(
        bellCounterRot + posture.bellTilt - body.bellShake * 3.8 + springs.bellTilt.step(sampleTide(0.12) * 1.1 * ts - bodyLookX * 0.8, dt),
        -9.5,
        9.5,
      )
      const bellLift = canvasDeltaToParentLocal(
        bellCounterDX - body.bellShake * 9.0,
        -pBellApex * 2.4 + bellCounterDY + body.bellNod * 9.0,
        kin.worldRestDeg.get('head'),
      )

      // Smooth washout horizontal drag velocity of canopy through surrounding ocean water
      const bellDragVelX = clamp(headWorldX - bellLagX, -32, 32)

      // 3D Hollow-Hemisphere Jellyfish Canopy Field:
      // 1) Perimeter (interiorW -> 0) uses 100% IDENTICAL pulse & drag on bell_rim and bell_ribs
      //    so cyan ribs NEVER poke outside bell_rim at any pulse phase!
      // 2) Full 3D dome perspective on headYaw/headPitch: far canopy rim foreshortens inward,
      //    near rim opens softly, and deep inner cavity ceiling glides opposite behind her round skull!
      const makeBellCore = (phaseLag, ampScale, isOuterRim, dragScale) => (x, y) => {
        const rx = (x - 838) / 600
        const ry = clamp((y - 20) / 880, 0, 1)
        const rimW = smoothstep(ry * 1.15)
        const rimDragW = smoothstep((ry - 0.14) / 0.86)
        // Interior dome weight: 1 at center cavity behind head, strictly 0 along entire outer silhouette rim!
        const rDome = Math.hypot(rx * 1.02, (ry - 0.48) * 1.35)
        const interiorW = smoothstep((0.88 - rDome) / 0.42)
        const pOuter = clamp(sampleWave(ry * 0.16) + posture.bellOpen + light.shimmer * .10 + thinkBellOpen, -0.68, 1.48)
        const pInner = clamp(sampleWave(ry * 0.16 + phaseLag) * ampScale + posture.bellOpen + thinkBellOpen, -0.68, 1.48)
        const pLocal = pOuter * (1 - interiorW) + pInner * interiorW
        const dragUse = 0.54 * (1 - interiorW) + dragScale * interiorW
        const radialScale = 0.20 + 0.80 * rimW
        const viscousDragX = -bellDragVelX * dragUse * rimDragW
        const viscousDragY = -bellDragVelX * rx * dragUse * 0.30 * rimDragW
        // Behind-head 3D dome parallax + far-rim elliptical perspective foreshortening!
        const yawSign = headYaw === 0 ? 0 : Math.sign(headYaw)
        const yawAbs = Math.abs(headYaw)
        const farSide = rx * yawSign
        const farForeshorten = farSide > 0 ? -yawSign * yawAbs * 24.0 * smoothstep(farSide / 0.95) * (0.35 + 0.65 * rimW) : 0
        const nearOpen = farSide < 0 ? -yawSign * yawAbs * 10.5 * smoothstep(-farSide / 0.95) * (0.35 + 0.65 * rimW) : 0
        const sharedX = -headYaw * 18.0 * (0.45 + 0.55 * ry) + farForeshorten + nearOpen
        const bellPitchEff = clamp(headPitch + body.bellNod * 0.68, -1.25, 1.35)
        const pitchTiltY = bellPitchEff * 12.0 * (1 - ry) - bellPitchEff * 12.0 * (0.35 + 0.65 * ry)
        // Differential depth strictly INSIDE the hollow dome (0 px rim separation!)
        const diffX = isOuterRim ? headYaw * 10.0 * interiorW : -headYaw * 26.0 * interiorW
        const diffY = isOuterRim ? bellPitchEff * 9.0 * interiorW : -bellPitchEff * 18.0 * interiorW
        const squeezeX = -rx * pLocal * 50 * radialScale + sharedX + diffX + viscousDragX
        const crownDomeY = -pLocal * (1 - ry) * 5.4
        const rimSweepY = pLocal * rimW * (0.22 + 0.78 * Math.abs(rx)) * 21
        return [squeezeX, crownDomeY + rimSweepY + pitchTiltY + diffY + viscousDragY]
      }
      const bellRimCore = makeBellCore(0.0, 1.0, true, 0.56)
      const bellRibsCore = makeBellCore(0.055, 0.86, false, 0.52)
      const bellRimField = (_u, _v, x, y) => {
        const [dx, dy] = bellRimCore(x, y)
        const dent = contact.pressure * Math.exp(-(((x - contact.x) / 170) ** 2 + ((y - contact.y) / 180) ** 2))
        return [dx, dy + 13 * dent]
      }
      const bellRibsField = (_u, _v, x, y) => bellRibsCore(x, y)

      // 3. Hanging droplets coupled to live inner-cavity vs outer-rim bell motion
      const bellWorldRest = kin.worldRestDeg.get('bell')
      const rimInner = bellRibsCore(DRIP_ANCHORS.inner[0], DRIP_ANCHORS.inner[1])
      const rimRight = bellRimCore(DRIP_ANCHORS.right[0], DRIP_ANCHORS.right[1])
      const rimLeft = bellRimCore(DRIP_ANCHORS.left[0], DRIP_ANCHORS.left[1])

      const invDt = dt > 1e-4 ? 1 / dt : 0
      const vxInner = clamp((rimInner[0] - prevRim.inner[0]) * invDt, -260, 260)
      const vyInner = clamp((rimInner[1] - prevRim.inner[1]) * invDt, -260, 260)
      const vxRight = clamp((rimRight[0] - prevRim.right[0]) * invDt, -260, 260)
      const vyRight = clamp((rimRight[1] - prevRim.right[1]) * invDt, -260, 260)
      const vxLeft = clamp((rimLeft[0] - prevRim.left[0]) * invDt, -260, 260)
      const vyLeft = clamp((rimLeft[1] - prevRim.left[1]) * invDt, -260, 260)
      prevRim = { inner: rimInner, right: rimRight, left: rimLeft }

      const innerRot = springs.dripInnerRot.step(vxInner * 0.11 + sampleTide(0.18) * 3.8 - pBellRim * 3.5, dt)
      const innerStretch = springs.dripInnerStretch.step(
        clamp(-vyInner * 0.0010 + pBellRim * 0.075, -0.13, 0.16),
        dt,
      )

      const rightRot = springs.dripRightRot.step(
        vxRight * 0.13 + sampleTide(0.22) * 4.5 - sampleCenteredWave(0.20) * 5.5,
        dt,
      )
      const rightStretch = springs.dripRightStretch.step(
        clamp(-vyRight * 0.0012 + sampleWave(0.22) * 0.09, -0.14, 0.18),
        dt,
      )

      const leftRot = springs.dripLeftRot.step(
        vxLeft * 0.12 + sampleTide(0.22) * 4.5 + sampleCenteredWave(0.23) * 5.5,
        dt,
      )
      const leftStretch = springs.dripLeftStretch.step(
        clamp(-vyLeft * 0.0011 + sampleWave(0.25) * 0.09, -0.14, 0.18),
        dt,
      )

      const beadShiftX = springs.dripBeadX.step(rimRight[0] - rightRot * 0.55, dt)
      const beadShiftY = springs.dripBeadY.step(
        rimRight[1] + sampleWave(0.34) * 14 + rightStretch * 32,
        dt,
      )
      const beadJelly = springs.dripBeadJelly.step(sampleWave(0.36) * 0.07, dt)

      const posInner = canvasDeltaToParentLocal(rimInner[0], rimInner[1], bellWorldRest)
      const posRight = canvasDeltaToParentLocal(rimRight[0], rimRight[1], bellWorldRest)
      const posLeft = canvasDeltaToParentLocal(rimLeft[0], rimLeft[1], bellWorldRest)
      const posBead = canvasDeltaToParentLocal(beadShiftX, beadShiftY, bellWorldRest)

      // 4. 3D Cylindrical Jelly Skirt Field (front dome vs opposite-parallax rear lining -> legs nested inside!)
      //    Waist collar (y <= 1054) is strictly zero-deform and bone-welded to spine so torso <-> skirt never cracks open.
      const makeSkirtField = (phaseLag, parallaxX, parallaxY) => (_u, _v, x, y) => {
        const sy = clamp((y - 1054) / 620, 0, 1)
        const hemW = smoothstep(sy) * sy
        if (hemW <= 1e-4) return [0, 0]
        const sx = (x - 842) / 480
        const pLocal = clamp(sampleWave(0.15 + sy * 0.18 + phaseLag) + (posture.bellOpen + thinkBellOpen) * 0.35, -0.75, 1.5)
        const dx = (-sx * pLocal * 40 + parallaxX) * hemW
        const scallopCurl = Math.cos(sx * Math.PI * 2.2) * pLocal * 3.6
        const dy = (pLocal * 14.0 * (0.35 + 0.65 * Math.abs(sx)) - scallopCurl + parallaxY) * hemW
        return [dx, dy]
      }
      const skirtSwayX = -(sampleTide(0.22) * 0.85 + bodyLookX * 0.45 - pelvisRot * 0.35 - waistRot - spineRot) * 9.0
      const skirtFrontField = makeSkirtField(0.0, bodyLookX * 5.0 + sampleTide(0.20) * 4.2 * ts + skirtSwayX, bodyLookY * 2.0)
      const skirtLiningField = makeSkirtField(0.05, -bodyLookX * 4.5 - sampleTide(0.25) * 3.6 * ts, -bodyLookY * 1.6)

      // Serene fluid underwater jellyfish arm S-wave: calm upper arm + trailing forearm + feathered wrist
      // (more supple than single-piece original, while keeping click/gaze feedback delicate & zombie-free)
      const armPhase = Math.PI * 2 * pulsePhase - 1.15
      const thinkWaveMul = thinkSpec ? 1 + (thinkSpec.waveScale - 1) * thinkW : 1
      const drift = still ? 0 : 0.72 * blend.amp * posture.armWaveScale * thinkWaveMul
      const armTide = still ? 0 : sampleTide(0.24) * ts * posture.armWaveScale * thinkWaveMul
      // Whisper-gentle natural stir while crossfading out (zero twisting or foreshortening distortion!)
      const glassStir = smootherstep(glassTouch.progress / 0.65)
      // Keep the off-hand extra serene while the right palm is raised against the observation glass
      const offHandCalm = 1 - glassRaiseEase * 0.50
      // Active greeting underwater hand-wave (distinct 2-stroke forearm + feathered wrist back-and-forth wave)
      const greetWaveFore = greetWaveEnv > 0 && !still ? Math.sin(greetWavePhase - 0.45) : 0
      const greetWaveHand = greetWaveEnv > 0 && !still ? Math.sin(greetWavePhase - 0.95) : 0
      const greetUR = greeting.side < 0 ? greetWaveEnv * (5.2 + 2.4 * greetWaveOsc) : -greetWaveEnv * 1.4
      const greetUL = greeting.side > 0 ? greetWaveEnv * (5.2 + 2.4 * greetWaveOsc) : -greetWaveEnv * 1.4
      const greetFR = greeting.side < 0 ? greetWaveEnv * (4.2 + 6.4 * greetWaveFore) : -greetWaveEnv * 1.0
      const greetFL = greeting.side > 0 ? greetWaveEnv * (4.2 + 6.4 * greetWaveFore) : -greetWaveEnv * 1.0
      const greetHR = greeting.side < 0 ? greetWaveEnv * (2.6 + 11.8 * greetWaveHand) : -greetWaveEnv * 1.2
      const greetHL = greeting.side > 0 ? greetWaveEnv * (2.6 + 11.8 * greetWaveHand) : -greetWaveEnv * 1.2
      // Thinking-idle arm modulation (calm poise / excited playful micro-flutter / sad relaxed droop)
      const thinkArmU = thinkSpec ? thinkSpec.armU * thinkW : 0
      const thinkArmF = thinkSpec ? thinkSpec.armF * thinkW : 0
      const thinkArmH = thinkSpec ? thinkSpec.armH * thinkW : 0
      const excFlutterR = thinking.mode === 'excited' && !still ? Math.sin(thinkAge * 5.0) * 2.2 * thinkW : 0
      const excFlutterL = thinking.mode === 'excited' && !still ? Math.sin(thinkAge * 5.0 - 0.55) * 2.2 * thinkW : 0
      const excWristR = thinking.mode === 'excited' && !still ? Math.sin(thinkAge * 5.0 - 0.85) * 3.4 * thinkW : 0
      const excWristL = thinking.mode === 'excited' && !still ? Math.sin(thinkAge * 5.0 - 1.40) * 3.4 * thinkW : 0
      // Gaze & body-turn asymmetry: gentle buoyant sympathy on the near side without swinging the far arm
      const gazeSide = clamp(bodyLookX, -1, 1)
      const armNearL = Math.max(0, gazeSide), armNearR = Math.max(0, -gazeSide)
      const hoverBoost = !still && pointer.inside ? 1.0 : 0.35
      // Touch accompaniment: patting bell gently buoys both arms; poking cheek gives a light shoulder/wrist stir
      const patLift = contact.kind === 'pat_bell' ? contact.pressure : 0
      const cheekSide = contact.kind === 'poke_cheek' ? contact.cheek : 0
      const cheekR = cheekSide * (contact.x < 844 ? 1 : 0.15)
      const cheekL = cheekSide * (contact.x >= 844 ? 1 : 0.15)
      const floatJoint = (spring, poseAngle, amplitude, lag, accent) =>
        spring.step(poseAngle + drift * amplitude * Math.sin(armPhase - lag) + accent, dt)
      const upperRotR = floatJoint(
        springs.upperArmR,
        posture.armUR * (1 - thinkW) + thinkArmU + greetUR + armNearR * 1.8 * hoverBoost - armNearL * 0.6 * hoverBoost + patLift * 2.0 + cheekR * 1.6 + armTide * 0.8,
        3.6,
        0,
        body.armBloom * 0.45 + glassStir * 2.8,
      )
      const upperRotL = -floatJoint(
        springs.upperArmL,
        (posture.armUL * (1 - thinkW) + thinkArmU + greetUL + armNearL * 1.8 * hoverBoost - armNearR * 0.6 * hoverBoost + patLift * 2.0 + cheekL * 1.6) * offHandCalm - armTide * 0.8,
        3.6,
        0.30,
        body.armBloom * 0.45 * offHandCalm,
      )
      const foreRotR = floatJoint(
        springs.forearmR,
        posture.armFR * (1 - thinkW) + thinkArmF + excFlutterR + greetFR + armNearR * 1.5 * hoverBoost - armNearL * 0.4 * hoverBoost + patLift * 1.8 + cheekR * 1.3 + armTide * 1.0,
        4.8,
        0.65,
        body.armBloom * 0.40 - glassStir * 3.8,
      )
      const foreRotL = -floatJoint(
        springs.forearmL,
        (posture.armFL * (1 - thinkW) + thinkArmF + excFlutterL + greetFL + armNearL * 1.5 * hoverBoost - armNearR * 0.4 * hoverBoost + patLift * 1.8 + cheekL * 1.3) * offHandCalm - armTide * 1.0,
        4.8,
        0.95,
        body.armBloom * 0.40 * offHandCalm,
      )
      const handRotR = floatJoint(
        springs.handR,
        posture.handR * (1 - thinkW) + thinkArmH + excWristR + greetHR + armNearR * 2.2 * hoverBoost - armNearL * 0.7 * hoverBoost + patLift * 2.6 - cheekR * 2.4 + armTide * 1.5,
        7.2,
        1.32,
        body.armBloom * 0.50 - glassStir * 2.8,
      )
      const handRotL = -floatJoint(
        springs.handL,
        (posture.handL * (1 - thinkW) + thinkArmH + excWristL + greetHL + armNearL * 2.2 * hoverBoost - armNearR * 0.7 * hoverBoost + patLift * 2.6 - cheekL * 2.4) * offHandCalm - armTide * 1.5,
        7.2,
        1.62,
        body.armBloom * 0.50 * offHandCalm,
      )

      // =========================================================================
      // 6. WORLD-SPACE SILKY UNDERWATER FLUID HAIR (ZERO STEEL-PLATE FK SNAP!)
      // Convention for downward hair bones (~+90 deg in y-down canvas):
      //   +deg (CW)  -> swings tip toward SCREEN-LEFT (-X)
      //   -deg (CCW) -> swings tip toward SCREEN-RIGHT (+X)
      // Why world-space solving eliminates steel-plate snapping on clicks/turns:
      //   Each spring integrates its segment's WORLD-SPACE angle in water (starting calm
      //   at ~0 deg under gravity/buoyancy, slowly following parent motion & water drag).
      //   Local FK deltas are computed DIRECTLY as (theta_i_world - theta_parent_world)
      //   with ZERO extra spring delay on the headWorldRot cancellation, so on frame 1 of
      //   a head tilt the hair stays suspended in water and trails organically afterward!
      // =========================================================================
      const rLag = hairRotLag.step(headWorldRot, dt)
      const xLag = hairPosLag.step(headWorldX, dt)

      // Washout horizontal drag (positive dX = head moved RIGHT -> water pushes hanging hair LEFT = +deg CW)
      const dR1 = headWorldRot - rLag[0]
      const dX1 = clamp(headWorldX - xLag[0], -20, 20)
      const dX2 = clamp(xLag[0] - xLag[1], -20, 20)
      const dX3 = clamp(xLag[1] - xLag[2], -20, 20)
      const dX4 = clamp(xLag[2] - xLag[3], -20, 20)
      const dX12 = clamp(headWorldX - xLag[1], -24, 24)

      // 6a. Front bangs: stay proudly IN FRONT of forehead in 3D Yaw (no static counter-rotation fighting the turn!)
      //     with silky tip-only underwater fluid bend & cylindrical forehead wrap!
      const pBang = sampleCenteredWave(0.12, 1.0, 0.85)
      const tideBang = sampleTide(0.14) * ts
      const bangWorldC = springs.bangC.step(headWorldRot * 0.94 + tideBang * 0.28 + dX1 * 0.04, dt)
      const bangWorldR = springs.bangR.step(headWorldRot * 0.94 - pBang * 0.30 + tideBang * 0.32 + dX1 * 0.05, dt)
      const bangWorldL = springs.bangL.step(headWorldRot * 0.94 + pBang * 0.30 + tideBang * 0.32 + dX1 * 0.05, dt)
      const bangCRot = softRange(bangWorldC - headWorldRot, -2.0, 2.0)
      const bangRRot = softRange(bangWorldR - headWorldRot, -2.4, 2.4)
      const bangLRot = softRange(bangWorldL - headWorldRot, -2.4, 2.4)

      const makeBangField = (phaseOff, sideSign) => (u, v) => {
        // 3D cylindrical forehead-bang perspective & foreground float:
        // far bang narrows & wraps cleanly; bang tips arc noticeably ahead of the forehead!
        const yawAbs = Math.abs(headYaw)
        let perspDx = headYaw * 1.8 * smoothstep(v / 0.85)
        if (sideSign !== 0 && yawAbs > 1e-4) {
          const isFar = (sideSign > 0 && headYaw < 0) || (sideSign < 0 && headYaw > 0)
          const bangW = 82
          const free = smoothstep((v - .12) / .53)
          perspDx += free * (u - 0.5) * bangW * (isFar ? -0.08 * yawAbs : 0.035 * yawAbs)
        }
        const s = smoothstep((v - 0.22) / 0.78)
        if (s <= 1e-4) return [perspDx, 0]
        const s2 = s * s
        const drift =
          Math.sin(t * 1.45 - v * 2.4 + phaseOff + u * 0.8) * 1.65 * ts +
          sideSign * pBang * 1.05 -
          dX1 * 0.14 -
          dR1 * 0.30
        const dx = clamp(drift, -4.5, 4.5) * s2
        const dy = -(dx * dx) / 260
        return [perspDx + dx, dy]
      }
      const bangCField = makeBangField(0.0, 0)
      const bangRField = makeBangField(0.75, +1)
      const bangLField = makeBangField(-0.75, -1)

      // 6b. Sidelocks + teardrop tips: temple-hugging root follows head tilts gracefully (no eye-crossing on 歪头),
      //     while mid & teardrop tips drape softly with underwater buoyancy & drag!
      const pSide1 = sampleCenteredWave(0.16)
      const pSide2 = sampleCenteredWave(0.28)
      const pSide3 = sampleCenteredWave(0.40)

      const sideWR1 = springs.sideR1.step(headWorldRot * 0.44 - pSide1 * 0.65 + sampleTide(0.18) * 0.42 * ts + dX1 * 0.10, dt)
      const sideWR2 = springs.sideR2.step(sideWR1 * 0.58 - pSide2 * 1.05 + sampleTide(0.30) * 0.58 * ts + dX2 * 0.16, dt)
      const sideWR3 = springs.sideR3.step(sideWR2 * 0.65 - pSide3 * 1.65 + sampleTide(0.42) * 0.80 * ts + dX3 * 0.22, dt)
      // Bend around the cheek and recover the original tip angle along the chain.
      const cheekBend = face.puff * 1.8
      const sR1 = softRange(sideWR1 - headWorldRot + cheekBend, -18, 18)
      const sR2 = softRange(sideWR2 - sideWR1 - 2 * cheekBend, -12, 12)
      const sR3 = softRange(sideWR3 - sideWR2 + cheekBend, -12, 12)

      const sideWL1 = springs.sideL1.step(headWorldRot * 0.44 + pSide1 * 0.65 + sampleTide(0.18) * 0.42 * ts + dX1 * 0.10, dt)
      const sideWL2 = springs.sideL2.step(sideWL1 * 0.58 + pSide2 * 1.05 + sampleTide(0.30) * 0.58 * ts + dX2 * 0.16, dt)
      const sideWL3 = springs.sideL3.step(sideWL2 * 0.65 + pSide3 * 1.65 + sampleTide(0.42) * 0.80 * ts + dX3 * 0.22, dt)
      const sL1 = softRange(sideWL1 - headWorldRot - cheekBend, -18, 18)
      const sL2 = softRange(sideWL2 - sideWL1 + 2 * cheekBend, -12, 12)
      const sL3 = softRange(sideWL3 - sideWL2 - cheekBend, -12, 12)

      // 6c. Long Hair-Wings: crown locked (w1=0), smooth world-space S-chain distributes bend organically
      //     from shoulder down to tip (zero sharp shoulder hinge at wing_2!)
      const pw2 = sampleCenteredWave(0.24, 1.24, 0.90)
      const pw3 = sampleCenteredWave(0.38, 1.24, 0.90)
      const pw4 = sampleCenteredWave(0.54, 1.22, 0.92)
      const ws = posture.wingSpread

      const wingWR2 = springs.wingR2.step(headWorldRot * 0.36 - pw2 * 0.90 + ws * 0.14 + sampleTide(0.24) * 0.40 * ts + dX12 * 0.10, dt)
      const wingWR3 = springs.wingR3.step(wingWR2 * 0.66 - pw3 * 1.45 + ws * 0.30 + sampleTide(0.38) * 0.62 * ts + dX3 * 0.16, dt)
      const wingWR4 = springs.wingR4.step(wingWR3 * 0.78 - pw4 * 2.20 + ws * 0.48 + sampleTide(0.54) * 0.92 * ts + dX4 * 0.22, dt)
      const wR1 = 0
      const wR2 = softRange(wingWR2 - headWorldRot, -24, 24)
      const wR3 = softRange(wingWR3 - wingWR2, -14, 14)
      const wR4 = softRange(wingWR4 - wingWR3, -14, 15)

      const wingWL2 = springs.wingL2.step(headWorldRot * 0.36 + pw2 * 0.90 - ws * 0.14 + sampleTide(0.24) * 0.40 * ts + dX12 * 0.10, dt)
      const wingWL3 = springs.wingL3.step(wingWL2 * 0.66 + pw3 * 1.45 - ws * 0.30 + sampleTide(0.38) * 0.62 * ts + dX3 * 0.16, dt)
      const wingWL4 = springs.wingL4.step(wingWL3 * 0.78 + pw4 * 2.20 - ws * 0.48 + sampleTide(0.54) * 0.92 * ts + dX4 * 0.22, dt)
      const wL1 = 0
      const wL2 = softRange(wingWL2 - headWorldRot, -24, 24)
      const wL3 = softRange(wingWL3 - wingWL2, -14, 14)
      const wL4 = softRange(wingWL4 - wingWL3, -15, 14)

      // Helper: continuous depth-interpolated horizontal fluid lag (headWorldX - lag(depth))
      const samplePosLagDiff = (depth01) => {
        const idx = clamp(depth01 * 3, 0, 3)
        const i0 = Math.floor(idx)
        const i1 = Math.min(3, i0 + 1)
        const f = idx - i0
        const lagged = xLag[i0] + (xLag[i1] - xLag[i0]) * f
        return clamp(headWorldX - lagged, -24, 24)
      }

      // =========================================================================
      // 2.5D Cylindrical Neck, Collarbone & Shoulder Turn (welded coaxially to shoulder_r & shoulder_l sockets!)
      const torsoField = (_u, _v, x, y) => evalTorsoTurn(x, y)

      // Wing translucent silk fluid wave & smooth behind-neck 3D rear-plane linkage:
      // - Strictly 0 at y = 625 (unit-test anchor) AND zero steady headYaw at y = 2190 (unit-test release)
      // - Behind neck/shoulders (y = 640..1650): gentle opposite rear-hair parallax (-headYaw) + smooth S-wake!
      const yawWake = (headYaw - wingYawLag.step(headYaw, dt)[0]) * 24
      const fluidAmp = still ? 0 : (0.72 + 0.28 * blend.amp) * (0.45 + 0.55 * ts)
      const makeWingField = (inwardSignX, isRightWing) => (u, _v, _x, y) => {
        const w = smoothstep((y - 640) / 360)
        if (w <= 1e-4) return [0, 0]
        const depth = clamp((y - 640) / 1600, 0, 1)
        const d2 = depth * depth
        // Behind-neck/shoulder 3D rear-plane parallax (peaks at y=750..1200, smoothly 0 at y<=640 and y>=1750!)
        const neckRearW = smoothstep((y - 640) / 160) * smoothstep((1750 - y) / 520)
        const isFarWing = isRightWing ? headYaw < 0 : headYaw > 0
        const rearParallaxX = (-headYaw * 15.0 + (isFarWing ? inwardSignX * Math.abs(headYaw) * 4.5 : 0)) * neckRearW
        const rearParallaxY = -headPitch * 5.0 * neckRearW
        // outerEdge = 0 near inner torso/neck, 1 at gossamer outer fin tip
        const outerEdge = isRightWing ? 1 - u : u
        const edgeFlex = 0.55 + 0.65 * outerEdge * outerEdge
        const sidePhase = isRightWing ? 0.0 : 1.15
        // Two incommensurate slow downward-traveling underwater fluid waves (phase trails toward outer fin edge!)
        const wavePrimary = Math.sin(depth * 4.6 - t * 1.48 - outerEdge * 0.85 + sidePhase)
        const waveRipple = Math.sin(depth * 8.2 - t * 2.28 - outerEdge * 1.45 + sidePhase * 1.6)
        const silkWaveX = (wavePrimary * 9.5 + waveRipple * 4.2 * outerEdge) * (0.18 + 0.82 * d2) * edgeFlex * fluidAmp
        // Gentle radial jellyfish pulse bloom focused softly toward lower outer hem
        const pLocal = sampleCenteredWave(0.20 + depth * 0.44, 1.18, 0.88)
        const pulseSpreadX = inwardSignX * pLocal * (3.2 + 5.2 * outerEdge) * (0.30 + 0.70 * depth)
        const wakeProfile = 0.30 * depth + 0.70 * d2
        const fluidShearX = -samplePosLagDiff(depth) * 0.34 * (0.4 + 0.6 * depth) - yawWake * wakeProfile
        const dx = (silkWaveX + pulseSpreadX + fluidShearX) * w + rearParallaxX
        // Arc-length shortening + delicate vertical membrane buoyancy ripple (zero rubbery stretching!)
        const dyArc = -(dx * dx) / 1850
        const dyWave = (Math.cos(depth * 4.6 - t * 1.48 - outerEdge * 0.9 + sidePhase) * 2.2 * outerEdge * fluidAmp + pLocal * 2.6 * depth) * w
        return [dx, dyArc + dyWave + rearParallaxY]
      }
      const wingFieldR = makeWingField(+1, true)
      const wingFieldL = makeWingField(-1, false)

      // 6d. Central Back-Hair Veil: crown locked (hb1=0), smooth world-space curtain + cohesive behind-neck parallax
      const hbW2 = springs.hairBack2.step(headWorldRot * 0.36 + sampleTide(0.26) * 0.60 * ts + dX12 * 0.09, dt)
      const hbW3 = springs.hairBack3.step(hbW2 * 0.68 + sampleTide(0.42) * 0.88 * ts + dX3 * 0.14, dt)
      const hb1 = 0
      const hb2 = softRange(hbW2 - headWorldRot, -22, 22)
      const hb3 = softRange(hbW3 - hbW2, -13, 13)

      const hairBackField = (u, _v, _x, y) => {
        const w = smoothstep((y - 640) / 360)
        if (w <= 1e-4) return [0, 0]
        const depth = clamp((y - 640) / 1110, 0, 1)
        const d2 = depth * depth
        const neckRearW = smoothstep((y - 640) / 160) * smoothstep((1680 - y) / 480)
        const rearParallaxX = -headYaw * 17.0 * neckRearW
        const rearParallaxY = -headPitch * 5.0 * neckRearW
        const pShaped = sampleCenteredWave(0.18 + depth * 0.36, 1.20, 0.88)
        const sx = (u - 0.5) * 2
        const curtainWave = Math.sin(depth * 4.2 - t * 1.38 + sx * 0.9) * 6.5 * (0.20 + 0.80 * d2) * fluidAmp
        const fluidShearX = -samplePosLagDiff(depth * 0.85) * 0.30 - yawWake * (0.26 * depth + 0.54 * d2)
        const dx = (curtainWave - sx * pShaped * 11.5 * depth + fluidShearX) * w + rearParallaxX
        const dy = (-(dx * dx) / 1600 + pShaped * 4.2 * (0.4 + 0.6 * Math.abs(sx)) * depth) * w + rearParallaxY
        return [dx, dy]
      }

      // 7. Floating underwater legs (gentle non-overlapping sway: never cross thighs inward!)
      const pLeg1 = sampleCenteredWave(0.26, 1.0, 1.0)
      const pLeg2 = sampleCenteredWave(0.40, 1.0, 1.0)
      const pLeg3 = sampleCenteredWave(0.54, 1.0, 1.0)
      const ls = Math.max(0, posture.legSpread)
      const thighR = softRange(springs.thighR.step(-pLeg1 * 1.2 + ls + sampleTide(0.28) * 0.85 * ts, dt), -0.6, 5.5)
      const shinR = softRange(springs.shinR.step(-pLeg2 * 1.6 - ls * 0.3 + sampleTide(0.40) * 1.0 * ts, dt), -5.0, 5.0)
      const footR = softRange(springs.footR.step(-pLeg3 * 2.2 + sampleTide(0.52) * 1.2 * ts, dt), -6.5, 6.5)

      const thighL = softRange(springs.thighL.step(+pLeg1 * 1.2 - ls + sampleTide(0.28) * 0.85 * ts, dt), -5.5, 0.6)
      const shinL = softRange(springs.shinL.step(+pLeg2 * 1.6 + ls * 0.3 + sampleTide(0.40) * 1.0 * ts, dt), -5.0, 5.0)
      const footL = softRange(springs.footL.step(+pLeg3 * 2.2 + sampleTide(0.52) * 1.2 * ts, dt), -6.5, 6.5)

      // 8. Expressive ACGN Face & Vivid Multi-Plane 2.5D Parallax
      const headWorldRest = kin.worldRestDeg.get('head')
      const irisWorldRestR = kin.worldRestDeg.get('iris_r')
      const irisWorldRestL = kin.worldRestDeg.get('iris_l')

      // Binocular-converged 3D gaze & anime iris roundness preservation:
      // - Keep sclera/lashes/irises vertically locked (zero opposite-pivot gap above pupils!)
      // - Scale gaze travel per eye aperture (wider near eye travels slightly more, narrower far eye
      //   travels slightly less & cancels the morph inward-center offset -> both pupils converge cleanly!)
      // - Preserve round anime far-pupil fullness (scaleY = horizontal width on head-aligned iris bones)
      //   so the far pupil never squishes into a tiny vacant bead on 3/4 turns!
      const farR = Math.max(0, -headYaw)
      const nearR = Math.max(0, headYaw)
      const farL = Math.max(0, headYaw)
      const nearL = Math.max(0, -headYaw)
      const sideGlance = 8.5 * face.glance
      const irisDxR = eyeLookX * (6.2 + nearR * 0.55 - farR * 1.45) + nearR * 1.05 + farR * 1.15 + sideGlance
      const irisDxL = eyeLookX * (6.2 + nearL * 0.55 - farL * 1.45) - farL * 1.15 - nearL * 1.05 + sideGlance
      const irisDy = eyeLookY * 4.0
      const irisShiftR = canvasDeltaToParentLocal(irisDxR, irisDy, headWorldRest)
      const irisShiftL = canvasDeltaToParentLocal(irisDxL, irisDy, headWorldRest)
      // On iris_r/l (rot 0° under -90° head), scaleX = vertical height & scaleY = horizontal width.
      // Subtle centered pupil contraction on 'serious' sharpens focus while preserving highlight alignment.
      const focusScale = 1 - 0.04 * face.focus
      const focusLift = (1 - focusScale) * 32
      const irisWidthGuardR = (1 + farR * 0.10 - nearR * 0.025) * focusScale
      const irisWidthGuardL = (1 + farL * 0.10 - nearL * 0.025) * focusScale

      const hiDX = hiJellyX + eyeLookX * 1.2 * (1 - Math.abs(headYaw) * 0.18) + tide * 0.4
      const hiDY = hiJellyY + eyeLookY * .75
      const hiShiftR = canvasDeltaToParentLocal(hiDX, hiDY, irisWorldRestR)
      const hiShiftL = canvasDeltaToParentLocal(hiDX, hiDY, irisWorldRestL)

      const browShift = canvasDeltaToParentLocal(
        0,
        4.2 * blink - pBellApex * 0.9 - tapGlow * 2.0 - 5 * tapSurprise,
        headWorldRest,
      )
      // Keep hair_cap at natural 1:1 proportions (no vertical cone stretch!);
      const backHairParallax = { x: 0, y: 0 }

      // Volume-preserving elastic jelly squash/stretch on root (root rot=-90° -> scaleX=vertical, scaleY=horizontal!)
      const rootScaleV = ROOT_SAFE_SCALE * (1 - body.squash)
      const rootScaleH = ROOT_SAFE_SCALE * (1 + body.squash * 0.85)
      const bones = {
        root: { x: rootX, y: rootY, rotation: rootRot, scaleX: rootScaleV, scaleY: rootScaleH },
        pelvis: { rotation: pelvisRot },
        waist: { rotation: waistRot },
        spine: { rotation: spineRot },
        chest: { x: chestLift.x, y: chestLift.y, rotation: chestRot },
        neck: { rotation: neckRot },
        head: { x: headShift.x, y: headShift.y, rotation: headRot },

        bell: { x: bellLift.x, y: bellLift.y, rotation: bellTilt },
        bell_ribs: {},
        bell_rim: {},
        bell_drip_inner: {
          x: posInner.x,
          y: posInner.y,
          rotation: innerRot,
          scaleX: 1 + innerStretch,
          scaleY: 1 / Math.sqrt(1 + innerStretch),
        },
        bell_drip_r: {
          x: posRight.x,
          y: posRight.y,
          rotation: rightRot,
          scaleX: 1 + rightStretch,
          scaleY: 1 / Math.sqrt(1 + rightStretch),
        },
        bell_drip_r_bead: {
          x: posBead.x,
          y: posBead.y,
          rotation: rightRot * 0.45,
          scaleX: 1 + beadJelly,
          scaleY: 1 / Math.sqrt(1 + beadJelly),
        },
        bell_drip_l: {
          x: posLeft.x,
          y: posLeft.y,
          rotation: leftRot,
          scaleX: 1 + leftStretch,
          scaleY: 1 / Math.sqrt(1 + leftStretch),
        },

        // Exact 0.00px waist weld: lock skirt's waist collar to spine's world transform (hem sway lives in skirtFrontField)
        skirt: (() => {
          const wRad = waistRot * DEG
          const wsRad = (waistRot + spineRot) * DEG
          return {
            x: (210 + 95 * Math.cos(wRad) - 40 * Math.cos(wsRad)) - 265,
            y: 95 * Math.sin(wRad) - 40 * Math.sin(wsRad),
            rotation: waistRot + spineRot,
          }
        })(),
        skirt_lining: { rotation: sampleTide(0.27) * 0.45 - bodyLookX * 0.35 - pelvisRot * 0.35 },

        shoulder_r: { ...shoulderR, rotation: 0 },
        upper_arm_r: { rotation: upperRotR },
        forearm_r: { rotation: foreRotR },
        hand_r: { rotation: handRotR },

        shoulder_l: { ...shoulderL, rotation: 0 },
        upper_arm_l: { rotation: upperRotL },
        forearm_l: { rotation: foreRotL },
        hand_l: { rotation: handRotL },

        thigh_r: { rotation: thighR },
        shin_r: { rotation: shinR },
        foot_r: { rotation: footR },
        thigh_l: { rotation: thighL },
        shin_l: { rotation: shinL },
        foot_l: { rotation: footL },

        wing_r1: { x: backHairParallax.x, y: backHairParallax.y, rotation: wR1 },
        wing_r2: { rotation: wR2 },
        wing_r3: { rotation: wR3 },
        wing_r4: { rotation: wR4 },
        wing_l1: { x: backHairParallax.x, y: backHairParallax.y, rotation: wL1 },
        wing_l2: { rotation: wL2 },
        wing_l3: { rotation: wL3 },
        wing_l4: { rotation: wL4 },

        hair_back_1: { x: backHairParallax.x, y: backHairParallax.y, rotation: hb1 },
        hair_back_2: { rotation: hb2 },
        hair_back_3: { rotation: hb3 },

        sidelock_r1: { rotation: sR1 },
        sidelock_r2: { rotation: sR2 },
        sidelock_r3: { rotation: sR3 },
        sidelock_l1: { rotation: sL1 },
        sidelock_l2: { rotation: sL2 },
        sidelock_l3: { rotation: sL3 },

        hair_cap: { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 },
        bang_c: { rotation: bangCRot },
        bang_r: { rotation: bangRRot },
        bang_l: { rotation: bangLRot },

        iris_r: { x: irisShiftR.x + focusLift, y: irisShiftR.y, scaleX: focusScale, scaleY: irisWidthGuardR },
        iris_l: { x: irisShiftL.x + focusLift, y: irisShiftL.y, scaleX: focusScale, scaleY: irisWidthGuardL },
        highlight_r: { x: hiShiftR.x, y: hiShiftR.y },
        highlight_l: { x: hiShiftL.x, y: hiShiftL.y },
        brow_r: { x: browShift.x, y: browShift.y, rotation: -1.5 * blink },
        brow_l: { x: browShift.x, y: browShift.y, rotation: 1.5 * blink },
        mouth: { scaleX: 1 + pBellApex * 0.025 },
      }

      // 5b. 3-Part Glass-Touch Arm: Clean Undistorted Crossfade -> Subtle Depth Kiss + Glass-Plane 2-Bone IK Pinning
      let glassUpperRot = 0, glassForeRot = 0, glassHandRot = 0
      const glassDepthScale = 0.96 + 0.04 * (1 - glassApproach)
      if (glassArmAlpha > 0.001 || glassTouch.progress > 0.10) {
        const shWorld = evalShoulderSocketWorld(kin, bones)
        // Rest wrist on glass plane under ROOT_SAFE_SCALE around root (844, 1300)
        const restWrX = 844 + (GLASS_ARM.wrRest[0] - 844) * ROOT_SAFE_SCALE
        const restWrY = 1300 + (GLASS_ARM.wrRest[1] - 1300) * ROOT_SAFE_SCALE
        const restShX = 844 + (GLASS_ARM.shRest[0] - 844) * ROOT_SAFE_SCALE
        const restShY = 1300 + (GLASS_ARM.shRest[1] - 1300) * ROOT_SAFE_SCALE
        // Keep palm 86% pinned to the glass plane while body floats softly behind it (zero twisted approach arc!)
        const shDeltaX = shWorld.x - restShX
        const shDeltaY = shWorld.y - restShY
        const microBreathX = Math.sin(t * 0.92 + 0.4) * 1.2 * glassSeat
        const microBreathY = Math.sin(t * 1.48) * 1.4 * glassSeat
        const targetWrX = restWrX + shDeltaX * 0.14 + microBreathX - glassTouch.pointerNear * 2.2
        const targetWrY = restWrY + shDeltaY * 0.14 + microBreathY - glassTouch.pointerNear * 2.6
        const ik = solveGlassArmIK(shWorld.x, shWorld.y, shWorld.rotDelta, targetWrX, targetWrY, shWorld.scale)
        const pinW = 1 - glassApproach * 0.55
        const cushionSettle = glassKissPulse * 0.9
        const tgtUpper = softRange(ik.upper * pinW - cushionSettle * 0.3, -9.0, 9.0)
        const tgtFore = softRange(ik.fore * pinW + glassApproach * 4.0 + cushionSettle * 0.5, -12.0, 14.0)
        const tgtHandApproach = -glassApproach * 2.5 - cushionSettle * 0.3 + Math.sin(t * 1.15) * 0.6 * glassSeat
        if (still || !glassTouch.seeded) {
          glassTouch.seeded = true
          springs.glassUpper.pos = glassUpperRot = tgtUpper; springs.glassUpper.vel = 0
          springs.glassFore.pos = glassForeRot = tgtFore; springs.glassFore.vel = 0
          springs.glassHand.pos = tgtHandApproach; springs.glassHand.vel = 0
        } else {
          glassUpperRot = springs.glassUpper.step(tgtUpper, dt)
          glassForeRot = springs.glassFore.step(tgtFore, dt)
        }
        // Keep the 5 fingertips serenely upright right through the crossfade and glass press
        const exactUprightHand = wrapDeg180(-(shWorld.rotDelta + glassUpperRot + glassForeRot))
        const handApproachSmooth = still ? tgtHandApproach : springs.glassHand.step(tgtHandApproach, dt)
        glassHandRot = softRange(exactUprightHand + handApproachSmooth, -18.0, 18.0)
      } else {
        glassTouch.seeded = false
        springs.glassUpper.reset()
        springs.glassFore.reset()
        springs.glassHand.reset()
      }
      const glassHandPressScaleX = glassDepthScale * (1 + glassPressAmt * 0.022)
      const glassHandPressScaleY = glassDepthScale * (1 + glassPressAmt * 0.028)
      bones.arm_r_glass_upper = { rotation: glassUpperRot }
      bones.arm_r_glass_forearm = { rotation: glassForeRot }
      bones.arm_r_glass_hand = {
        rotation: glassHandRot,
        scaleX: glassHandPressScaleX,
        scaleY: glassHandPressScaleY,
      }

      // Smooth deltoid shoulder-cap pin: unwinds upper-arm bone rotation across the top shoulder & armpit crease
      // (y <= yPinTop -> 100% locked to torso shoulder edge; y >= yFree -> 0% so elbow & forearm stay 100% free!)
      const makeShoulderPinField = (pivotX, pivotY, rotDeg, yPinTop, yFree) => {
        const radBase = -rotDeg * DEG
        return (_u, _v, x, y) => {
          const pinW = smoothstep((yFree - y) / (yFree - yPinTop))
          if (pinW <= 1e-4) return [0, 0]
          const a = radBase * pinW
          const dx = x - pivotX, dy = y - pivotY
          const c = Math.cos(a), s = Math.sin(a)
          return [dx * c - dy * s - dx, dx * s + dy * c - dy]
        }
      }
      // Directional elbow/wrist collar pin: unwinds child-segment local rotation across the tucked-in overlap cuff
      // (s <= sPin -> 100% locked to parent bone with 0px cuff pop-out; s >= sFree -> 0% so palm & fingers stay crisp!)
      const makeJointPinField = (pivotX, pivotY, dirX, dirY, rotDeg, sPin, sFree) => {
        const radBase = -rotDeg * DEG
        const span = sFree - sPin
        return (_u, _v, x, y) => {
          const dx = x - pivotX, dy = y - pivotY
          const s = dx * dirX + dy * dirY
          const pinW = smoothstep((sFree - s) / span)
          if (pinW <= 1e-4) return [0, 0]
          const a = radBase * pinW
          const c = Math.cos(a), sn = Math.sin(a)
          return [dx * c - dy * sn - dx, dx * sn + dy * c - dy]
        }
      }

      const deform = {
        bell_ribs: { grid: [10, 8], field: bellRibsField },
        bell_rim: { grid: [10, 8], field: bellRimField },
        torso: { grid: [8, 6], field: torsoField },
        skirt: { grid: [10, 8], field: skirtFrontField },
        skirt_lining: { grid: [10, 4], field: skirtLiningField },
        hair_back: { grid: [8, 12], field: hairBackField },
        wing_r: { grid: [5, 12], field: wingFieldR },
        wing_l: { grid: [5, 12], field: wingFieldL },
        bang_c: { grid: [3, 4], field: bangCField },
        bang_r: { grid: [3, 4], field: bangRField },
        bang_l: { grid: [3, 4], field: bangLField },
      }
      if (Math.abs(upperRotR) > 0.08 && glassOldArmAlpha > 0.01) {
        deform.arm_r_upper = { grid: [4, 7], field: makeShoulderPinField(680, 875, upperRotR, 855, 980) }
      }
      if (Math.abs(foreRotR) > 0.08 && glassOldArmAlpha > 0.01) {
        deform.arm_r_forearm = { grid: [6, 12], field: makeJointPinField(643, 1127, -0.4194, 0.9078, foreRotR, 18, 122) }
      }
      if (Math.abs(handRotR) > 0.08 && glassOldArmAlpha > 0.01) {
        deform.arm_r_hand = { grid: [8, 6], field: makeJointPinField(503, 1430, -0.8922, 0.4517, handRotR, -8, 38) }
      }
      if (Math.abs(upperRotL) > 0.08) {
        deform.arm_l_upper = { grid: [4, 7], field: makeShoulderPinField(990, 880, upperRotL, 855, 980) }
      }
      if (Math.abs(foreRotL) > 0.08) {
        deform.arm_l_forearm = { grid: [6, 12], field: makeJointPinField(1051, 1135, 0.4321, 0.9018, foreRotL, 18, 122) }
      }
      if (Math.abs(handRotL) > 0.08) {
        deform.arm_l_hand = { grid: [8, 6], field: makeJointPinField(1184, 1413, 0.8910, 0.4540, handRotL, -8, 38) }
      }
      if (glassArmAlpha > 0.01 && Math.abs(glassUpperRot) > 0.08) {
        deform.arm_r_glass_upper = { grid: [4, 6], field: makeShoulderPinField(680, 875, glassUpperRot, 845, 945) }
      }
      if (glassArmAlpha > 0.01 && glassPressAmt > 0.005) {
        // Wrist-pinned procedural jelly flatten-swell across the palm & 5 fingertips against glass
        const pAmt = glassPressAmt
        deform.arm_r_glass_hand = {
          grid: [6, 6],
          field: (_u, _v, x, y) => {
            const wristPin = smoothstep((976 - y) / 56)
            if (wristPin <= 1e-4) return [0, 0]
            const cx = 710.0, cy = 886.0
            const spreadX = (x - cx) * 0.032 * pAmt * wristPin
            const spreadY = (y - cy) * 0.022 * pAmt * wristPin
            // Extra soft upper-finger cushion toward the glass contact plane
            const tipW = smoothstep((860 - y) / 72)
            return [spreadX, spreadY - tipW * 1.4 * pAmt]
          },
        }
      }

      let slotMix = poseBrows(mood.brow, dt, deform)
      const slots = { eye_expr: face.eye, brow_expr: face.brow }
      const opacity = {
        arm_r_glass_upper: glassArmAlpha,
        arm_r_glass_forearm: glassArmAlpha,
        arm_r_glass_hand: glassArmAlpha,
      }
      if (glassOldArmAlpha < 0.999) {
        opacity.arm_r_upper = glassOldArmAlpha
        opacity.arm_r_forearm = glassOldArmAlpha
        opacity.arm_r_hand = glassOldArmAlpha
      }
      // The host already fades the entire portrait during the last two cycles.
      const thinning = light.soft * (vitals.cycle >= 8 ? .55 : vitals.cycle === 7 ? .75 : 1)
      if (thinning >= .004) {
        opacity.bell_rim = opacity.bell_ribs = 1 - .12 * thinning
      }
      const clipPolygons = []
      const eye = face.eye
      const eyeId = 'expr_eyes_' + eye
      const winkClose = eye === 'live' ? smoothstep(face.wink) : 0
      const smile = eye === 'live' && face.smile > .001 ? face.smile : 0
      const hearts = eye === 'live' && face.heart > .002
      bones.expr_brow_ctrl = browShift
      // The aperture, painted pairs and closed seam share one eye line in head-rig.
      // Move only the pupil inside it, including during a change of expression.
      bones.expr_sparkle_iris_ctrl = canvasDeltaToParentLocal(
        eyeLookX * 7.6 - headLookX * 1.0,
        eyeLookY * 4 + eyeJelly * 18 - headLookY * 1.2,
        headWorldRest,
      )

      if (eye === 'live' && Math.abs(eyeJelly) > .0025) {
        // Each iris is about 65 × 70 px. Its centre follows the release while the rim yields slightly.
        const irisLiquid = (u, v) => {
          const x = u - .5, y = v - .5
          const bulge = (1 - x * x - y * y) * eyeJelly
          return [-x * 46 * bulge, y * 56 * bulge + (1 - 4 * x * x) * eyeJelly * 16]
        }
        deform.iris_r = deform.iris_l = { grid: [4, 4], field: irisLiquid }
      }
      if (paintedPupils && !still) {
        const open = (1 - smoothstep(blink / .55)) * (PAINTED_TRACK[eye] ?? 1)
        // The cut to the small painted pupils keeps the incoming gaze on each side.
        const lookR = eye === 'shock' ? .82 * irisDxR : eyeLookX * 2.8
        const lookL = eye === 'shock' ? .82 * irisDxL : eyeLookX * 2.8
        const lookY = eye === 'shock' ? .82 * irisDy : eyeLookY * 1.7
        const dxR = (lookR + hiJellyX * .85) * open
        const dxL = (lookL + hiJellyX * .85) * open
        const dy = (lookY + hiJellyY * .45 + eyeJelly * 38) * open
        const lift = UPPER_LASH[eye] && eye !== 'sleepy_slit' ? blink : 0
        if (lift || Math.max(Math.abs(dxR), Math.abs(dxL)) + Math.abs(dy) > .04) {
          deform[eyeId] = { grid: EYE_DETAIL_GRID, field: (_u, _v, x, y) => {
            const i = x < 844 ? 0 : 2
            const rx = x - paintedPupils[i], ry = y - paintedPupils[i + 1]
            // Carry the whole dark shock pupil, including its surrounding mesh cell.
            // The falloff belongs in the pale iris, clear of both the pupil and lid.
            const w = eye === 'shock'
              ? (1 - smoothstep((Math.abs(rx) - 24) / 12)) * (1 - smoothstep((Math.abs(ry) - 21) / 8))
              : 1 - smoothstep((rx / 29) ** 2 + (ry / 25) ** 2)
            const rim = lift * smoothstep((y - 608) / 48) * (lidAt(x, 2) - 660)
            return [(i === 0 ? dxR : dxL) * w, dy * w + rim]
          } }
        }
      }

      // The spiral turns inside the drawn iris. The lash, white and outline stay registered.
      if (eye === 'dizzy' && face.phase === 'idle' && !still && face.age > .55) {
        const angle = .135 * Math.sin((face.age - .55) * 1.85) * smoothstep((face.age - .55) / .5)
        deform[eyeId] = { grid: EYE_DETAIL_GRID, field: (_u, _v, x, y) => {
          const rx = x - (x < 844 ? 768 : 925), ry = y - 635
          const twist = angle * (1 - smoothstep((rx / 26) ** 2 + (ry / 24) ** 2))
          return [-ry * twist, rx * twist]
        } }
      }

      if (CLOSED.has(eye)) {
        const bounce = Math.exp(-face.age * 7) * Math.sin(face.age * 24)
        deform[eyeId] = { grid: [10, 4], field: u => [0, Math.sin(u * 2 * Math.PI) ** 2 * (1.4 * pBellApex + 2 * bounce)] }
        if (eye === 'comic_circle') {
          deform[eyeId] = { grid: [16, 4], field: (_u, _v, x, y) =>
            [-.18 * (x - (x < 844 ? 764 : 927)), -.19 * (y - 625)] }
          opacity[eyeId] = .86
        }
        if (face.close > 0) {
          slots.eye_closure = 'on'
          opacity.expr_blink_lashes = face.close
          opacity[eyeId] = (opacity[eyeId] ?? 1) * (1 - face.close)
        }
        if (face.closedFrom) {
          const f = smoothstep(face.closedU)
          slotMix ??= {}
          slotMix.eye_expr = { [face.closedFrom]: 1 - f, [eye]: f }
          opacity['expr_eyes_' + face.closedFrom] = 1 - face.close
        }
      } else if (eye === 'live' || blink > 0) {
        // A little lead at the centre of each lid; both sides still land on the painted seam.
        const stagger = face.phase !== 'idle' ? blink * (1 - blink) : 0
        const lidAtX = x => {
          const left = x < 844
          const corner = Math.min(1, Math.abs(x - (left ? 750 : 932)) / 64)
          const close = blink + stagger * ((left ? .065 : -.035) - .07 * corner)
          return left ? close : Math.max(close, winkClose)
        }
        const active = eye === 'live' ? LIVE_EYE_LAYERS : eye === 'sparkle' ? STARS : [eyeId]
        const hidden = blink >= .985
        if (hidden) {
          for (const id of active) opacity[id] = 0
        } else {
          // The moving aperture hides the artwork and the gaze continues under the lid.
          if (eye === 'sparkle') {
            // This sclera already supplies the shared alpha mask for the star and glint.
            deform.expr_sparkle_white = { grid: [16, 2], field: (_u, _v, x, y) =>
              [0, (lidAt(x, 2) - y) * lidAtX(x)] }
            // The two ink strokes share a cutout. Keep the upper stroke's thickness
            // and carry the lower one with the sclera so it never floats below it.
            deform.expr_sparkle_lash = { grid: EYE_DETAIL_GRID, field: (_u, _v, x, y) => {
              const ink = .62 * clamp(y - lidOpening(eye, x), -8, 4)
              return [0, (lidAt(x, 2) + ink - y) * lidAtX(x)]
            } }
          } else if (eye === 'live') {
            // Lift the upper ink and its mask together, tapering to zero at both corners.
            const upperLift = x => tapSurprise * .095 * Math.max(0, lidAt(x, 2) - lidAt(x, 1)) * (1 - lidAtX(x))
            // A polygon would replace the soft alpha mask on the first blink
            // frame. Fold the mask itself with the ink, including during a wink.
            const aperture = (_u, v, x, y) => {
              const close = Math.min(lidAtX(x), .90)
              const bottom = smoothstep(v)
              const lift = lowerLift(x, smile) * bottom * (1 - close) + upperLift(x) * (1 - bottom)
              return [0, (lidAt(x, 2) - y) * close - lift]
            }
            deform.eye_white_r = deform.eye_white_l = { grid: [12, 4], field: aperture }
            const fold = (_u, _v, x, y) => {
              const open = lidAt(x, 1)
              return [0, lidAtX(x) * (lidAt(x, 2) - open - .38 * (y - open)) - upperLift(x)]
            }
            for (const id of ['lash_up_r', 'lash_up_l']) deform[id] = { grid: [16, 3], field: fold }
            for (const id of LIVE_LOWER_LID) deform[id] = { grid: [10, 2], field: (_u, _v, x, y) => {
              const close = Math.min(lidAtX(x), .98)
              return [0, (lidAt(x, 2) - y) * close - lowerLift(x, smile) * (1 - close)]
            } }
          } else {
            clipPolygons.push({ anchor: 'expr_blink_lashes', followMorph: true,
              points: paintedAperture(eye, lidAtX), layers: [eyeId] })
          }
          if (eye === 'live') {
            // The iris and glint inherit this fade through the mask. Fading
            // them twice would leave a bright sliver under the closed lash.
            const apertureAlpha = 1 - smoothstep((blink - .74) / .13)
            opacity.eye_white_r = opacity.eye_white_l = apertureAlpha
            if (apertureAlpha < 1) for (const id of LIVE_LOWER_LID) opacity[id] = apertureAlpha
          } else {
            const fade = smoothstep((blink - .87) / (.985 - .87))
            if (fade > 0) for (const id of active) opacity[id] = 1 - fade
          }
        }
        // The hand-drawn upper ink leads the stencil. Only hand over to the
        // closed lash near the seam, after the iris is covered.
        const painted = canBlink(eye) ? smoothstep((blink - .74) / .23) : smoothstep(blink / .22)
        if (UPPER_LASH[eye]) {
          const lash = 'expr_lash_' + eye
          opacity[lash] = 1 - painted
          opacity[eyeId] = 1 - painted
          if (painted < 1) {
            deform[lash] = { grid: [16, 2], field: (_u, _v, x, y) => {
              const open = lidOpening(eye, x)
              return [0, lidAtX(x) * (lidAt(x, 2) - open - .43 * (y - open))]
            } }
          }
        }
        if (painted > 0) {
          slots.eye_closure = 'on'
          opacity.expr_blink_lashes = painted
          if (eye === 'live') {
            opacity.lash_up_r = 1 - painted
            opacity.lash_up_l = 1 - painted
          } else if (eye === 'sparkle') opacity.expr_sparkle_lash = 1 - painted
          if (blink < 1) {
            deform.expr_blink_lashes = { grid: [16, 2], field: (_u, _v, x) =>
              [0, (1 - lidAtX(x)) * (lidOpening(eye, x) - lidAt(x, 2))] }
          }
        }
        // Reveal only the character's left smile arc. The other eye keeps its live gaze.
        const arc = smoothstep((winkClose - .62) / .35) * (1 - painted)
        if (arc > 0) {
          for (const id of LIVE_EYE_LAYERS) {
            if (id.endsWith('_l')) opacity[id] = (opacity[id] ?? 1) * (1 - arc)
          }
          slotMix ??= {}
          slotMix.eye_expr = { live: 1, happy: arc }
          clipPolygons.push({ anchor: 'expr_eyes_happy', followMorph: true, layers: ['expr_eyes_happy'],
            points: [[844, 540], [1050, 540], [1050, 690], [844, 690]] })
        }
      }
      if (hearts) {
        slots.fx_eye_heart = 'on'
        for (const id of HEARTS) {
          const iris = 'iris_' + id.at(-1)
          opacity[id] = face.heart * (opacity[iris] ?? 1)
          if (deform[iris]) deform[id] = deform[iris]
        }
      }
      if (eye === 'sparkle' && !still) {
        opacity.expr_sparkle_hi = (opacity.expr_sparkle_hi ?? 1) * (.96 + .04 * Math.cos(t * 5.2))
      }
      poseMouth(mood.mouth, dt, slots, opacity, deform)
      face.first = false
      if (contact.cheek > .001 || face.puff > .001) {
        const touchSide = contact.x < 844 ? 1 : -1
        const pressure = contact.cheek
        const puff = face.puff
        // Keep the eye sockets, mouth and chin anchored. Round the two lower
        // contours together with their colour, with less travel on the far side.
        deform.face = { grid: [16, 16], field: (_u, _v, x, y) => {
          const pull = pressure * Math.exp(-(((x - (844 - touchSide * 103)) / 74) ** 2 + ((y - 665) / 54) ** 2))
          const side = Math.sign(x - 846)
          const radius = ((Math.abs(x - 846) - 111) / 48) ** 2 + ((y - 715) / 41) ** 2
          const bulge = puff * Math.exp(-radius) * smoothstep((y - 647) / 36) * (1 - .18 * side * headYaw)
          return [4.8 * touchSide * pull + side * 9.5 * bulge, -1.4 * pull + 7.5 * bulge]
        } }
      }
      opacity.face_cheek_default = face.warmth
      // The original lower-lid fills carry the same yellow as the old cheeks.
      // Fade just the fills, leaving the separate lower lash ink in place.
      const lidWarmth = smoothstep((face.warmth - .25) / .75) * (1 - smoothstep(face.blush / .30))
      for (const id of ['lid_low_r', 'lid_low_l']) opacity[id] = (opacity[id] ?? 1) * lidWarmth
      if (deform.face) deform.face_cheek_default = deform.face
      for (const [kind, amount] of [
        ['blush', face.blush * (1 - face.hatch) * (.86 + .05 * pBellApex)],
        ['puff', face.puff],
        ['blush_hatch', face.blush * face.hatch],
        ['strain', face.strain - .40 * Math.max(0, face.strain - .40)],
      ]) {
        if (amount <= .002) continue
        slots['face_' + kind] = 'on'
        const id = 'expr_fx_' + kind
        opacity[id] = clamp(amount, 0, 1)
        if (deform.face) deform[id] = deform.face
      }
      // Skip the full-canvas mask passes while their expression layers are hidden.
      const clipTo = {}
      // Keep even a strong sideways glance inside the painted sclera.
      if (eye === 'live') {
        clipTo.iris_r = clipTo.highlight_r = 'eye_white_r'
        clipTo.iris_l = clipTo.highlight_l = 'eye_white_l'
      }
      if (face.eye !== 'sparkle') {
        clipTo.expr_sparkle_iris = null
        clipTo.expr_sparkle_hi = null
      }
      if (!slots.face_blush) clipTo.expr_fx_blush = null
      if (!slots.face_puff) clipTo.expr_fx_puff = null
      if (!slots.face_blush_hatch) clipTo.expr_fx_blush_hatch = null
      if (!hearts) for (const id of HEARTS) clipTo[id] = null
      if (!slots.face_strain) clipTo.expr_fx_strain = null

      // Crisp 2.5D anime cel cast shadows with live headYaw/headPitch air-gap parallax (blur: 0, tight AABB)
      const shadows = [
        {
          casters: ['face'],
          receivers: ['torso'],
          offset: [headYaw * 5.5, 11.0 + headPitch * 4.0],
          color: 0x8bb8c2,
          opacity: 0.30,
          blur: 0,
          blendMode: 'multiply',
        },
        {
          casters: ['sidelock_l', 'sidelock_r'],
          receivers: ['face'],
          offset: [1.5 + headYaw * 6.0, 6.0 + headPitch * 2.8],
          color: 0xa1cbd0,
          opacity: 0.36,
          blur: 0,
          blendMode: 'multiply',
        },
        {
          casters: ['bang_l', 'bang_c', 'bang_r'],
          receivers: ['face'],
          offset: [2.0 + headYaw * 8.5, 10.0 + headPitch * 4.8],
          color: 0x9cc8cc,
          opacity: 0.45,
          blur: 0,
          blendMode: 'multiply',
        },
        {
          casters: ['bang_l', 'bang_c', 'bang_r'],
          receivers: UPPER_LASH[eye] ? [eyeId] : ['eye_white_r', 'eye_white_l', 'iris_r', 'iris_l', 'expr_sparkle_white', 'expr_sparkle_iris'],
          offset: [2.0 + headYaw * 9.5, 11.0 + headPitch * 5.2],
          color: 0x93bdc6,
          opacity: 0.24,
          blur: 0,
          blendMode: 'multiply',
        },
        {
          casters: BROW_CASTERS,
          receivers: ['face'],
          offset: [headYaw * 2.5, 4.5 + Math.max(0, headPitch) * 2.5],
          color: 0x98bec6,
          opacity: 0.24,
          blur: 0,
          blendMode: 'multiply',
        },
      ]
      if ((face.eye === 'live' || face.eye === 'sparkle') && blink < 0.85) {
        const shadowDepth = face.eye === 'live' ? .6 : 1
        const lidShadowAlpha = (.46 * shadowDepth + face.squint * .16) * (1 - smoothstep(Math.max(face.close, natural) / .85))
        if (lidShadowAlpha > 0.01) {
          shadows.push({
            casters: face.eye === 'sparkle' ? ['expr_sparkle_lash'] : ['lash_up_r', 'lash_up_l'],
            receivers: face.eye === 'sparkle'
              ? ['expr_sparkle_white', 'expr_sparkle_iris']
              : ['eye_white_r', 'eye_white_l'],
            offset: [headYaw * 3.0, (7 + Math.max(0, headPitch) * 4 + face.squint * 3) * shadowDepth],
            color: 0x86b1bf,
            opacity: lidShadowAlpha,
            blur: 0,
            blendMode: 'multiply',
          })
        }
      }

      if (glassArmAlpha > 0.02) {
        const zDepth = 1 - glassApproach
        shadows.push({
          casters: ['arm_r_glass_forearm', 'arm_r_glass_hand'],
          receivers: ['torso', 'skirt'],
          offset: [12.0 + 15.0 * zDepth + headYaw * 6.0, 7.0 + 10.0 * zDepth + headPitch * 4.0],
          color: 0x6ea0b0,
          opacity: (0.20 + 0.12 * zDepth) * glassArmAlpha,
          blur: 0,
          blendMode: 'multiply',
        })
      }

      const emission = gelLight(pBellApex)
      const pose = puppet.setPose({ timeMs, parameters: { headYaw, headPitch }, bones, deform, slots, slotMix, opacity, shading: emission?.shading, clipTo, clipPolygons, shadows })
      fadeBody(thinning)

      // 9. Underwater bioluminescence, buoyant gel pearls & glass acoustic ripples
      const boneMap = new Map((pose.bones ?? []).map((b) => [b.boneId, b]))
      const dripBoneR = boneMap.get('bell_drip_r')
      const dripBoneL = boneMap.get('bell_drip_l')
      if (dripBoneR) lastDripTipR = [dripBoneR.end[0], dripBoneR.end[1]]
      if (dripBoneL) lastDripTipL = [dripBoneL.end[0], dripBoneL.end[1]]
      const bellBone = boneMap.get('bell')
      const bellCx = bellBone ? (bellBone.start[0] + bellBone.end[0]) * 0.5 : 844
      const bellCy = bellBone ? bellBone.start[1] * 0.65 + bellBone.end[1] * 0.35 : 360
      const canopyLight = face.light * (1 - .45 * light.soft - .42 * light.shimmer)
      const glowPulse = clamp(
        (blend.glowBase + Math.max(0, pBellApex) * blend.glowPulse + tapGlow * 0.36) * canopyLight,
        0.08,
        0.82,
      )

      if (fxAmbient) {
        for (const m of motes) {
          m.y -= m.vy * dt
          if (m.y < -20) {
            m.y = size.height + 20
            m.x = 140 + rand() * (size.width - 280)
          }
        }
      }

      dropletCooldown -= dt * blend.dropletRate
      if (dropletCooldown <= 0 && pBellRim > 0.45) {
        const pickRight = rand() < 0.5
        const dripBone = boneMap.get(pickRight ? 'bell_drip_r' : 'bell_drip_l')
        if (dripBone) spawnDroplet(dripBone.end[0], dripBone.end[1])
        dropletCooldown = 1.7 + rand() * 2.1
      }

      // Buoyant bioluminescent gel pearls: gentle 18..28 px/s underwater sink + soft lateral current drift
      for (let i = droplets.length - 1; i >= 0; i--) {
        const d = droplets[i]
        d.age += dt
        if (d.age >= d.life) {
          droplets.splice(i, 1)
          continue
        }
        d.vy += (d.targetVy - d.vy) * Math.min(1, dt * 1.9)
        const currentDriftX = tide * 11 + Math.sin(d.age * 1.8 + d.driftPhase) * 9.5
        d.x += (d.vx * 0.4 + currentDriftX) * dt
        d.y += d.vy * dt
      }

      if (fxAmbient) {
        bubbleCooldown -= dt * blend.bubbleRate
        if (bubbleCooldown <= 0) {
          const sk = boneMap.get('skirt')
          spawnBubble(sk ? sk.end[0] : 844, sk ? sk.end[1] : 1650)
          bubbleCooldown = 0.6 + rand() * 0.95
        }

        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i]
          b.age += dt
          if (b.age >= b.life || b.y < -30) {
            bubbles.splice(i, 1)
            continue
          }
          b.y -= b.vy * dt
        }
      }

      if (back?.ctx2d) {
        const g = back.ctx2d
        g.clearRect(0, 0, size.width, size.height)
        g.save()

        if (fxAmbient) {
          const haloR = 540 + pBellApex * 44 + tapGlow * 65
          const grad = g.createRadialGradient(bellCx, bellCy, 40, bellCx, bellCy, haloR)
          grad.addColorStop(0, `rgba(${Math.round(155 + 91 * face.blush)}, ${Math.round(255 - 24 * face.blush)}, 242, ${glowPulse.toFixed(3)})`)
          grad.addColorStop(0.45, `rgba(74, 215, 224, ${(glowPulse * 0.48).toFixed(3)})`)
          grad.addColorStop(1, 'rgba(30, 140, 175, 0)')
          g.fillStyle = grad
          g.beginPath()
          g.arc(bellCx, bellCy, haloR, 0, Math.PI * 2)
          g.fill()

          const sk = boneMap.get('skirt')
          const skX = sk ? (sk.start[0] + sk.end[0]) * 0.5 : 844
          const skY = sk ? sk.start[1] * 0.35 + sk.end[1] * 0.65 : 1420
          const skGlow = clamp(blend.glowBase * 0.5 + Math.max(0, pSkirtTop) * blend.glowPulse * 0.55, 0.05, 0.42)
          const skGrad = g.createRadialGradient(skX, skY, 20, skX, skY, 410)
          skGrad.addColorStop(0, `rgba(130, 250, 230, ${skGlow.toFixed(3)})`)
          skGrad.addColorStop(0.55, `rgba(60, 195, 210, ${(skGlow * 0.35).toFixed(3)})`)
          skGrad.addColorStop(1, 'rgba(30, 120, 155, 0)')
          g.fillStyle = skGrad
          g.beginPath()
          g.arc(skX, skY, 410, 0, Math.PI * 2)
          g.fill()

          for (const m of motes) {
            const mx = m.x + Math.sin(t * 0.8 + m.phase) * m.amp
            const pulseA = m.alpha * (0.65 + 0.35 * Math.sin(t * 1.5 + m.phase))
            g.fillStyle = `rgba(175, 250, 245, ${pulseA.toFixed(3)})`
            g.beginPath()
            g.arc(mx, m.y, m.r, 0, Math.PI * 2)
            g.fill()
          }
        } else {
          // Embedded mode: keep ONLY tight, clip-free close-body canopy pulse (scene owns ambient aura/motes)
          const tightPulse = clamp(
            (Math.max(0, pBellApex) * blend.glowPulse * .62 + tapGlow * .38) * canopyLight,
            0,
            0.44,
          )
          if (tightPulse > 0.01) {
            const tightR = 300 + pBellApex * 20 + tapGlow * 28
            const tightCy = Math.max(bellCy, tightR + 12)
            const grad = g.createRadialGradient(bellCx, tightCy, 24, bellCx, tightCy, tightR)
            grad.addColorStop(0, `rgba(175, 255, 245, ${tightPulse.toFixed(3)})`)
            grad.addColorStop(0.52, `rgba(92, 230, 232, ${(tightPulse * 0.42).toFixed(3)})`)
            grad.addColorStop(1, 'rgba(40, 165, 190, 0)')
            g.fillStyle = grad
            g.beginPath()
            g.arc(bellCx, tightCy, tightR, 0, Math.PI * 2)
            g.fill()
          }
        }
        g.restore()
      }

      if (front?.ctx2d) {
        const g = front.ctx2d
        g.clearRect(0, 0, size.width, size.height)
        g.save()

        drawInnerLight(g, glassArmAlpha, emission)

        // 9a. Buoyant bioluminescent gel pearls (plump slightly flattened orbs with soft cyan glow)
        for (const d of droplets) {
          const u = clamp(d.age / d.life, 0, 1)
          const fade = Math.min(1, u * 4.5) * Math.min(1, (1 - u) * 2.2)
          const alpha = 0.68 * fade
          const rx = d.r * (1.12 + 0.07 * Math.sin(d.age * 3.4 + d.wobble))
          const ry = d.r * (0.88 - 0.05 * Math.sin(d.age * 3.4 + d.wobble))
          g.save()
          g.translate(d.x, d.y)
          // Soft outer bioluminescent aura
          const pGlow = g.createRadialGradient(0, 0, 0, 0, 0, rx * 2.8)
          pGlow.addColorStop(0, `rgba(155, 255, 244, ${(alpha * 0.55).toFixed(3)})`)
          pGlow.addColorStop(1, 'rgba(110, 235, 235, 0)')
          g.fillStyle = pGlow
          g.beginPath()
          g.arc(0, 0, rx * 2.8, 0, Math.PI * 2)
          g.fill()
          // Translucent plump gel body
          g.fillStyle = `rgba(188, 252, 246, ${alpha.toFixed(3)})`
          g.strokeStyle = `rgba(240, 255, 255, ${(alpha * 0.85).toFixed(3)})`
          g.lineWidth = 1.05
          g.beginPath()
          g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
          g.fill()
          g.stroke()
          // Tiny bright highlight glint
          g.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.98).toFixed(3)})`
          g.beginPath()
          g.arc(-rx * 0.3, -ry * 0.28, d.r * 0.28, 0, Math.PI * 2)
          g.fill()
          g.restore()
        }

        // 9b. Sparse rising glassy micro-bubbles (standalone Koma Live ambient only)
        if (fxAmbient) {
          for (const b of bubbles) {
            const u = clamp(b.age / b.life, 0, 1)
            const fade = Math.min(1, u * 5) * Math.min(1, (1 - u) * 3)
            const bx = b.x + Math.sin(b.age * 2.0 + b.wobble) * b.wobbleAmp
            const alpha = 0.44 * fade
            g.strokeStyle = `rgba(210, 255, 252, ${alpha.toFixed(3)})`
            g.fillStyle = `rgba(170, 248, 245, ${(alpha * 0.22).toFixed(3)})`
            g.lineWidth = 1.15
            g.beginPath()
            g.arc(bx, b.y, b.r, 0, Math.PI * 2)
            g.fill()
            g.stroke()
            g.fillStyle = `rgba(255, 255, 255, ${(alpha * 1.2).toFixed(3)})`
            g.beginPath()
            g.arc(bx - b.r * 0.32, b.y - b.r * 0.32, Math.max(0.8, b.r * 0.26), 0, Math.PI * 2)
            g.fill()
          }
        }

        drawEmotion(g, mood, dt)

        // 9b-2. Optical pressed-glass clear aqua contact imprints (soft translucent sea-glass darkening + delicate meniscus + condensation trace)
        if (typeof puppet.projectRestPoint === 'function') {
          const drawPressedPad = (cx, cy, rx, ry, angle, amount, isPalm) => {
            if (amount <= 0.008) return
            g.save()
            g.translate(cx, cy)
            g.rotate(angle)
            // Layer 1: Soft translucent sea-aqua contact darken (clear displaced-water jelly tone, never dark/black)
            const aCore = clamp(amount * (isPalm ? 0.17 : 0.23), 0, 0.28)
            const aEdge = clamp(amount * (isPalm ? 0.22 : 0.29), 0, 0.35)
            g.save()
            g.scale(rx, ry)
            const fillGrad = g.createRadialGradient(0, 0, 0.05, 0, 0, 1.0)
            fillGrad.addColorStop(0.00, `rgba(30, 126, 142, ${(aCore * 0.85).toFixed(3)})`)
            fillGrad.addColorStop(0.62, `rgba(22, 112, 130, ${aCore.toFixed(3)})`)
            fillGrad.addColorStop(0.80, `rgba(16, 94, 114, ${aEdge.toFixed(3)})`)
            fillGrad.addColorStop(1.00, 'rgba(16, 94, 114, 0)')
            g.fillStyle = fillGrad
            g.beginPath()
            g.arc(0, 0, 1.0, 0, Math.PI * 2)
            g.fill()
            g.restore()
            // Layer 2: Delicate whisper-thin capillary meniscus rim right at the flattened boundary
            g.strokeStyle = `rgba(14, 86, 108, ${clamp(amount * (isPalm ? 0.15 : 0.21), 0, 0.26).toFixed(3)})`
            g.lineWidth = isPalm ? 1.15 : 1.05
            g.beginPath()
            g.ellipse(0, 0, rx * 0.90, ry * 0.90, 0, 0, Math.PI * 2)
            g.stroke()
            // Layer 3: Subtle watery refractive glint inside upper-left meniscus so each pad stays glossy & glassy
            g.strokeStyle = `rgba(232, 255, 252, ${clamp(amount * 0.24, 0, 0.30).toFixed(3)})`
            g.lineWidth = 1.05
            g.beginPath()
            g.ellipse(0, 0, rx * 0.76, ry * 0.76, 0, Math.PI * 1.05, Math.PI * 1.65)
            g.stroke()
            g.restore()
          }

          if (glassArmAlpha > 0.02 && (glassTipContact > 0.005 || glassPalmContact > 0.005)) {
            const [palmX, palmY] = puppet.projectRestPoint('arm_r_glass_hand', GLASS_ARM.palmRest)
            const [axisX, axisY] = puppet.projectRestPoint('arm_r_glass_hand', GLASS_ARM.axisTip)
            const liveHandRot = Math.atan2(axisY - palmY, axisX - palmX) - GLASS_ARM.restAxisAngle
            const liveScale = Math.hypot(axisX - palmX, axisY - palmY) /
              Math.hypot(GLASS_ARM.axisTip[0] - GLASS_ARM.palmRest[0], GLASS_ARM.axisTip[1] - GLASS_ARM.palmRest[1])
            const pressBoost = 0.80 + 0.24 * glassPressAmt
            const spreadScale = liveScale * (0.88 + 0.14 * glassPressAmt)
            const snapPads = []

            g.save()
            g.globalCompositeOperation = 'source-over'

            // Soft palm-center unity cushion + faint cool condensation halo framing the pressed hand
            if (glassPalmContact > 0.01) {
              const bridgeR = 46 * liveScale * (0.92 + 0.10 * glassPressAmt)
              const bridgeA = clamp(glassArmAlpha * glassPalmContact * 0.08 * pressBoost, 0, 0.12)
              const bridgeGrad = g.createRadialGradient(palmX - 2, palmY + 6, 0, palmX - 2, palmY + 6, bridgeR)
              bridgeGrad.addColorStop(0.0, `rgba(24, 114, 132, ${bridgeA.toFixed(3)})`)
              bridgeGrad.addColorStop(1.0, 'rgba(24, 114, 132, 0)')
              g.fillStyle = bridgeGrad
              g.beginPath()
              g.arc(palmX - 2, palmY + 6, bridgeR, 0, Math.PI * 2)
              g.fill()

              const haloR = 108 * liveScale * (0.94 + 0.10 * glassPressAmt)
              const haloA = clamp(glassArmAlpha * glassPalmContact * 0.09 * pressBoost, 0, 0.14)
              const haloGrad = g.createRadialGradient(palmX, palmY - 6, haloR * 0.30, palmX, palmY - 6, haloR)
              haloGrad.addColorStop(0.0, `rgba(26, 118, 136, ${(haloA * 0.45).toFixed(3)})`)
              haloGrad.addColorStop(0.72, `rgba(182, 244, 242, ${(haloA * 0.38).toFixed(3)})`)
              haloGrad.addColorStop(1.0, 'rgba(182, 244, 242, 0)')
              g.fillStyle = haloGrad
              g.beginPath()
              g.arc(palmX, palmY - 6, haloR, 0, Math.PI * 2)
              g.fill()
            }

            // Stage A: 5 flattened fingertips press into the glass first
            for (let i = 0; i < GLASS_ARM.tipPads.length; i++) {
              const pad = GLASS_ARM.tipPads[i]
              const localW = smootherstep((glassTipContact - pad.delay) / Math.max(0.1, 1 - pad.delay))
              if (localW <= 0.005) continue
              const [fx, fy] = puppet.projectRestPoint('arm_r_glass_hand', pad.pt)
              const rx = pad.rx * spreadScale * (0.72 + 0.30 * localW)
              const ry = pad.ry * spreadScale * (0.76 + 0.26 * localW)
              const ang = pad.rot + liveHandRot
              const amt = glassArmAlpha * localW * pad.w * pressBoost
              drawPressedPad(fx, fy, rx, ry, ang, amt, false)
              snapPads.push([fx, fy, rx, ry, ang, pad.w])
            }

            // Stage B: 3 palm cushions (upper metacarpal + thenar + hypothenar) spread right after fingertips
            for (let i = 0; i < GLASS_ARM.palmPads.length; i++) {
              const pad = GLASS_ARM.palmPads[i]
              const localW = smootherstep((glassPalmContact - pad.delay) / Math.max(0.1, 1 - pad.delay))
              if (localW <= 0.005) continue
              const [fx, fy] = puppet.projectRestPoint('arm_r_glass_hand', pad.pt)
              const rx = pad.rx * spreadScale * (0.68 + 0.34 * localW)
              const ry = pad.ry * spreadScale * (0.70 + 0.32 * localW)
              const ang = pad.rot + liveHandRot
              const amt = glassArmAlpha * localW * pad.w * pressBoost
              drawPressedPad(fx, fy, rx, ry, ang, amt, true)
              snapPads.push([fx, fy, rx, ry, ang, pad.w])
            }

            if (snapPads.length > 0 && glassTouch.progress >= 0.56) {
              glassTouch.vaporSnap = snapPads
            }

            // Delicate glass-kiss contact ripple (thin watery refraction ring, no blown-out glow)
            if (glassTouch.kissAge >= 0 && glassTouch.kissAge < 1.25) {
              const u = glassTouch.kissAge / 1.25
              const easeOut = 1 - Math.pow(1 - u, 2.5)
              const ringR = 38 + 128 * easeOut
              const ringA = 0.36 * face.light * Math.pow(1 - u, 1.6) * Math.min(1, u * 8) * glassArmAlpha
              if (ringA > 0.004) {
                g.strokeStyle = `rgba(185, 248, 244, ${ringA.toFixed(3)})`
                g.lineWidth = 1.4 * (1 - u * 0.4)
                g.beginPath()
                g.arc(palmX, palmY - 10, ringR, 0, Math.PI * 2)
                g.stroke()
              }
            }
            g.restore()
          }

          // Lingering cold-glass moisture ghost print for ~0.55 s after hand lifts away
          if (!glassTouch.active && glassTouch.vaporAge < 0.58 && glassTouch.vaporSnap) {
            const fade = Math.pow(1 - glassTouch.vaporAge / 0.58, 1.5)
            g.save()
            g.globalCompositeOperation = 'source-over'
            for (const [fx, fy, rx, ry, ang, w] of glassTouch.vaporSnap) {
              g.save()
              g.translate(fx, fy)
              g.rotate(ang)
              g.scale(rx * 1.04, ry * 1.04)
              const a = clamp(fade * w * 0.16, 0, 0.22)
              const vg = g.createRadialGradient(0, 0, 0.1, 0, 0, 1.0)
              vg.addColorStop(0, `rgba(185, 244, 242, ${a.toFixed(3)})`)
              vg.addColorStop(0.75, `rgba(38, 122, 138, ${(a * 0.55).toFixed(3)})`)
              vg.addColorStop(1, 'rgba(38, 122, 138, 0)')
              g.fillStyle = vg
              g.beginPath()
              g.arc(0, 0, 1.0, 0, Math.PI * 2)
              g.fill()
              g.restore()
            }
            g.restore()
          }
        }

        // 9c. Observation-glass knock acoustic ripple rings (skipped when host draws native glass ripples)
        for (const ev of tapEvents) {
          // Subtle glass contact flash right at impact
          if (ev.age < 0.24) {
            const flash = Math.sin((ev.age / 0.24) * Math.PI) * 0.55
            const fg = g.createRadialGradient(ev.x, ev.y, 0, ev.x, ev.y, 26)
            fg.addColorStop(0, `rgba(235, 255, 255, ${flash.toFixed(3)})`)
            fg.addColorStop(1, 'rgba(180, 252, 248, 0)')
            g.fillStyle = fg
            g.beginPath()
            g.arc(ev.x, ev.y, 26, 0, Math.PI * 2)
            g.fill()
          }
          // Twin fine expanding rings (ring 1 immediate, ring 2 delayed 180 ms)
          const rings = [
            { delay: 0.0, life: 1.45, r0: 10, r1: 205, width: 1.4, peak: 0.68 },
            { delay: 0.18, life: 1.52, r0: 8, r1: 168, width: 0.95, peak: 0.48 },
          ]
          for (const ring of rings) {
            const localAge = ev.age - ring.delay
            if (localAge <= 0 || localAge >= ring.life) continue
            const u = localAge / ring.life
            const easeOut = 1 - Math.pow(1 - u, 2.6)
            const radius = ring.r0 + (ring.r1 - ring.r0) * easeOut
            const alpha = ring.peak * Math.pow(1 - u, 1.55) * Math.min(1, u * 10)
            g.strokeStyle = `rgba(218, 255, 252, ${alpha.toFixed(3)})`
            g.lineWidth = ring.width * (1 - u * 0.35)
            g.beginPath()
            g.arc(ev.x, ev.y, radius, 0, Math.PI * 2)
            g.stroke()
          }
        }
        g.restore()
      }
    },
    destroy() {
      clear2D()
    },
  }
}
