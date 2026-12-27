import { impressions, winding } from './src/belfry-seal.js'
import { signs, sign } from './src/gift-seals.js'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import test from 'node:test'
import { choice, keys, lockReason, lookup, practice, summary, performers } from './src/chime-score.js'
import { castMetal } from './src/chime-sound.js'
const { rules, rigs, cast, path } = JSON.parse(
  execFileSync(
    process.env.PYTHON || 'python',
    [
      '-B',
      '-c',
      `
import json
from server import recital,manifest
from world import World
from test_carillon import stage,start,LINES
w=World(enabled_packs=sorted(manifest()))
cast=[]
for j,key in enumerate(sorted(recital.rigs())):
    n=j%4
    token=recital.open_score(w,None,key,n,0,False)
    view=recital.view(w)
    cast.append([key,n,view["model"],view["powers"]])
    recital.act(w,token,0,"close")
w=stage()
token=start(w)
path=[]
for i,move in enumerate(LINES[0]):
    before=recital.view(w)
    recital.act(w,token,i,move)
    path.append([before,move,recital.view(w)])
print(json.dumps(dict(rules=recital.rules(),rigs=recital.rigs(),cast=cast,path=path)))
`,
    ],
    { maxBuffer: 2 ** 21 },
  ),
)
test('Every name in the register has a distinct copperplate, including hidden schools', () => {
  assert.deepEqual(Object.keys(signs).sort(), Object.keys(rules.effects).sort())
  assert.equal(new Set(Object.values(signs)).size, 105)
  for (const [id, d] of Object.entries(signs)) {
    assert.match(d, /^M[- 0-9.,MLQTCHVZS]+$/)
    const ink = rules.schools[id.split('-')[1]].color
    assert.match(ink, /^#[a-f0-9]{6}$/i)
    assert.ok(sign(id, ink).includes(`stroke="${ink}"`))
  }
  assert.equal(sign('invalid', '#aaa'), '')
})
test('A capped passive leaves a faint mark while a breath, a light or a ward lights the seal', () => {
  const keys = ['ABL-INF-1', 'ABL-INF-3', 'ABL-INF-4']
  const empty = { fire: [0, 0, 0], ward: [0, 0, 0], breath: 0 }
  const passive = { ...empty, code: keys[1] }
  const pulses = [
    { ...empty, code: keys[0], breath: 1 },
    passive,
    { ...empty, code: keys[2], ward: [1, 0, 0] },
  ]
  assert.deepEqual(
    impressions(keys, pulses).map((v) => [v.index, v.lit]),
    [
      [0, true],
      [1, false],
      [2, true],
    ],
  )
  assert.deepEqual(impressions(keys, []), [])
  assert.deepEqual(impressions(keys, [{ ...passive, fire: [0, 2, 0] }]), [
    { index: 1, code: keys[1], lit: true },
  ])
  assert.equal(new Set(Object.keys(signs).map(winding)).size, 105)
})
test('The preferred available performer survives UUID sorting, filters and a laurel', () => {
  const state = {
    entities: {
      a: { genome: { family: 'INF-4' } },
      b: { genome: { family: 'INF-3' } },
      c: { genome: { family: 'ARA-101' }, rehearsal: 'Closed carillon' },
    },
  }
  for (const list of [
    ['a', 'c', 'b'],
    ['c', 'a', 'b'],
    ['b', 'c', 'a'],
  ])
    assert.deepEqual(performers(state, list), ['b', 'a', 'c'])
  assert.deepEqual(performers(state, ['c', 'a']), ['a', 'c'])
  state.laurels = { b: [{ stage: 0 }] }
  assert.deepEqual(performers(state, ['c', 'b', 'a']), ['a', 'b', 'c'])
})
test('The projections show the same anatomy and powers as the signed game for all 358 residents', () => {
  assert.equal(cast.length, 358)
  for (const [id, n, model, powers] of cast) {
    const preview = practice(rules, rigs, id, n)
    assert.deepEqual(preview, { ...model, powers })
  }
})
test('105 ability cards find a matching profile. A hidden school cannot be previewed', () => {
  const roster = Object.keys(rigs)
  const codes = Object.keys(rules.effects)
  assert.equal(codes.length, 105)
  for (const id of codes) {
    const { family, study } = lookup(rules, roster, id)
    assert.ok(practice(rules, rigs, family, study).powers.includes(id))
    const blocked = roster.filter((k) => rules.schoolsById[k] !== id.split('-')[1])
    assert.equal(lookup(rules, blocked, id), null)
  }
})
test('UI uses the exact six signed forecasts. Exhaustion and the final beat disable the corresponding choices', () => {
  for (const [before, move, after] of path) {
    assert.deepEqual(choice(before, move % 3, Math.floor(move / 3)), after.result)
    assert.ok(summary(after, rules).includes(rules.bells[before.waves[before.moves.length][0]]))
    if (before.air < 2) assert.equal(choice(before, 1, 2), null)
  }
  assert.ok(path[5][2].won)
  assert.equal(choice(path[5][2], 2, 0), null)
  assert.equal(keys('Digit3'), 'chime-target:2')
  assert.equal(keys('Digit0'), null)
  assert.equal(keys('KeyG'), 'chime-stroke:1')
  assert.equal(keys('KeyE'), 'chime-play')
  assert.match(lockReason(null, { cooldown: 2 }, false), /2 h/)
  assert.match(lockReason({ blocked: 'Closed carillon' }, null, false), /habitat/)
})
test('Each combination of stroke, wave and bell schedules a bounded metallic impact on the correct side', () => {
  const patterns = new Set()
  for (let m = 0; m < 9; m++)
    for (let hit = 0; hit < 3; hit++)
      for (const motion of [true, false]) {
        const taps = [],
          air = []
        castMetal(
          (...v) => taps.push(v),
          (...v) => air.push(v),
          m,
          hit,
          2,
          true,
          m % 2,
          motion,
        )
        for (const [delay, span, a, b, v, ramp, pan] of [...taps, ...air]) {
          assert.ok(delay >= 0 && delay + span < 2 && span > ramp && a > 0 && b > 0 && v <= 0.25 && v > 0)
          assert.ok(Math.abs(pan) < 0.7)
        }
        assert.equal(Math.sign(taps[0][6]), (m % 3) - 1)
        assert.equal(Math.sign(taps.at(-1)[6]), hit - 1)
        patterns.add(
          taps
            .slice(0, 5)
            .map((v) => v[3])
            .join(','),
        )
      }
  assert.equal(patterns.size, 3)
})
