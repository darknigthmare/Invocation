import * as T from 'three'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createCreature } from './src/creatures.js'
import { lookupBody } from './src/bestiary.js'
import { checkVoices } from './voice-check.mjs'
const catalog = JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url)))

export function repertoire(species, skeleton, n) {
  const family = catalog.filter(({ id, rig }) => rig === skeleton && Object.hasOwn(species, id))
  assert.equal(family.length, n)
  assert.equal(Object.keys(species).length, n)
  const names = new Set()
  for (const { id, rig } of family) {
    const body = lookupBody(id, rig)
    assert.equal(body.kind, species[id][0])
    assert.equal(lookupBody(id, 'unlisted'), null)
    names.add(body.kind)
  }
  assert.equal(names.size, n)
  checkVoices(family)
  return family
}

// Resolve both old mutations and fully ornamented forms, including the
// portrait → gallery → distant → portrait round trip. Inspect every index on
// the coarsest levels to catch lost attributes, broken tips and NaN normals.
export function variation(species, skeleton, profiles, verify) {
  const camera = new T.PerspectiveCamera(42, 1.3, 0.01, 40)
  camera.position.set(0, 1.4, 4)
  camera.updateMatrixWorld()
  const charts = new Set(),
    shapes = new Set()
  let meshes = 0,
    triangles = 0,
    poses = 0
  for (const [id, [kind]] of Object.entries(species)) {
    const forms = []
    for (const [eyes, arms, legs, head, tail, scale_percent] of profiles) {
      const anatomy = { eyes, arms, legs, head, tail, scale_percent }
      const actor = createCreature(skeleton, 42, anatomy, id)
      const levels = []
      const key = id + ' ' + scale_percent + '%'
      for (const [k, n] of Object.entries({
        arms,
        legs,
        head: 1,
        eyes,
        mouth: 1,
        tail: Number(tail !== 'none'),
      }))
        assert.equal(actor.sockets[k].length, n, key + ' ' + k)
      for (const [room, q, action] of [
        [null, 1, 'idle'],
        ['gallery', 0.75, 'playing'],
        ['hall', 0.55, 'feeding'],
        [null, 1, 'friendly'],
      ]) {
        actor.enclose(room)
        actor.update(0.516 + levels.length * 0.419, 0.28, action)
        actor.detail(camera, q, q === 1)
        actor.group.updateMatrixWorld(true)
        let calls = 0,
          total = 0
        actor.group.traverseVisible((m) => {
          if (!m.isMesh || !m.material.depthWrite) return
          const geo = m.geometry
          calls++
          total += geo.index.count / 3
          assert.ok(m.matrixWorld.elements.every(Number.isFinite), key)
          if (m.morphTargetInfluences) assert.ok(m.morphTargetInfluences.every(Number.isFinite), key)
          if (q === 0.55) {
            const { position, uv, normal } = geo.attributes
            const count = position.count
            if (m.material.defines?.SPECIES_INK && uv)
              for (let i = 0; i < uv.count; i++) charts.add(Math.floor((uv.getX(i) + 0.35) * 0.5))
            for (const attr of [normal, position, ...(geo.morphAttributes.position ?? [])]) {
              if (!attr) continue
              assert.equal(attr.count, count, key)
              const a = attr.array
              for (let i = 0; i < a.length; i++)
                if (!Number.isFinite(a[i])) assert.fail(key + ' ' + attr.name)
            }
            for (const idx of geo.index.array) if (idx >= count) assert.fail(key + ' index ' + idx)
          }
        })
        meshes = Math.max(meshes, calls)
        triangles = Math.max(triangles, total)
        levels.push(total)
        poses++
      }
      assert.ok(levels[2] < levels[1] && levels[1] < levels[0], key + ' ' + levels)
      assert.equal(levels[0], levels[3], key)
      forms.push(levels[0])
      verify?.(actor, anatomy, id, kind)
      actor.dispose()
    }
    shapes.add(forms.join('/'))
  }
  assert.equal(shapes.size, Object.keys(species).length)
  return { meshes, triangles, charts, poses }
}
