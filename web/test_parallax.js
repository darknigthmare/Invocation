import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import * as T from 'three'
import { evidence } from './src/parallax-relics.js'
import { lensNoise } from './src/parallax-sound.js'
import {
  gesture,
  notch,
  projected,
  bearingText,
  joinable,
  revealed,
  spot,
  targetRadius,
} from './src/parallax-rules.js'

const { signals, visitors, samples } = JSON.parse(
  execFileSync(
    'python',
    [
      '-B',
      '-c',
      `
import json
from itertools import product
from observatory import rules, offset, move, reception
s=rules()
samples=[]
for i in range(len(s["signals"])):
    for w in product(range(12),range(-3,4),range(8)):
        a,b,c=offset(w,i)
        moved=move(w,i,[a,b,0])
        delta=offset(moved,i)
        samples.append([i,w,[a,b,c],moved,delta,reception(*delta)])
print(json.dumps(dict(**s,samples=samples)))
`,
    ],
    { cwd: new URL('../prototype/', import.meta.url), encoding: 'utf8', maxBuffer: 2 ** 21 },
  ),
)

test('8,064 wheel predictions agree with the signed simulation including every coupling', () => {
  let count = 0
  for (const [k, wheels, needle, expected, offset, strength] of samples) {
    const { drift } = signals[k]
    const db = { wheels, needle }
    const [dx, dy] = needle
    const read = projected(db, drift, [dx, dy, 0])
    assert.deepEqual(read, { wheels: expected, needle: offset, strength })
    const clear = projected(read, drift, offset)
    assert.equal(clear.strength, 100)
    assert.deepEqual(clear.needle, [0, 0, 0])
    assert.equal(bearingText(clear.needle), 'Trois repères alignés')
    assert.ok(Math.hypot(...spot(dx, dy)) <= targetRadius + 1e-8)
    count++
  }
  assert.equal(count, 8064)
})

test('Notch rounding, height stops, large arcs, off-centre grips and cancellation', () => {
  const units = targetRadius / 6
  for (let x = -6; x <= 6; x++)
    for (let y = -6; y <= 6; y++) {
      const grip = gesture([0.141, -0.081])
      const dragged = gesture([0.141 + x * units, -0.081 + y * units], grip)
      assert.deepEqual(dragged.steps, [x, y, 0])
    }
  for (const [y, d] of [
    [3, 1],
    [-3, -1],
  ])
    assert.equal(notch([0, d, 0], y), null)
  assert.deepEqual(notch([1, -3, 1], -2), [1, -1, 1])
  assert.equal(gesture([2.5, 2.4]), null)
  assert.equal(gesture([0, 0], gesture([1.711, 0])).cancelled, true)
  for (const a of [-3.1, -0.16, 0, 1.12, 3.14]) {
    for (let i = -4; i <= 4; i++) {
      const point = (j) => [
        1.711 * Math.cos(a - (j * i * Math.PI) / 32),
        1.711 * Math.sin(a - (j * i * Math.PI) / 32),
      ]
      let n = gesture(point(0))
      for (let j = 1; j <= 8; j++) n = gesture(point(j), n)
      assert.equal(n.steps[2], i)
    }
  }
})
test('Twelve castings have separate geometry, stable extents and a distinct emissive inlay', () => {
  const roots = new Set(),
    hues = new Set()
  for (let k = 0; k < 12; k++) {
    const model = evidence(k)
    const [metal, gem] = model.children
    assert.equal(model.children.length, 2)
    assert.ok(metal.castShadow && !gem.castShadow)
    const extent = new T.Box3().setFromObject(model)
    const size = extent.getSize(new T.Vector3())
    assert.ok(size.length() > 1 && size.length() < 3.2)
    roots.add(
      [
        metal.geometry.attributes.position.count,
        gem.geometry.attributes.position.count,
        ...size.toArray(),
      ].join(),
    )
    hues.add(gem.material.emissive.getHex())
    for (const child of model.children) {
      assert.ok(child.geometry.attributes.normal.array.every(Number.isFinite))
      child.geometry.dispose()
      child.material.dispose()
    }
  }
  assert.equal(roots.size, 12)
  assert.equal(hues.size, 12)
})
test('All fourteen invitations require the recipe, visibility, correct order and an unused crossing', () => {
  const db = { rank: 7, relics: signals.map((_, k) => k), slate: [], crossings: {} }
  for (const [f, v] of Object.entries(visitors)) {
    db.slate = v.recipe
    assert.ok(joinable(db, v, f))
    assert.ok(!joinable({ ...db, relics: [] }, v, f))
    assert.ok(!joinable({ ...db, crossings: { [f]: 'e1' } }, v, f))
    if (v.rank > 0) assert.ok(!joinable({ ...db, rank: v.rank - 1 }, v, f))
    if (v.recipe.length > 1) assert.ok(!joinable({ ...db, slate: [...v.recipe].reverse() }, v, f))
  }
  const counts = Array.from({ length: 8 }, (_, rank) => revealed({ ...db, rank }, { visitors }).length)
  assert.deepEqual(counts, [2, 4, 6, 8, 10, 12, 13, 14])
})
test('Glass and brass are short, pan with the lens and have bounded voice counts', () => {
  for (const event of ['seek', 'turn', 'capture', 'stamp', 'undo']) {
    for (const level of [6, 64, 100]) {
      const notes = []
      const voice = (...args) => notes.push(args)
      lensNoise(voice, voice, event, 0.35, level, 6)
      assert.ok(notes.length > 1 && notes.length <= 24)
      for (const [t, length, start, end, amp, rise, pan] of notes) {
        assert.ok(t >= 0 && t + length < 1)
        assert.ok(
          start > 0 && end > 0 && rise > 0 && rise < length && amp > 0 && amp < 0.21 && Math.abs(pan) < 1,
        )
      }
    }
  }
})
