import * as T from 'three'

// Record only the chart boundaries before merging. Keeping source geometry
// references here would retain the entire set of construction meshes.
const charts = new WeakMap()
const residents = new WeakMap()

export function registerPanel(geometry, width, height) {
  charts.set(geometry, [{ width, height, first: 0, start: 0, count: geometry.index.count }])
}

// A sphere and a tube run in the opposite direction to Three's torus.
// Preserve the two sphere poles and any end caps on closed-off tubes.
export function registerBatch(merged, parts) {
  const spans = []
  let first = 0,
    start = 0
  for (const geo of parts) {
    const type = geo.type
    const params = geo.parameters
    const count = geo.index.count
    let width = 0,
      height = 0
    if (type === 'SphereGeometry' && params.thetaLength === Math.PI && params.thetaStart === 0) {
      // Only a complete sphere has a single vertex at both poles.
      // Keep cropped domes intact, including their open lower ring.
      width = params.widthSegments
      height = params.heightSegments
    } else if (type === 'LatheGeometry') {
      // Preserve every lip, foot and return to the axis. Omit only complete
      // radial slices so a glass neck never bridges straight to the base.
      width = params.points.length - 1
      height = params.segments
    } else if (type === 'TubeGeometry') {
      width = params.radialSegments
      height = params.tubularSegments
    } else if (type === 'TorusGeometry') {
      width = params.tubularSegments
      height = params.radialSegments
    } else if (charts.has(geo)) {
      const chart = charts.get(geo)[0]
      width = chart.width
      height = chart.height
    }
    spans.push({ first, start, count: geo.userData.coarseCount ?? count, width, height, type })
    first += geo.attributes.position.count
    start += count
  }
  charts.set(merged, spans)
}

// Sample complete rows and columns. Never join separate UV islands, cut a
// surface midway through a triangle list or average a bone/paint identifier.
function decimate(geometry, level) {
  const source = geometry.index.array
  const indices = []
  const stride = level === 1 ? 1.45 : 2.55
  for (const { first, start, count, width: w, height: h, type } of charts.get(geometry)) {
    let tail = start
    if (w && h) {
      const sphere = type === 'SphereGeometry',
        torus = type === 'TorusGeometry'
      const lathe = type === 'LatheGeometry'
      const capped = lathe || count > 6 * w * h
      const cols = capped ? w : Math.min(w, Math.max(sphere ? 7 : 4, Math.round(w / stride)))
      const rows = Math.min(h, Math.max(lathe ? 9 : sphere ? 5 : torus ? 4 : 3, Math.round(h / stride)))
      for (let y = 0; y < rows; y++) {
        const upper = first + Math.round((y * h) / rows) * (w + 1)
        const lower = first + Math.round(((y + 1) * h) / rows) * (w + 1)
        for (let x = 0; x < cols; x++) {
          const left = Math.round((x * w) / cols),
            right = Math.round(((x + 1) * w) / cols)
          const a = upper + left,
            b = upper + right,
            c = lower + left,
            d = lower + right
          if (sphere) {
            if (y) indices.push(b, a, d)
            if (y + 1 < rows) indices.push(a, c, d)
          } else if (torus) indices.push(c, a, d, a, b, d)
          else indices.push(a, c, b, c, d, b)
        }
      }
      tail += Math.min(count, 6 * w * h)
    }
    for (let i = tail; i < start + count; i++) indices.push(source[i])
  }
  if (indices.length >= source.length) return geometry
  const remap = new Int32Array(geometry.attributes.position.count).fill(-1)
  const used = []
  for (let i = 0; i < indices.length; i++) {
    const vertex = indices[i]
    if (remap[vertex] < 0) remap[vertex] = used.push(vertex) - 1
    indices[i] = remap[vertex]
  }
  function compact(attr) {
    const k = attr.itemSize
    const array = new attr.array.constructor(used.length * k)
    for (let i = 0; i < used.length; i++)
      for (let j = 0; j < k; j++) array[i * k + j] = attr.array[used[i] * k + j]
    return new T.BufferAttribute(array, k, attr.normalized)
  }
  const out = new T.BufferGeometry()
  out.setIndex(indices)
  for (const [name, attr] of Object.entries(geometry.attributes)) out.setAttribute(name, compact(attr))
  for (const [name, targets] of Object.entries(geometry.morphAttributes))
    out.morphAttributes[name] = targets.map(compact)
  out.morphTargetsRelative = geometry.morphTargetsRelative
  return out
}

export function detailRig(group, size) {
  const meshes = []
  group.traverse((mesh) => {
    if (!mesh.isMesh || !charts.has(mesh.geometry)) return
    if (mesh.geometry.attributes.position.usage === T.DynamicDrawUsage) return
    meshes.push({ mesh, levels: [mesh.geometry] })
  })
  let applied = 0,
    distanceLevel = 0
  const focus = new T.Vector3(),
    eye = new T.Vector3()
  function detail(camera, quality = 1, photo = false) {
    let level = 0
    if (!photo) {
      camera.getWorldPosition(eye)
      group.updateWorldMatrix(true, false)
      focus.set(0, 1.1 * size, 0).applyMatrix4(group.matrixWorld)
      const scale = Math.max(0.65, group.matrixWorld.getMaxScaleOnAxis()) * size
      const distance = camera.isOrthographicCamera
        ? (camera.top - camera.bottom) / camera.zoom
        : (focus.distanceTo(eye) * 2) / (camera.projectionMatrix.elements[5] || 1)
      const extent = distance / scale
      // Separate thresholds for entering and leaving the two coarser levels.
      const far = distanceLevel === 2 ? 10 : 12,
        middle = distanceLevel > 0 ? 5.4 : 6.4
      distanceLevel = extent > far ? 2 : extent > middle ? 1 : 0
      level = Math.max(distanceLevel, quality <= 0.55 ? 2 : quality < 0.85 ? 1 : 0)
    }
    if (applied !== level) {
      for (const { mesh, levels } of meshes) {
        levels[level] ??= decimate(levels[0], level)
        mesh.geometry = levels[level]
      }
      applied = level
    }
    return level
  }
  residents.set(group, detail)
  function dispose() {
    residents.delete(group)
    for (const { mesh, levels } of meshes) {
      // The usual traversal will dispose the current mesh geometry once.
      for (const geo of new Set(levels)) if (geo && geo !== mesh.geometry) geo.dispose()
    }
    meshes.length = 0
  }
  return { detail, dispose }
}

export function detailCreatures(scene, camera, quality, photo = false) {
  if (!scene.visible) return
  const apply = residents.get(scene)
  if (apply) return apply(camera, quality, photo)
  for (const child of scene.children)
    if (child.children.length) detailCreatures(child, camera, quality, photo)
}
