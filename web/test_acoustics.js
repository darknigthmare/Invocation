import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Group, Vector3 } from 'three'
import { voiceBank } from './src/resident-voice.js'
import { residentCaption, impact, residentVoice } from './src/sound.js'
import { strike, acceptsImpact } from './src/impacts.js'
import {
  hallOcclusion,
  createStage,
  listenerPose,
  roomImpulse,
  roomProfile,
  airMotion,
} from './src/acoustics.js'

const rooms =
  'hall crypt garden gallery depot wing whisper crucible mirror tide dream void inferno frost'.split(' ')
function buffer(n, length, rate) {
  const channels = Array.from({ length: n }, () => new Float32Array(length))
  return { duration: length / rate, getChannelData: (index) => channels[index] }
}

test('The listener follows camera position, pitch, yaw and roll, including parent transforms', () => {
  const camera = new PerspectiveCamera()
  camera.position.set(1, 2, 3)
  camera.rotation.set(0.35, -1.14, 0.22)
  function verify() {
    camera.updateWorldMatrix(true, false)
    const position = camera.getWorldPosition(new Vector3())
    const forward = camera.getWorldDirection(new Vector3())
    const up = new Vector3(0, 1, 0).transformDirection(camera.matrixWorld)
    const expected = [...position, ...forward, ...up]
    assert.ok(listenerPose(camera).every((x, i) => Math.abs(x - expected[i]) < 1e-8))
  }
  verify()
  const carrier = new Group()
  carrier.add(camera)
  carrier.position.set(7, 3, 9)
  carrier.rotation.y = 1.2
  verify()
  camera.removeFromParent()
  camera.position.x = NaN
  assert.equal(listenerPose(camera), null)
  assert.equal(listenerPose(null), null)
})

test('All fourteen rooms have distinct bounded impulses with stereo arrivals and a decaying tail', () => {
  const ctx = { sampleRate: 24000, createBuffer: buffer }
  const lengths = new Set()
  for (const id of rooms) {
    const profile = roomProfile(id),
      ir = roomImpulse(ctx, profile)
    assert.ok(ir.duration >= 0.25 && ir.duration <= 1.6)
    const left = ir.getChannelData(0),
      right = ir.getChannelData(1)
    lengths.add(left.length)
    assert.ok(left.every((x) => Number.isFinite(x) && Math.abs(x) < 0.5))
    const first = left.findIndex(Boolean)
    assert.equal(first, Math.round((profile[1] * ctx.sampleRate) / 1000))
    assert.ok(right.findIndex(Boolean) > first)
    assert.ok(left.slice(-128).every((x) => Math.abs(x) < 0.0002))
    assert.deepEqual(roomImpulse(ctx, profile).getChannelData(0), left)
  }
  assert.equal(lengths.size, 14)
  assert.equal(roomProfile('constructor'), roomProfile('hall'))
})

function fixture() {
  const panners = [],
    reverbs = [],
    oscillators = [],
    filters = []
  const param = () => ({
    writes: 0,
    setValueAtTime(value) {
      this.value = value
      this.writes++
    },
    setTargetAtTime(value) {
      this.setValueAtTime(value)
    },
  })
  function node() {
    const result = {
      gain: param(),
      pan: param(),
      frequency: param(),
      detune: param(),
      Q: param(),
      start() {
        this.started = true
      },
      connect(next) {
        return next
      },
      disconnect() {
        this.closed = true
      },
    }
    for (const prefix of ['position', 'forward', 'up'])
      for (const axis of ['X', 'Y', 'Z']) result[prefix + axis] = param()
    return result
  }
  const register = (list) => () => {
    const n = node()
    list.push(n)
    return n
  }
  const ctx = {
    listener: node(),
    currentTime: 0,
    sampleRate: 24000,
    createBuffer: buffer,
    createPanner: register(panners),
    createConvolver: register(reverbs),
    createGain: node,
    createOscillator: register(oscillators),
    createBiquadFilter: register(filters),
    createStereoPanner: node,
  }
  const output = node(),
    camera = new PerspectiveCamera()
  return { ctx, stage: createStage(ctx, output), output, panners, reverbs, oscillators, filters, camera }
}

test('A moving subject shares one HRTF and one reverb, with three independent fixed sources', () => {
  const { ctx, stage, camera, output, panners, reverbs } = fixture()
  assert.equal(stage.route(), output)
  stage.frame(camera, [0, 1, -1])
  const subject = stage.route()
  assert.equal(subject.panningModel, 'HRTF')
  assert.equal(subject.distanceModel, 'inverse')
  const fixed = Array.from({ length: 3 }, (_, x) => stage.route([x, 1, -1]))
  for (let i = 0; i < 100; i++) assert.equal(stage.route([9, 0, 0]), subject)
  assert.equal(panners.length, 4)
  assert.equal(reverbs.length, 1)
  stage.release(fixed[0])
  assert.ok(fixed[0].closed)
  assert.notEqual(stage.route([1, 4, 0]), subject)
  ctx.currentTime = 0.01
  stage.frame(camera, [2, 1, -1])
  assert.equal(subject.positionX.value, 0)
  ctx.currentTime = 0.04
  stage.frame(camera, { x: 2, y: 1, z: -1 })
  assert.equal(subject.positionX.value, 2)
  assert.equal(fixed[1].positionX.value, 1)
  assert.equal(ctx.listener.forwardX.writes, 1)
})

test('A room change releases all tails and a disabled or unsupported stage retains stereo', () => {
  const { ctx, stage, camera, output, panners, reverbs } = fixture()
  stage.frame(camera)
  stage.route()
  stage.route([4, 1, -1])
  stage.flush()
  assert.ok([...panners, ...reverbs].every((node) => node.closed))
  stage.room('garden')
  stage.frame(camera)
  stage.route()
  assert.ok(reverbs[1].buffer.duration < reverbs[0].buffer.duration)
  stage.flush()
  stage.enable(false)
  ctx.currentTime = 2
  stage.frame(camera)
  assert.equal(stage.route(), output)
  const plain = createStage({}, output)
  plain.frame(camera)
  assert.equal(plain.route(), output)
})

test('Daylight and room material modulate one shared air texture without scheduling on still frames', () => {
  const { ctx, output, oscillators, filters } = fixture()
  const update = airMotion(ctx, output, ctx.createGain(), ctx.createGain())
  update('garden', 0)
  const low = filters[0].frequency.value
  for (let i = 0; i < 1000; i++) update('garden', 0.001)
  assert.equal(filters[0].frequency.writes, 1)
  update('garden', 1)
  assert.ok(filters[0].frequency.value > low)
  update('crypt', 1)
  assert.ok(filters[0].frequency.value < low)
  assert.equal(oscillators.length, 2)
  assert.ok(oscillators.every((n) => n.started && n.frequency.value > 0 && n.frequency.value < 1))
})

test('Stone dividers and piers obstruct sight in both directions. The open cage and nave stay clear', () => {
  for (const sign of [-1, 1]) {
    const wall = [6 * sign, 1.4, 3],
      opposite = [8 * sign, 1, -3]
    assert.equal(hallOcclusion(wall, opposite), 1)
    assert.equal(hallOcclusion(opposite, wall), 1)
    assert.equal(hallOcclusion([2 * sign, 1.4, 3], [3 * sign, 1, -3]), 0)
    assert.equal(hallOcclusion([4.28 * sign, 1.65, -3], opposite), 0)
    assert.equal(hallOcclusion([6 * sign, 6.1, 3], [6 * sign, 6.1, -3]), 0)
    for (const z of [-6, 0, 6]) {
      const along = (x) => hallOcclusion([x * sign, 2, z + 2], [x * sign, 1, z - 2])
      assert.equal(along(4.79), 1)
      assert.ok(along(4.39) > 0 && along(4.39) < 1)
      assert.equal(along(4.15), 0)
    }
  }
  assert.equal(hallOcclusion([0, 2, 0], [0, 2, 0]), 0)
})

test('Hall occlusion follows both fixed and moving sources, releases filters and stays out of the crypt', () => {
  const { ctx, stage, camera, filters } = fixture()
  camera.position.set(6, 1.4, 3)
  stage.frame(camera, [6, 1.4, -3])
  stage.route()
  const pin = stage.route([8, 1.4, -3])
  assert.deepEqual(
    filters.map((f) => f.frequency.value),
    [820, 820],
  )
  ctx.currentTime = 0.1
  stage.frame(camera, [6, 1.4, 1])
  assert.deepEqual(
    filters.map((f) => f.frequency.value),
    [11400, 820],
  )
  camera.position.set(6, 1.4, -2)
  ctx.currentTime = 0.2
  stage.frame(camera, [6, 1.4, 1])
  assert.deepEqual(
    filters.map((f) => f.frequency.value),
    [820, 11400],
  )
  stage.release(pin)
  assert.ok(filters[1].closed)
  stage.flush()
  assert.ok(filters.every((f) => f.closed))
  stage.room('crypt')
  stage.frame(camera, [6, 1.4, 1])
  stage.route()
  assert.equal(filters.length, 2)
})

const resident = (rig, seed = '13749291856482733645') => ({
  genome: { rig, family: 'INF-3', seed, stability: 0.678 },
  energy: 80,
  stress: 5,
  trust: 47,
})
test('Eight anatomies produce nine short, audible responses each, with silent endpoints and matching captions', () => {
  const bank = voiceBank({ createBuffer: buffer })
  const rigs = 'biped quadruped flying floating serpentine arachnid amorphous articulated_object'.split(' ')
  const reactions = 'feed care play transfer alert hatch apparition greet rest'.split(' ')
  const signatures = new Set(),
    labels = new Set()
  for (const rig of rigs)
    for (const reaction of reactions) {
      const entity = resident(rig)
      const voice = bank(entity, reaction),
        wave = voice.getChannelData(0)
      assert.ok(voice.duration > 0.21 && voice.duration < 1.41)
      assert.ok(Math.abs(wave[0]) < 1e-8 && Math.abs(wave.at(-1)) < 1e-8)
      let power = 0,
        peak = 0
      for (const value of wave) {
        power += value * value
        peak = Math.max(peak, Math.abs(value))
      }
      assert.ok(peak <= 0.471 && Math.sqrt(power / wave.length) > 0.013)
      signatures.add(wave.slice(941, 949).join(','))
      labels.add(residentCaption(entity, reaction))
    }
  assert.equal(signatures.size, 72)
  assert.equal(labels.size, 72)
})

test('A saved genome retains its timbre across reloads. Individual seed and live needs affect the call', () => {
  const bank = voiceBank({ createBuffer: buffer }),
    entity = resident('biped')
  const original = bank(entity, 'play')
  const restored = JSON.parse(JSON.stringify(entity))
  assert.equal(bank(restored, 'play'), original)
  const pcm = (e) => bank(e, 'play').getChannelData(0)
  assert.deepEqual(voiceBank({ createBuffer: buffer })(restored, 'play').getChannelData(0), pcm(entity))
  assert.notDeepEqual(pcm(entity), pcm(resident('biped', '13749291856482733646')))
  for (const [key, value] of [
    ['stress', 95],
    ['energy', 0],
    ['trust', 90],
  ])
    assert.notDeepEqual(pcm({ ...entity, [key]: value }), pcm(entity))
  assert.deepEqual(entity, restored)
  assert.equal(bank(null), null)
  assert.equal(bank(resident('constructor')), null)
  assert.equal(bank(entity, 'toString'), null)
  assert.equal(residentCaption(entity, 'unknown'), '')
  assert.equal(residentVoice(entity, 'alert'), false)
  assert.equal(impact('wood'), false)
})

test('Six materials respond to the strength of the contact and bound their layers', () => {
  const profiles = new Set()
  for (const material of ['stone', 'glass', 'metal', 'wood', 'water', 'seal']) {
    const layers = (strength) => {
      const calls = []
      const write = (...args) => calls.push(args)
      strike(material, strength, write, write)
      return calls
    }
    assert.ok(acceptsImpact(material, 1))
    const hard = layers(1),
      soft = layers(0.12)
    assert.ok(hard.length <= 6 && hard.every((layer) => layer.every(Number.isFinite)))
    assert.ok(soft.every((layer, i) => layer[4] < hard[i][4]))
    assert.deepEqual(hard, layers(100))
    profiles.add(JSON.stringify(hard))
  }
  assert.equal(profiles.size, 6)
  assert.ok(!acceptsImpact('constructor', 1))
  assert.ok(!acceptsImpact('metal', NaN) && !acceptsImpact('glass', 0))
})

test('A curved pane tracks damage for a stationary listener, including live pins and muted glass', () => {
  const { ctx, stage, camera, filters } = fixture()
  camera.position.set(0, 1.33, 4.3)
  stage.room('gallery')
  const glass = { bands: [0, 0, 0], elapsed: 2 }
  const panes = [null, glass, null]
  const frame = () => {
    ctx.currentTime += 0.1
    stage.frame(camera, [0, 1.33, 0.16], panes)
  }
  frame()
  stage.route()
  const pin = stage.route([0, 2.85, 0])
  stage.route([0, 1.6, 2.1])
  assert.equal(filters.length, 6)
  assert.equal(filters[0].frequency.value, 2680)
  assert.equal(filters[1].type, 'peaking')
  assert.equal(filters[1].gain.value, 3.8)
  assert.equal(filters[4].frequency.value, 11400)
  glass.bands = [1, 1, 1]
  frame()
  for (const i of [0, 2, 4]) assert.equal(filters[i].frequency.value, 11400)
  assert.equal(filters[1].gain.value, 0)
  glass.bands = [0, 1, 1]
  frame()
  assert.ok(filters[0].frequency.value < 3700)
  assert.equal(filters[2].frequency.value, 11400)
  glass.bands = [0, 0, 0]
  frame()
  assert.equal(filters[0].frequency.value, 2680)
  const writes = filters[1].gain.writes
  frame()
  assert.equal(filters[1].gain.writes, writes)
  stage.release(pin)
  assert.ok(filters[2].closed && filters[3].closed)
  stage.flush()
  assert.ok(filters.every((f) => f.closed))
})
