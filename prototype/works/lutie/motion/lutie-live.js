// Single-file self-contained ES Module (no external imports)
export const meta = {
  format: 'koma-rig.performance.v1',
  title: 'Lutie · 水母浮游活立绘',
  states: ['drift', 'bloom', 'deep'],
  triggers: ['pulse', 'blink', 'tap'],
  layers: { back: '2d', front: '2d' },
}

const DEG = Math.PI / 180
// Keep 4.5% internal headroom inside the 1696x2528 RenderTexture so bell apex (y=0)
// and toes (y=2525) never clip even under peak bloom + pulse + tap upward float.
const ROOT_SAFE_SCALE = 0.955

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
    amp: 1.0,
    floatPx: 12.5,
    glowBase: 0.24,
    glowPulse: 0.24,
    dropletRate: 0.38,
    bubbleRate: 0.9,
  },
  bloom: {
    pulseFreq: 1 / 2.9,
    amp: 1.32,
    floatPx: 16.5,
    glowBase: 0.32,
    glowPulse: 0.36,
    dropletRate: 0.8,
    bubbleRate: 1.85,
  },
  deep: {
    pulseFreq: 1 / 5.2,
    amp: 0.68,
    floatPx: 8.5,
    glowBase: 0.28,
    glowPulse: 0.16,
    dropletRate: 0.2,
    bubbleRate: 0.5,
  },
}

const DRIP_ANCHORS = {
  inner: [448, 322],
  right: [396, 796],
  bead: [382, 862],
  left: [1345, 766],
}

export default function createPerformance(ctx) {
  const { puppet, size, back, front } = ctx
  const kin = buildRigKinematics(puppet.spec.bones)

  // Underwater viscous damping (zeta ~ 0.88..0.95 on hair chains -> silky fluid glide, zero dry-wire jitter!)
  const springs = {
    bellTilt: createSpring(18, 6.8, 4.5),

    // Back hair 3-bone chain (viscous underwater follow-through)
    hairBack2: createSpring(16, 7.2, 9),
    hairBack3: createSpring(13, 6.4, 12),

    // Long hair-wings 4-bone smooth conduction chains
    wingR2: createSpring(18, 7.6, 8),
    wingR3: createSpring(14, 6.8, 10),
    wingR4: createSpring(11, 6.0, 12),

    wingL2: createSpring(18, 7.6, 8),
    wingL3: createSpring(14, 6.8, 10),
    wingL4: createSpring(11, 6.0, 12),

    // Sidelocks + teardrop tips (viscous, unified with head & pulse)
    sideR1: createSpring(22, 8.4, 6),
    sideR2: createSpring(17, 7.4, 8.5),
    sideR3: createSpring(13, 6.5, 11),

    sideL1: createSpring(22, 8.4, 6),
    sideL2: createSpring(17, 7.4, 8.5),
    sideL3: createSpring(13, 6.5, 11),

    // Front bangs (gentle cohesive sway)
    bangC: createSpring(24, 8.8, 4.5),
    bangR: createSpring(22, 8.4, 5.5),
    bangL: createSpring(22, 8.4, 5.5),

    // Floating underwater FK arms
    upperArmR: createSpring(12.5, 5.8, 9.0),
    forearmR: createSpring(11.5, 5.4, 8.0),
    handR: createSpring(11.0, 4.8, 9.0),

    upperArmL: createSpring(12.5, 5.8, 9.0),
    forearmL: createSpring(11.5, 5.4, 8.0),
    handL: createSpring(11.0, 4.8, 9.0),

    // Floating legs pendulum
    thighR: createSpring(16, 5.8, 8),
    shinR: createSpring(14, 5.2, 11),
    footR: createSpring(13, 4.8, 13),

    thighL: createSpring(16, 5.8, 8),
    shinL: createSpring(14, 5.2, 11),
    footL: createSpring(13, 4.8, 13),

    // Hanging bell droplets (lively surface-tension elasticity)
    dripInnerRot: createSpring(24, 3.6, 16),
    dripInnerStretch: createSpring(48, 5.4, 0.18),

    dripRightRot: createSpring(20, 3.2, 19),
    dripRightStretch: createSpring(42, 4.8, 0.20),

    dripLeftRot: createSpring(16, 2.9, 18),
    dripLeftStretch: createSpring(35, 4.4, 0.20),

    dripBeadX: createSpring(14, 2.8, 16),
    dripBeadY: createSpring(18, 3.0, 20),
    dripBeadJelly: createSpring(44, 4.4, 0.14),

    // ACGN Live2D jelly-eye springs
    eyeJelly: createSpring(185, 9.4, 0.085),
    hiJellyX: createSpring(125, 7.6, 3.5),
    hiJellyY: createSpring(125, 7.6, 3.5),

    // Three-tier vestibular follow springs (eyeLook -> headLook -> bodyLook)
    headLookX: createSpring(22, 8.4, 1.2),
    headLookY: createSpring(22, 8.4, 1.2),
    bodyLookX: createSpring(7.5, 5.2, 1.2),
    bodyLookY: createSpring(7.5, 5.2, 1.2),

    // Curious observation-glass tap reaction springs
    tapTilt: createSpring(24, 6.2, 4.0),
    tapGlow: createSpring(18, 6.0, 0.6),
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
  // Heavy fluid added-mass lag for the giant water-filled jellyfish canopy
  const bellMassRot = createCascade([0.52])
  const bellMassX = createCascade([0.46])
  const bellMassY = createCascade([0.42])

  let state = 'drift'
  let blend = { ...STATE_PRESETS.drift }
  let pulsePhase = 0
  let simTimeSec = 0
  let rand = mulberry32(20261122)

  let impulses = []
  let prevRim = { inner: [0, 0], right: [0, 0], left: [0, 0] }
  let lastDripTipR = [408, 845]
  let lastDripTipL = [1326, 868]

  // Glass-tap acoustic ripples & 120ms delayed curious reactions (100% deterministic)
  let tapEvents = []
  let tapTiltTarget = 0
  let tapTiltHold = 0
  let tapLookTargetX = 0
  let tapLookTargetY = 0
  let tapLookHold = 0
  let tapSideToggle = 1
  let lastPointer = { nx: 0, ny: 0, inside: false }
  // Host-configurable presentation toggles (default true for standalone Koma Live; preserved across reset())
  let fxAmbient = true
  let fxTapRipple = true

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
    bellMassRot.reset()
    bellMassX.reset()
    bellMassY.reset()
    blend = { ...(STATE_PRESETS[state] ?? STATE_PRESETS.drift) }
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
    tapLookTargetX = 0
    tapLookTargetY = 0
    tapLookHold = 0
    tapSideToggle = 1
    lastPointer = { nx: 0, ny: 0, inside: false }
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
          nextBlinkSec = simTimeSec + 3.0 + rand() * 2.8
          if (rand() < 0.22) pendingDoubleBlink = true
        }
      }
    } else if (simTimeSec >= nextBlinkSec) {
      blinkAge = 0
      blinkDuration = 0.21 + rand() * 0.04
    }

    if (blinkAge < 0) return 0
    const u = clamp(blinkAge / blinkDuration, 0, 1)
    if (u < 0.28) return smootherstep(u / 0.28)
    if (u < 0.43) return 1.0
    return 1.0 - smootherstep((u - 0.43) / 0.57)
  }

  return {
    setState(next) {
      if (STATE_PRESETS[next]) state = next
    },
    trigger(name, payload) {
      if (name === 'fx' && payload && typeof payload === 'object') {
        if (typeof payload.ambient === 'boolean') fxAmbient = payload.ambient
        if (typeof payload.tapRipple === 'boolean') fxTapRipple = payload.tapRipple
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
        blinkAge = 0
        blinkDuration = 0.22
        pendingDoubleBlink = false
      } else if (name === 'tap') {
        // Glass knock: optional host payload { x, y, ripple }; Lutie reacts curiously after 120 ms!
        const opts = payload && typeof payload === 'object' ? payload : null
        const showRipple = typeof opts?.ripple === 'boolean' ? opts.ripple : fxTapRipple
        let rawX
        let rawY
        if (Number.isFinite(opts?.x) && Number.isFinite(opts?.y)) {
          rawX = opts.x
          rawY = opts.y
        } else if (lastPointer.inside) {
          rawX = (lastPointer.nx * 0.5 + 0.5) * size.width
          rawY = (lastPointer.ny * 0.5 + 0.5) * size.height
        } else {
          tapSideToggle = -tapSideToggle
          rawX = 848 + tapSideToggle * (220 + rand() * 90)
          rawY = 520 + (rand() - 0.5) * 140
        }
        const tx = clamp(rawX, 220, size.width - 220)
        const ty = clamp(rawY, 220, size.height - 260)
        const dir = rawX >= 848 ? 1 : -1
        if (tapEvents.length < 4) {
          tapEvents.push({
            x: tx,
            y: ty,
            age: 0,
            duration: 1.75,
            reacted: false,
            showRipple,
            dir,
            nx: clamp((rawX - 848) / 520, -0.95, 0.95),
            ny: clamp((rawY - 620) / 520, -0.75, 0.75),
          })
        }
      }
    },
    reset() {
      resetAll()
    },
    update({ timeMs, dtMs, pointer }) {
      const t = timeMs / 1000
      const dt = Math.min(Math.max(dtMs, 0), 50) / 1000
      simTimeSec += dt

      const targetPreset = STATE_PRESETS[state] ?? STATE_PRESETS.drift
      const lerpRate = dt > 0 ? 1 - Math.exp(-3.0 * dt) : 1
      for (const key of Object.keys(targetPreset)) {
        blend[key] += (targetPreset[key] - blend[key]) * lerpRate
      }

      pulsePhase += dt * blend.pulseFreq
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
        const a = impulses[i].age
        liftBoost += impulses[i].strength * Math.sin(clamp(a / 0.9, 0, 1) * Math.PI) * Math.exp(-a * 1.1) * 14
      }
      const pLift = jellyLift(pulsePhase - 0.08) * blend.floatPx + liftBoost

      // Advance observation-glass tap events (120 ms delayed curious head-tilt + blink + soft bell glow!)
      if (pointer) {
        lastPointer = { nx: pointer.nx ?? 0, ny: pointer.ny ?? 0, inside: !!pointer.inside }
      }
      for (let i = tapEvents.length - 1; i >= 0; i--) {
        const ev = tapEvents[i]
        ev.age += dt
        if (!ev.reacted && ev.age >= 0.12) {
          ev.reacted = true
          // Curious listening head tilt & glance toward the knocked glass spot
          tapTiltTarget = ev.dir * 2.8
          tapTiltHold = 0.95
          tapLookTargetX = ev.nx
          tapLookTargetY = ev.ny
          tapLookHold = 1.15
          // Cute reactive blink
          blinkAge = 0
          blinkDuration = 0.21
          pendingDoubleBlink = false
          // Soft bioluminescent canopy blush + gentle mini propulsion pulse + 2 buoyant gel pearls
          springs.tapGlow.vel += 2.2
          if (impulses.length < 4) impulses.push({ age: 0, strength: 0.36 })
          spawnDroplet(lastDripTipR[0], lastDripTipR[1], 8)
          spawnDroplet(lastDripTipL[0], lastDripTipL[1], 8)
        }
        if (ev.age >= ev.duration) tapEvents.splice(i, 1)
      }
      if (tapTiltHold > 0) {
        tapTiltHold = Math.max(0, tapTiltHold - dt)
        if (tapTiltHold === 0) tapTiltTarget = 0
      }
      if (tapLookHold > 0) {
        tapLookHold = Math.max(0, tapLookHold - dt)
      }
      const tapTilt = springs.tapTilt.step(tapTiltTarget, dt)
      const tapGlow = Math.max(0, springs.tapGlow.step(0, dt))

      // Three-tier vestibular follow:
      // 1) eyeLook (fast ocular dart) -> 2) headLook (medium critically-damped spring) -> 3) bodyLook (slow heavy water mass)
      if (simTimeSec >= nextSaccadeSec) {
        saccadeX = (rand() - 0.5) * 0.30
        saccadeY = (rand() - 0.5) * 0.18
        nextSaccadeSec = simTimeSec + 2.2 + rand() * 2.8
      }
      const targetLookX = pointer?.inside
        ? clamp(pointer.nx, -1, 1)
        : tapLookHold > 0
          ? tapLookTargetX
          : saccadeX
      const targetLookY = pointer?.inside
        ? clamp(pointer.ny, -1, 1)
        : tapLookHold > 0
          ? tapLookTargetY
          : saccadeY
      const eyeAlpha = dt > 0 ? 1 - Math.exp(-11.5 * dt) : 1
      prevEyeLookX = eyeLookX
      prevEyeLookY = eyeLookY
      eyeLookX += (targetLookX - eyeLookX) * eyeAlpha
      eyeLookY += (targetLookY - eyeLookY) * eyeAlpha
      const eyeVelX = dt > 1e-4 ? clamp((eyeLookX - prevEyeLookX) / dt, -10, 10) : 0
      const eyeVelY = dt > 1e-4 ? clamp((eyeLookY - prevEyeLookY) / dt, -10, 10) : 0

      const headLookX = springs.headLookX.step(eyeLookX, dt)
      const headLookY = springs.headLookY.step(eyeLookY, dt)
      const bodyLookX = springs.bodyLookX.step(headLookX, dt)
      const bodyLookY = springs.bodyLookY.step(headLookY, dt)

      // Blink & Jelly-Eye physics (eyes lead crisply on eyeLook!)
      const blink = stepBlink(dt)
      const blinkVel = dt > 1e-4 ? (blink - prevBlink) / dt : 0
      prevBlink = blink

      if (blinkVel < -0.5 && blink < 0.72) {
        springs.eyeJelly.vel += -blinkVel * 0.032 * (1 - blink * 0.55)
        springs.hiJellyY.vel += blinkVel * 0.56
      }
      if (blinkVel > 1.0 && blink > 0.35) {
        springs.eyeJelly.vel -= blinkVel * 0.012
      }
      const eyeJelly = springs.eyeJelly.step(0, dt)
      const hiJellyX = springs.hiJellyX.step(-eyeVelX * 0.30, dt)
      const hiJellyY = springs.hiJellyY.step(-eyeVelY * 0.28 + eyeJelly * 16, dt)

      // 1. Core floating body (slow bodyLook) & expressive listening head (medium headLook)
      const rootX = tide * 8.5 + bodyLookX * 4.2
      const rootY = -pLift + tideSlow * 2.5 + bodyLookY * 1.5
      const rootRot = tide * 0.8 + bodyLookX * 0.7

      const pelvisRot = -tide * 0.35
      const waistRot = tide * 0.28 + bodyLookX * 0.35
      const spineRot = tide * 0.28 + bodyLookX * 0.42
      const chestRot = tide * 0.32 + bodyLookX * 0.50
      const chestLift = canvasDeltaToParentLocal(0, -pBellApex * 1.8, kin.worldRestDeg.get('spine'))

      const neckRot = softRange(headLookX * 1.05 + tide * 0.25 + tapTilt * 0.25, -1.4, 1.4)
      const headRot = softRange(headLookX * 2.75 - tide * 0.35 + tapTilt, -3.5, 3.5)
      const headShift = canvasDeltaToParentLocal(
        headLookX * 2.6,
        -pBellApex * 1.2 + headLookY * 2.0,
        kin.worldRestDeg.get('neck'),
      )

      // Approximate cumulative head world rotation & horizontal/vertical translation for fluid inertia!
      const headWorldRot = rootRot + pelvisRot + waistRot + spineRot + chestRot + neckRot + headRot
      const headWorldX =
        rootX +
        (rootRot + waistRot + spineRot + chestRot) * 5.2 +
        headLookX * 2.6
      const headWorldY = rootY - pBellApex * 3.0 + headLookY * 2.0

      // 2. Fluid Added Mass on Giant Jellyfish Canopy (Counter-Rotation + Viscous Rim Drag Shear!)
      const bellLagRot = bellMassRot.step(headWorldRot, dt)[0]
      const bellLagX = bellMassX.step(headWorldX, dt)[0]
      const bellLagY = bellMassY.step(headWorldY, dt)[0]

      // Counter-rotate & counter-shift bell relative to head so the heavy water dome resists fast turns
      const bellCounterRot = softRange((bellLagRot - headWorldRot) * 0.80, -4.2, 4.2)
      const bellCounterDX = softRange((bellLagX - headWorldX) * 0.48, -14, 14)
      const bellCounterDY = softRange((bellLagY - headWorldY) * 0.34, -9, 9)

      const bellTilt =
        bellCounterRot + springs.bellTilt.step(sampleTide(0.12) * 0.9 - bodyLookX * 0.5, dt)
      const bellLift = canvasDeltaToParentLocal(
        bellCounterDX,
        -pBellApex * 2.2 + bellCounterDY,
        kin.worldRestDeg.get('head'),
      )

      // Smooth washout horizontal drag velocity of canopy through surrounding ocean water
      const bellDragVelX = clamp(headWorldX - bellLagX, -28, 28)

      // 3D Hollow Canopy Jellyfish Bell Field (outer rim vs lagging inner cavity + viscous rim shear!)
      const makeBellCore = (phaseLag, ampScale, parallaxX, parallaxY, dragScale) => (x, y) => {
        const rx = (x - 838) / 600
        const ry = clamp((y - 20) / 880, 0, 1)
        const rimW = smoothstep(ry * 1.15)
        const rimDragW = smoothstep((ry - 0.14) / 0.86)
        const pLocal = sampleWave(ry * 0.16 + phaseLag) * ampScale
        const radialScale = 0.20 + 0.80 * rimW
        const viscousDragX = -bellDragVelX * dragScale * rimDragW
        const viscousDragY = -bellDragVelX * rx * dragScale * 0.30 * rimDragW
        const squeezeX = -rx * pLocal * 46 * radialScale + parallaxX * (0.35 + 0.65 * ry) + viscousDragX
        const crownDomeY = -pLocal * (1 - ry) * 5.0
        const rimSweepY = pLocal * rimW * (0.22 + 0.78 * Math.abs(rx)) * 19
        return [squeezeX, crownDomeY + rimSweepY + parallaxY * (0.3 + 0.7 * ry) + viscousDragY]
      }
      const bellRimCore = makeBellCore(0.0, 1.0, headLookX * 4.0, headLookY * 2.2, 0.56)
      const bellRibsCore = makeBellCore(0.055, 0.82, -headLookX * 3.5, -headLookY * 2.0, 0.38)
      const bellRimField = (_u, _v, x, y) => bellRimCore(x, y)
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
      const makeSkirtField = (phaseLag, parallaxX, parallaxY) => (_u, _v, x, y) => {
        const sy = clamp((y - 1045) / 620, 0, 1)
        const hemW = smoothstep(sy) * sy
        if (hemW <= 1e-4) return [0, 0]
        const sx = (x - 842) / 480
        const pLocal = sampleWave(0.15 + sy * 0.18 + phaseLag)
        const dx = (-sx * pLocal * 34 + parallaxX) * hemW
        const scallopCurl = Math.cos(sx * Math.PI * 2.2) * pLocal * 3.0
        const dy = (pLocal * 11.5 * (0.35 + 0.65 * Math.abs(sx)) - scallopCurl + parallaxY) * hemW
        return [dx, dy]
      }
      const skirtFrontField = makeSkirtField(0.0, bodyLookX * 3.6 + sampleTide(0.20) * 3.2, bodyLookY * 1.4)
      const skirtLiningField = makeSkirtField(0.05, -bodyLookX * 3.4 - sampleTide(0.25) * 2.8, -bodyLookY * 1.2)

      // 5. Hydrodynamic Floating Arms
      const armFlowUpper = -jellyLift(pulsePhase - 0.16) * blend.amp
      const armFlowFore = -jellyLift(pulsePhase - 0.30) * blend.amp
      const armFlowHand = -jellyLift(pulsePhase - 0.44) * blend.amp

      const shoulderRotR = softRange(armFlowUpper * 1.45 + 0.35 + sampleTide(0.18) * 0.4, -1.8, 2.6)
      const shoulderRotL = softRange(-armFlowUpper * 1.45 - 0.35 + sampleTide(0.18) * 0.4, -2.6, 1.8)

      const rawUpperR = springs.upperArmR.step(armFlowUpper * 2.8 + 1.0 + sampleTide(0.24) * 0.55, dt)
      const rawUpperL = springs.upperArmL.step(-armFlowUpper * 2.8 - 1.0 + sampleTide(0.24) * 0.55, dt)
      const upperRotR = softRange(rawUpperR, -1.8, 5.2)
      const upperRotL = softRange(rawUpperL, -5.2, 1.8)

      const rawForeR = springs.forearmR.step(armFlowFore * 2.3 + 0.6, dt)
      const rawForeL = springs.forearmL.step(-armFlowFore * 2.3 - 0.6, dt)
      const foreRotR = softRange(rawForeR, -2.8, 4.6)
      const foreRotL = softRange(rawForeL, -4.6, 2.8)

      const handRotR = softRange(springs.handR.step(armFlowHand * 3.2, dt), -5.8, 5.8)
      const handRotL = softRange(springs.handL.step(-armFlowHand * 3.2, dt), -5.8, 5.8)

      // =========================================================================
      // 6. UNIFIED COHESIVE HAIR ENSEMBLE + 4-STAGE CASCADED WASHOUT FLUID LAG
      // Convention for downward hair bones (~+90 deg in y-down canvas):
      //   +deg (CW)  -> swings tip toward SCREEN-LEFT (-X)
      //   -deg (CCW) -> swings tip toward SCREEN-RIGHT (+X)
      // Cascaded Washout Filter (rotLag[0..3], posLag[0..3]):
      //   Adjacent stage differences cancel instantaneous head turn/shift and propagate
      //   an authentic underwater S-shaped drag wave down the hair, washing cleanly back to 0 at rest!
      // =========================================================================
      const rLag = hairRotLag.step(headWorldRot, dt)
      const xLag = hairPosLag.step(headWorldX, dt)

      // Washout differences per cascade stage (deg & px):
      // Positive dR = head turned CW faster than stage -> apply NEGATIVE (-dR) to keep hair floating straight!
      // Positive dX = head shifted RIGHT faster than stage -> apply POSITIVE (+dX) to trail hair LEFT in water!
      const dR1 = headWorldRot - rLag[0]
      const dR2 = rLag[0] - rLag[1]
      const dR3 = rLag[1] - rLag[2]
      const dR4 = rLag[2] - rLag[3]
      const dR12 = headWorldRot - rLag[1] // absorbed at segment 2 where crown root (seg 1) is locked at 0!

      const dX1 = clamp(headWorldX - xLag[0], -22, 22)
      const dX2 = clamp(xLag[0] - xLag[1], -22, 22)
      const dX3 = clamp(xLag[1] - xLag[2], -22, 22)
      const dX4 = clamp(xLag[2] - xLag[3], -22, 22)
      const dX12 = clamp(headWorldX - xLag[1], -28, 28)

      // Gentle steady-state gravity plumb bias so long hair still hangs vertically during sustained head tilt
      const gravityPlumb = -headWorldRot * 0.22

      // 6a. Front bangs: subtle washout lag + cohesive breathing
      const pBang = sampleCenteredWave(0.12, 1.0, 0.85)
      const tideBang = sampleTide(0.14)
      const bangWash = -dR1 * 0.45 + dX1 * 0.14 + gravityPlumb * 0.7
      const bangCRot = springs.bangC.step(tideBang * 0.85 + bangWash * 0.85, dt)
      const bangRRot = springs.bangR.step(-pBang * 0.9 + tideBang * 0.9 + bangWash, dt)
      const bangLRot = springs.bangL.step(+pBang * 0.9 + tideBang * 0.9 + bangWash, dt)

      // 6b. Sidelocks + teardrop tips: 3-stage cascaded washout S-lag (heavy droplet tips trail last!)
      const pSide1 = sampleCenteredWave(0.16)
      const pSide2 = sampleCenteredWave(0.28)
      const pSide3 = sampleCenteredWave(0.40)

      const sideWash1 = -dR1 * 0.65 + dX1 * 0.22 + gravityPlumb * 0.9
      const sideWash2 = -dR2 * 0.95 + dX2 * 0.36 + gravityPlumb * 0.45
      const sideWash3 = -dR3 * 1.25 + dX3 * 0.52

      const sR1 = springs.sideR1.step(-pSide1 * 1.4 + sampleTide(0.18) * 0.9 + sideWash1, dt)
      const sR2 = springs.sideR2.step(-pSide2 * 2.1 + sampleTide(0.30) * 1.1 + sideWash2, dt)
      const sR3 = springs.sideR3.step(-pSide3 * 2.9 + sampleTide(0.42) * 1.3 + sideWash3, dt)

      const sL1 = springs.sideL1.step(+pSide1 * 1.4 + sampleTide(0.18) * 0.9 + sideWash1, dt)
      const sL2 = springs.sideL2.step(+pSide2 * 2.1 + sampleTide(0.30) * 1.1 + sideWash2, dt)
      const sL3 = springs.sideL3.step(+pSide3 * 2.9 + sampleTide(0.42) * 1.3 + sideWash3, dt)

      // 6c. Long Hair-Wings: crown locked (w1=0), 4-stage cascaded washout cancels instant head snap
      // and draws a flowing underwater S-wave down wing_2 -> wing_3 -> wing_4!
      const pw2 = sampleCenteredWave(0.24, 1.32, 0.88)
      const pw3 = sampleCenteredWave(0.38, 1.32, 0.88)
      const pw4 = sampleCenteredWave(0.54, 1.28, 0.90)

      const wingWash2 = softRange(-dR12 * 0.72 + dX12 * 0.20 + gravityPlumb * 0.85, -6.5, 6.5)
      const wingWash3 = softRange(-dR3 * 1.15 + dX3 * 0.36 + gravityPlumb * 0.45, -7.5, 7.5)
      const wingWash4 = softRange(-dR4 * 1.45 + dX4 * 0.52, -8.5, 8.5)

      const wR1 = 0
      const wR2 = springs.wingR2.step(-pw2 * 2.1 + sampleTide(0.24) * 0.85 + wingWash2, dt)
      const wR3 = springs.wingR3.step(-pw3 * 2.9 + sampleTide(0.38) * 1.05 + wingWash3, dt)
      const wR4 = springs.wingR4.step(-pw4 * 3.6 + sampleTide(0.54) * 1.25 + wingWash4, dt)

      const wL1 = 0
      const wL2 = springs.wingL2.step(+pw2 * 2.1 + sampleTide(0.24) * 0.85 + wingWash2, dt)
      const wL3 = springs.wingL3.step(+pw3 * 2.9 + sampleTide(0.38) * 1.05 + wingWash3, dt)
      const wL4 = springs.wingL4.step(+pw4 * 3.6 + sampleTide(0.54) * 1.25 + wingWash4, dt)

      // Helper: continuous depth-interpolated horizontal fluid lag (headWorldX - lag(depth))
      const samplePosLagDiff = (depth01) => {
        const idx = clamp(depth01 * 3, 0, 3)
        const i0 = Math.floor(idx)
        const i1 = Math.min(3, i0 + 1)
        const f = idx - i0
        const lagged = xLag[i0] + (xLag[i1] - xLag[i0]) * f
        return clamp(headWorldX - lagged, -26, 26)
      }

      // Wing membrane undulation + continuous viscous water shear (strictly 0 on crown y <= 640!)
      const makeWingField = (inwardSignX) => (_u, _v, _x, y) => {
        const w = smoothstep((y - 640) / 380)
        if (w <= 1e-4) return [0, 0]
        const depth = clamp((y - 640) / 1600, 0, 1)
        const pLocal = sampleCenteredWave(0.20 + depth * 0.44, 1.25, 0.85)
        const taper = 0.45 + 0.55 * depth
        const fluidShearX = -samplePosLagDiff(depth) * 0.42 * taper
        return [(inwardSignX * pLocal * 9.5 * taper + fluidShearX) * w, pLocal * 5.5 * taper * w]
      }
      const wingFieldR = makeWingField(+1)
      const wingFieldL = makeWingField(-1)

      // 6d. Central Back-Hair Veil: crown locked (hb1=0), washout counter-rotation + viscous shear
      const backWash2 = softRange(-dR12 * 0.68 + dX12 * 0.18 + gravityPlumb * 0.8, -6.0, 6.0)
      const backWash3 = softRange(-dR3 * 1.05 + dX3 * 0.32 + gravityPlumb * 0.4, -7.0, 7.0)

      const hb1 = 0
      const hb2 = springs.hairBack2.step(sampleTide(0.26) * 1.35 + backWash2, dt)
      const hb3 = springs.hairBack3.step(sampleTide(0.42) * 1.85 + backWash3, dt)

      const hairBackField = (u, _v, _x, y) => {
        const w = smoothstep((y - 640) / 380)
        if (w <= 1e-4) return [0, 0]
        const depth = clamp((y - 640) / 1110, 0, 1)
        const pShaped = sampleCenteredWave(0.18 + depth * 0.36, 1.30, 0.86)
        const sx = (u - 0.5) * 2
        const fluidShearX = -samplePosLagDiff(depth * 0.85) * 0.38
        const dx = (-sx * pShaped * 22 + fluidShearX) * w
        const dy = pShaped * 10.5 * (0.45 + 0.55 * Math.abs(sx)) * w
        return [dx, dy]
      }

      // 7. Floating underwater legs
      const pLeg1 = sampleCenteredWave(0.26, 1.0, 1.0)
      const pLeg2 = sampleCenteredWave(0.40, 1.0, 1.0)
      const pLeg3 = sampleCenteredWave(0.54, 1.0, 1.0)
      const thighR = springs.thighR.step(-pLeg1 * 1.4 + sampleTide(0.28) * 1.0, dt)
      const shinR = springs.shinR.step(-pLeg2 * 1.8 + sampleTide(0.40) * 1.2, dt)
      const footR = springs.footR.step(-pLeg3 * 2.4 + sampleTide(0.52) * 1.3, dt)

      const thighL = springs.thighL.step(+pLeg1 * 1.4 + sampleTide(0.28) * 1.0, dt)
      const shinL = springs.shinL.step(+pLeg2 * 1.8 + sampleTide(0.40) * 1.2, dt)
      const footL = springs.footL.step(+pLeg3 * 2.4 + sampleTide(0.52) * 1.3, dt)

      // 8. Expressive ACGN Face & Vivid Multi-Plane 2.5D Parallax
      const headWorldRest = kin.worldRestDeg.get('head')
      const irisWorldRestR = kin.worldRestDeg.get('iris_r')
      const irisWorldRestL = kin.worldRestDeg.get('iris_l')

      const eyeScale = Math.max(0.06, 1 - 0.94 * blink)
      const hiScale = Math.max(0.04, 1 - 0.96 * blink)
      const jellyAmp = eyeJelly * (1 - blink * 0.85)
      const irisScaleX = Math.max(0.06, eyeScale * (1 + jellyAmp))
      const irisScaleY = clamp(1 - jellyAmp * 0.85 + blink * 0.055, 0.90, 1.10)

      // Subtle 2.5D far-eye horizontal perspective foreshortening (~3% on turning headLook)
      const eyeWidthR = 1 - Math.max(0, headLookX) * 0.032
      const eyeWidthL = 1 - Math.max(0, -headLookX) * 0.032

      // Layered 2.5D depth planes driven by smooth headLook (irises lead crisply on fast eyeLook!)
      const eyeSocketDX = headLookX * 3.5
      const eyeSocketDY = headLookY * 1.9
      const eyeSocketShift = canvasDeltaToParentLocal(eyeSocketDX, eyeSocketDY, headWorldRest)

      // Iris rides inside the shifted eye socket + fast alert ocular sweep (eyeLook leads headLook!)
      const irisDX = eyeSocketDX + eyeLookX * 5.4 * (1 - blink * 0.9)
      const irisDY = eyeSocketDY + eyeLookY * 3.4 * (1 - blink * 0.9)
      const irisShift = canvasDeltaToParentLocal(irisDX, irisDY, headWorldRest)

      const hiDX = hiJellyX + eyeLookX * 1.3 + tide * 0.4
      const hiDY = hiJellyY + eyeLookY * 0.75 + blink * 12
      const hiShiftR = canvasDeltaToParentLocal(hiDX, hiDY, irisWorldRestR)
      const hiShiftL = canvasDeltaToParentLocal(hiDX, hiDY, irisWorldRestL)

      const lashUpDrop = canvasDeltaToParentLocal(
        eyeSocketDX,
        eyeSocketDY + 15 * blink - eyeJelly * 16,
        headWorldRest,
      )
      const lashLowLift = canvasDeltaToParentLocal(
        eyeSocketDX,
        eyeSocketDY - 4.5 * blink,
        headWorldRest,
      )
      const lidLowLift = canvasDeltaToParentLocal(
        eyeSocketDX * 0.92,
        eyeSocketDY - 4.0 * blink,
        headWorldRest,
      )
      const browShift = canvasDeltaToParentLocal(
        headLookX * 3.8,
        4.2 * blink - pBellApex * 0.9 + headLookY * 2.1 - tapGlow * 2.0,
        headWorldRest,
      )
      const noseShift = canvasDeltaToParentLocal(headLookX * 4.5, headLookY * 2.3, headWorldRest)
      const mouthShift = canvasDeltaToParentLocal(headLookX * 2.8, headLookY * 1.5, headWorldRest)
      const bangParallax = canvasDeltaToParentLocal(headLookX * 2.2, headLookY * 1.0, headWorldRest)
      const capFitShift = canvasDeltaToParentLocal(headLookX * 1.0, -4.5 + headLookY * 0.5, headWorldRest)
      // Reverse 2.5D parallax behind face plane driven smoothly by headLook (zero jitter on quick eye darts!)
      const sideParallax = canvasDeltaToParentLocal(-headLookX * 2.8, -headLookY * 0.9, headWorldRest)
      const backHairParallax = canvasDeltaToParentLocal(-headLookX * 3.5, -headLookY * 1.2, headWorldRest)

      const bones = {
        root: { x: rootX, y: rootY, rotation: rootRot, scaleX: ROOT_SAFE_SCALE, scaleY: ROOT_SAFE_SCALE },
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

        skirt: { rotation: sampleTide(0.22) * 0.85 + bodyLookX * 0.45 - pelvisRot * 0.35 },
        skirt_lining: { rotation: sampleTide(0.27) * 0.45 - bodyLookX * 0.35 - pelvisRot * 0.35 },

        shoulder_r: { rotation: shoulderRotR },
        upper_arm_r: { rotation: upperRotR },
        forearm_r: { rotation: foreRotR },
        hand_r: { rotation: handRotR },

        shoulder_l: { rotation: shoulderRotL },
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

        sidelock_r1: { x: sideParallax.x, y: sideParallax.y, rotation: sR1 },
        sidelock_r2: { rotation: sR2 },
        sidelock_r3: { rotation: sR3 },
        sidelock_l1: { x: sideParallax.x, y: sideParallax.y, rotation: sL1 },
        sidelock_l2: { rotation: sL2 },
        sidelock_l3: { rotation: sL3 },

        hair_cap: { x: capFitShift.x, y: capFitShift.y, rotation: 0, scaleX: 1.035, scaleY: 1.088 },
        bang_c: { x: bangParallax.x, y: bangParallax.y, rotation: bangCRot },
        bang_r: { x: bangParallax.x, y: bangParallax.y, rotation: bangRRot },
        bang_l: { x: bangParallax.x, y: bangParallax.y, rotation: bangLRot },

        eye_white_r: { x: eyeSocketShift.x, y: eyeSocketShift.y, scaleX: eyeScale, scaleY: eyeWidthR },
        eye_white_l: { x: eyeSocketShift.x, y: eyeSocketShift.y, scaleX: eyeScale, scaleY: eyeWidthL },
        iris_r: { x: irisShift.x, y: irisShift.y, scaleX: irisScaleX, scaleY: irisScaleY * eyeWidthR },
        iris_l: { x: irisShift.x, y: irisShift.y, scaleX: irisScaleX, scaleY: irisScaleY * eyeWidthL },
        highlight_r: { x: hiShiftR.x, y: hiShiftR.y, scaleX: hiScale, scaleY: hiScale },
        highlight_l: { x: hiShiftL.x, y: hiShiftL.y, scaleX: hiScale, scaleY: hiScale },
        lash_up_r: { x: lashUpDrop.x, y: lashUpDrop.y, rotation: 0, scaleY: eyeWidthR },
        lash_up_l: { x: lashUpDrop.x, y: lashUpDrop.y, rotation: 0, scaleY: eyeWidthL },
        lash_low_r: { x: lashLowLift.x, y: lashLowLift.y, scaleY: eyeWidthR },
        lash_low_l: { x: lashLowLift.x, y: lashLowLift.y, scaleY: eyeWidthL },
        lid_low_r: { x: lidLowLift.x, y: lidLowLift.y, scaleY: eyeWidthR },
        lid_low_l: { x: lidLowLift.x, y: lidLowLift.y, scaleY: eyeWidthL },
        brow_r: { x: browShift.x, y: browShift.y, rotation: -1.5 * blink },
        brow_l: { x: browShift.x, y: browShift.y, rotation: 1.5 * blink },
        nose: { x: noseShift.x, y: noseShift.y },
        mouth: { x: mouthShift.x, y: mouthShift.y, scaleX: 1 + pBellApex * 0.025 },
      }

      const deform = {
        bell_ribs: { grid: [10, 8], field: bellRibsField },
        bell_rim: { grid: [10, 8], field: bellRimField },
        skirt: { grid: [10, 8], field: skirtFrontField },
        skirt_lining: { grid: [10, 4], field: skirtLiningField },
        hair_back: { grid: [6, 10], field: hairBackField },
        wing_r: { grid: [3, 10], field: wingFieldR },
        wing_l: { grid: [3, 10], field: wingFieldL },
      }

      // Subtle pseudo-2.5D facial cheek turn perspective when headLook turns off-center
      if (Math.abs(headLookX) > 0.02) {
        deform.face = {
          grid: [4, 4],
          field: (u, v) => [(u - 0.5) * headLookX * -2.2, (u - 0.5) * (v - 0.5) * headLookX * 3.8],
        }
      }

      if (blink > 0.01) {
        const makeLashClose = (isRightEye) => (u, v) => {
          const s = isRightEye ? u : 1 - u
          const arch = Math.sin(clamp(s, 0, 1) * Math.PI * 0.85)
          const innerDrop = smoothstep(s) * 40
          const dropY = -2 * (1 - smoothstep(s * 2.5)) + arch * 26 + innerDrop
          const squeezeY = (0.5 - v) * 14 * smoothstep(s * 1.8)
          return [0, blink * (dropY + squeezeY)]
        }
        deform.lash_up_r = { grid: [8, 3], field: makeLashClose(true) }
        deform.lash_up_l = { grid: [8, 3], field: makeLashClose(false) }
      }

      if (Math.abs(eyeJelly) > 0.0025 && blink < 0.7) {
        const irisLiquid = (u, v) => {
          const cx = u - 0.5
          const cy = v - 0.5
          const r2 = cx * cx + cy * cy
          const bulge = (0.28 - r2) * eyeJelly * 42
          return [cx * -bulge, cy * bulge + (1 - 4 * cx * cx) * eyeJelly * 16]
        }
        deform.iris_r = { grid: [4, 4], field: irisLiquid }
        deform.iris_l = { grid: [4, 4], field: irisLiquid }
      }

      const pose = puppet.setPose({ timeMs, bones, deform })

      // 9. Underwater bioluminescence, buoyant gel pearls & glass acoustic ripples
      const boneMap = new Map((pose.bones ?? []).map((b) => [b.boneId, b]))
      const dripBoneR = boneMap.get('bell_drip_r')
      const dripBoneL = boneMap.get('bell_drip_l')
      if (dripBoneR) lastDripTipR = [dripBoneR.end[0], dripBoneR.end[1]]
      if (dripBoneL) lastDripTipL = [dripBoneL.end[0], dripBoneL.end[1]]
      const bellBone = boneMap.get('bell')
      const bellCx = bellBone ? (bellBone.start[0] + bellBone.end[0]) * 0.5 : 844
      const bellCy = bellBone ? bellBone.start[1] * 0.65 + bellBone.end[1] * 0.35 : 360
      const glowPulse = clamp(
        blend.glowBase + Math.max(0, pBellApex) * blend.glowPulse + tapGlow * 0.36,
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
          grad.addColorStop(0, `rgba(155, 255, 242, ${glowPulse.toFixed(3)})`)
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
            Math.max(0, pBellApex) * blend.glowPulse * 0.62 + tapGlow * 0.38,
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

        // 9c. Observation-glass knock acoustic ripple rings (skipped when host draws native glass ripples)
        for (const ev of tapEvents) {
          if (!ev.showRipple) continue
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