import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Group, Vector3 } from 'three'
import { createStage, listenerPose, roomImpulse, roomProfile, airMotion } from './src/acoustics.js'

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
