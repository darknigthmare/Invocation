import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3, Quaternion } from 'three'
import { production } from '../unreal/Tools/guardian_mesh.mjs'
import { eyeSurface, pulsePose, sculpture } from './src/current-sculpt.js'
import { evaluatePose } from './guardian-audit.mjs'

// Read the binary contract itself. A wrong offset, a swapped primitive or a
// missing inverse bind transform must fail independently of the exporter.
function read(bytes) {
  const words = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const word = (i) => words.getUint32(i, true)
  assert.equal(word(0), 0x46546c67)
  assert.equal(word(4), 2)
  assert.equal(word(8), bytes.length)
  assert.equal(word(16), 0x4e4f534a)
  const after = 20 + word(12)
  const doc = JSON.parse(new TextDecoder().decode(bytes.subarray(20, after)))
  assert.equal(word(after), doc.buffers[0].byteLength)
  assert.equal(word(after + 4), 0x004e4942)
  const data = (index) => {
    const a = doc.accessors[index],
      v = doc.bufferViews[a.bufferView]
    const Type = { 5121: Uint8Array, 5123: Uint16Array, 5126: Float32Array }[a.componentType]
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type]
    assert.equal(a.count * width * Type.BYTES_PER_ELEMENT, v.byteLength)
    assert.equal(v.byteOffset % 4, 0)
    return new Type(bytes.buffer, bytes.byteOffset + after + 8 + v.byteOffset, a.count * width)
  }
  return { doc, data }
}

function track(doc, clip, data) {
  const frames = data(clip.samplers[0].input)
  assert.equal(frames.length, clip.name === 'Veille' ? 481 : 121)
  const curves = clip.channels.map(({ target, sampler }) => {
    const { input, output, interpolation } = clip.samplers[sampler]
    assert.equal(interpolation, 'LINEAR')
    assert.deepEqual(data(input), frames)
    const points = data(output)
    return { ...target, points, stride: points.length / frames.length }
  })
  const bind = data(doc.skins[0].inverseBindMatrices)
  function sample(frame) {
    assert.ok(Math.abs(frames[frame] - frame / 60) < 1e-6)
    const nodes = doc.nodes.map(({ translation = [0, 0, 0] }) => ({
      translation,
      scale: [1, 1, 1],
      rotation: [0, 0, 0, 1],
    }))
    for (const { node, path, points, stride } of curves)
      nodes[node][path] = points.subarray(frame * stride, (frame + 1) * stride)
    const worlds = []
    function apply(id, parent) {
      const { scale, rotation, translation } = nodes[id]
      const local = new Matrix4().compose(
        new Vector3().fromArray(translation),
        new Quaternion().fromArray(rotation),
        new Vector3().fromArray(scale),
      )
      const matrix = parent.clone().multiply(local)
      worlds[id] = matrix
      for (const child of doc.nodes[id].children || []) apply(child, matrix)
    }
    const skin = doc.skins[0]
    apply(skin.skeleton, new Matrix4())
    const matrices = skin.joints.map((id, j) => worlds[id].multiply(new Matrix4().fromArray(bind, j * 16)))
    return { matrices, weights: nodes[4].weights }
  }
  return { frames, sample }
}

test('Both takes animate the mantle, fin seams and corneas to web coordinates in metres', (t) => {
  const step = Number(process.env.NACRE_GLTF_STEP || 60)
  assert.ok(Number.isInteger(step) && step >= 1 && step <= 60)
  let count = 0,
    error = 0
  for (const warm of [true, false])
    for (const reduced of [true, false]) {
      const { doc, data } = read(production(warm, reduced))
      assert.deepEqual(
        doc.animations.map((a) => a.name),
        ['Veille', 'Appel'],
      )
      assert.equal(doc.meshes.length, 1)
      assert.equal(doc.skins.length, 1)
      assert.equal(doc.nodes[4].skin, 0)
      assert.equal(doc.nodes[4].mesh, 0)
      assert.deepEqual(doc.skins[0].joints, [0, 1, 2, 3])
      const parts = [...sculpture(warm, reduced), eyeSurface(warm, -1, reduced), eyeSurface(warm, 1, reduced)]
      const model = doc.meshes[0]
      assert.deepEqual(model.weights, Array(6).fill(0.5))
      assert.equal(model.primitives.length, parts.length)
      const decoded = model.primitives.map(({ attributes, indices, targets }, n) => {
        const { POSITION, NORMAL, TEXCOORD_0, JOINTS_0, WEIGHTS_0 } = attributes
        assert.equal(doc.accessors[WEIGHTS_0].normalized, true)
        const part = parts[n]
        const base = data(POSITION),
          normals = data(NORMAL),
          bones = data(JOINTS_0),
          weight = data(WEIGHTS_0)
        assert.deepEqual(data(indices), part.index)
        assert.deepEqual(data(TEXCOORD_0), part.uv)
        assert.equal(base.length, part.pos.length)
        assert.equal(targets.length, 6)
        const deltas = targets.map((target) => data(target.POSITION))
        const eye = n > 2 ? { warm, side: n === 3 ? -1 : 1 } : null
        for (let j = 0, i = 0; j < base.length; j += 3, i += 4) {
          assert.ok(Math.abs(Math.hypot(normals[j], normals[j + 1], normals[j + 2]) - 1) < 1e-5)
          assert.equal(weight[i], 255)
          assert.equal(weight[i + 1] + weight[i + 2] + weight[i + 3], 0)
          assert.equal(bones[i], n < 3 ? 1 : n - 1)
        }
        return { base, part, deltas, bone: bones[0], eye }
      })
      for (const clip of doc.animations) {
        const { sample, frames } = track(doc, clip, data)
        // Always check the greeting at its peak and both ends of a take.
        const indices = new Set([0, 30, frames.length - 1])
        for (let f = 0; f < frames.length; f += step) indices.add(f)
        const point = new Vector3()
        for (const f of indices) {
          const { matrices, weights } = sample(f)
          const pose = pulsePose(warm, f / 60, clip.name === 'Appel' ? Math.max(0, 1 - f / 60) : 0)
          for (const { base, part, deltas, bone, eye } of decoded) {
            evaluatePose(part, pose, eye, (i, x, y, z) => {
              point.fromArray(base, i)
              for (let k = 0; k < 6; k++) {
                const d = deltas[k],
                  v = weights[k]
                point.x += d[i] * v
                point.y += d[i + 1] * v
                point.z += d[i + 2] * v
              }
              point.applyMatrix4(matrices[bone])
              error = Math.max(
                error,
                Math.abs(point.x - 0.1 * x),
                Math.abs(point.y - 0.1 * y),
                Math.abs(point.z - 0.1 * z),
              )
              count++
            })
          }
        }
      }
    }
  t.diagnostic(`${count} positions · worst coordinate error ${error * 1000} mm`)
  assert.ok(error < 5e-8)
})
