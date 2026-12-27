import test from 'node:test'
import assert from 'node:assert/strict'
import { cueFor } from './src/foley.js'
import { createMixer, playCue, stopCues, volume } from './src/sound.js'

const phases = ['anticipation', 'apparition', 'stabilisation', 'residu']
const families = ['infernal', 'spectral', 'cosmic', 'organic', 'mechanical', 'kawaii', 'chibi', 'joke']
const gestures =
  'pour feed play care clean harvest transfer escape warning hatch reject turn seal powerOff powerOn'.split(
    ' ',
  )

test('Each family phase and interaction has a distinct, finite, layered gesture', () => {
  const signatures = new Set()
  function check(id, family) {
    const layers = []
    const record =
      (kind) =>
      (...args) => {
        const [delay, duration, from, to, gain, attack = 0.006, pan = 0] = args
        assert.ok(args.every(Number.isFinite))
        assert.ok(delay >= 0 && duration > attack && attack > 0 && delay + duration <= 1.2)
        assert.ok(from > 0 && to > 0 && gain > 0 && Math.abs(pan) <= 1)
        layers.push([kind, ...args])
      }
    cueFor(id, family)(record('tone'), record('air'))
    assert.ok(layers.length >= 2 && layers.length <= 8)
    signatures.add(JSON.stringify(layers))
  }
  for (const family of families) for (const phase of phases) check(phase, family)
  for (const id of gestures) check(id)
  assert.equal(signatures.size, 47)
  assert.equal(cueFor('constructor'), null)
  assert.equal(cueFor('apparition', 'unknown'), cueFor('apparition', 'infernal'))
})

// Capture graph connections and scheduling without a sound device or a browser.
function fixture() {
  const sources = [],
    buses = [],
    panners = [],
    limiter = {}
  function param() {
    function record(value, time) {
      assert.ok(Number.isFinite(value) && Number.isFinite(time))
      this.value = value
      this.time = time
    }
    return {
      setValueAtTime: record,
      setTargetAtTime: record,
      linearRampToValueAtTime: record,
      exponentialRampToValueAtTime: record,
      cancelScheduledValues() {},
    }
  }
  function node(data) {
    return Object.assign(data, {
      connect(next) {
        return (this.next = next)
      },
      disconnect() {
        this.next = null
      },
    })
  }
  function source() {
    const src = node({
      frequency: param(),
      start(time = 0) {
        this.startTime = time
      },
      stop(time = 0) {
        this.stopTime = time
      },
    })
    sources.push(src)
    return src
  }
  const mixer = createMixer({
    sampleRate: 100,
    currentTime: 0,
    destination: {},
    createBuffer: (_, length, rate) => ({
      duration: length / rate,
      getChannelData: () => new Float32Array(length),
    }),
    createOscillator: source,
    createBufferSource: source,
    createGain() {
      const gain = node({ gain: param() })
      buses.push(gain)
      return gain
    },
    createStereoPanner() {
      const pan = node({ pan: param() })
      panners.push(pan)
      return pan
    },
    createWaveShaper: () => node(limiter),
    createBiquadFilter: () => node({ frequency: param(), Q: param() }),
  })
  const wind = sources.shift()
  return { mixer, sources, wind, buses, panners, limiter, active: () => sources.filter((s) => s.next) }
}

test('Master, effects and room wind have independent levels, a shared ceiling and a real zero', () => {
  const { mixer, sources, wind, buses, limiter } = fixture()
  const [, master, fx, bed] = buses
  assert.ok(wind.loop)
  assert.equal(wind.next.next.next, bed)
  assert.equal(fx.next, limiter)
  assert.equal(bed.next, limiter)
  assert.equal(limiter.next, master)
  assert.ok(limiter.curve.every((x) => Math.abs(x) < 0.85))
  assert.equal(limiter.curve[(limiter.curve.length - 1) / 2], 0)
  mixer.levels(78, -1, 150)
  assert.deepEqual([master.gain.value, fx.gain.value, bed.gain.value], [0.78, 0, 1])
  assert.equal(mixer.playCue('turn'), false)
  mixer.sound('hover')
  mixer.heartbeat([3, 4])
  assert.equal(sources.length, 0)
  mixer.levels(91, 62, 0)
  assert.deepEqual([master.gain.value, fx.gain.value, bed.gain.value], [0.91, 0.62, 0])
  assert.equal(mixer.playCue('turn'), true)
  mixer.levels(0)
  assert.equal(master.gain.value, 0)
  assert.ok(sources.every((src) => src.next === null && src.stopTime === 0))
  assert.equal(mixer.playCue('turn'), false)
})

test('Repeated actions share a noise buffer, clamp pan and leave the spatial puzzle intact', () => {
  const { mixer, sources, wind, panners, active } = fixture()
  mixer.levels(100)
  assert.equal(mixer.playCue('unknown'), false)
  mixer.heartbeat([2, 4])
  const beats = sources.slice()
  assert.equal(beats.length, 12)
  assert.deepEqual(
    beats.slice(0, 5).map((b) => b.startTime),
    [0, 0.125, 0.45, 0.575, 2.05],
  )
  assert.equal(beats[0].frequency.time, 0.105)
  assert.ok(beats.every((b, i) => b.next.next.pan.value === (i < 4 ? -0.8 : 0.8)))
  for (let i = 0; i < 10; i++) mixer.playCue('pour', 'organic', i % 2 ? 9 : -9)
  assert.ok(panners.every((p) => Math.abs(p.pan.value) <= 1))
  assert.ok(sources.filter((s) => s.buffer).every((s) => s.buffer === wind.buffer))
  assert.equal(active().length, 24 + beats.length)
  mixer.heartbeat([])
  assert.ok(beats.every((src) => !src.next))
  assert.equal(active().length, 24)
  mixer.ambience('tide')
  assert.equal(active().length, 0)
  mixer.sound('step')
  assert.equal(active()[0].next.frequency.value, 915)
  const ended = active()[0]
  ended.onended()
  mixer.stopCues()
  assert.ok(ended.stopTime > 0)
  assert.ok(!active()[1])
})

test('Interaction remains available when the browser lacks Web Audio', () => {
  volume(100)
  assert.equal(playCue('powerOn'), false)
  stopCues()
})

test('Voices and contacts share the action limit, suppress bursts and stop immediately when hidden', () => {
  const { mixer, active } = fixture()
  const entity = { genome: { rig: 'quadruped', family: 'INF-4', seed: '324', stability: 0.7 } }
  assert.equal(mixer.residentVoice(entity, 'greet'), false)
  assert.equal(mixer.impact('wood'), false)
  mixer.levels(100, 100, 0)
  assert.equal(mixer.residentVoice(entity, 'greet'), true)
  assert.equal(mixer.residentVoice(entity, 'greet'), false)
  assert.equal(mixer.impact('wood', 0.9), true)
  assert.equal(mixer.impact('wood', 0.8), false)
  assert.equal(active().length, 5)
  for (const m of ['glass', 'water', 'seal', 'stone', 'metal']) mixer.impact(m)
  assert.equal(active().length, 24)
  mixer.quietAudio(true)
  assert.equal(active().length, 0)
  mixer.quietAudio(false)
  assert.ok(mixer.residentVoice(entity, 'greet'))
  assert.ok(mixer.impact('wood'))
  mixer.stopCues()
  assert.equal(active().length, 0)
})

test('A pull on each shuttle puts the rasp and the wooden stop on the correct side', () => {
  const { mixer, sources, panners, active, wind } = fixture()
  mixer.levels(80, 90, 0)
  for (const name of ['shuttle-a', 'shuttle-b']) mixer.sound(name)
  assert.equal(active().length, 8)
  const strokes = panners.slice(-8).map((p) => p.pan.value)
  assert.ok(strokes.slice(0, 4).every((n) => n < 0))
  assert.ok(strokes.slice(4).every((n) => n > 0))
  assert.deepEqual(
    strokes.slice(4),
    strokes.slice(0, 4).map((n) => -n),
  )
  assert.equal(sources.filter((s) => s.buffer === wind.buffer).length, 4)
  assert.ok(sources[2].frequency.value < sources[6].frequency.value)
  mixer.levels(90, 0, 100)
  assert.equal(active().length, 0)
  mixer.sound('shuttle-b')
  assert.equal(sources.length, 8)
})

test('Rose dial, grains, pen, frost, fire and release have bounded, interruptible layers', () => {
  const { mixer, sources, active, wind } = fixture()
  mixer.levels(75, 84, 0)
  for (const [name, n] of [
    ['turn', 2],
    ['grain', 5],
    ['wire', 3],
    ['cool', 4],
    ['flare', 4],
    ['cancel', 2],
  ]) {
    const count = sources.length
    mixer.sound('rose-' + name, [0.2, 0.19, -0.7])
    const parts = sources.slice(count)
    assert.equal(parts.length, n)
    assert.ok(parts.some((p) => p.buffer === wind.buffer))
    assert.ok(parts.some((p) => p.frequency))
  }
  assert.equal(active().length, 20)
  mixer.levels(50, 0, 80)
  assert.equal(active().length, 0)
  mixer.sound('rose-cool', [0, 0, 0])
  assert.equal(sources.length, 20)
})

test('Bell strokes obey effects mute even in the middle of a delayed squall', () => {
  const { mixer, sources, active } = fixture()
  mixer.levels(75, 84, 0)
  mixer.bellImpact(7, 2, 3, true, 1, true)
  const n = sources.length
  assert.ok(n >= 10 && n <= 16)
  assert.ok(sources.some((p) => p.startTime > 0.5))
  assert.equal(active().length, n)
  mixer.levels(75, 0, 80)
  assert.equal(active().length, 0)
  mixer.bellImpact(3, 0, 2, false, 0, false)
  assert.equal(sources.length, n)
})
