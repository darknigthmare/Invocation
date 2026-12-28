import * as T from 'three'

// Batches belong to the sector, while shapes and finishes belong to the
// room. Discarding a sector releases its instance buffers, not the shared
// objects used by the next sector. A cell can also supply a unique mesh.
export function sectors(plane = null) {
  const root = new T.Group()
  root.name = 'Détails de proximité'
  const shapes = new Map(),
    finishes = new Map(),
    zones = []
  const scratch = new T.Object3D(),
    colour = new T.Color()
  const envelope = new T.Box3(),
    eye = new T.Vector3(),
    clip = new T.Matrix4(),
    frustum = new T.Frustum()
  function shape(key, build) {
    if (!shapes.has(key)) shapes.set(key, build())
    return shapes.get(key)
  }
  function finish(key, build) {
    if (!finishes.has(key)) finishes.set(key, build())
    return finishes.get(key)
  }
  function zone(lower, upper, range, build) {
    const bounds = new T.Box3(new T.Vector3(...lower), new T.Vector3(...upper))
    zones.push({ bounds, range, build, level: 0 })
  }
  function clear(cell) {
    if (!cell.level) return
    cell.batch.removeFromParent()
    for (const child of cell.batch.children) {
      if (child.isInstancedMesh) child.dispose()
      if (child.userData.ownGeometry) child.geometry.dispose()
    }
    cell.batch = null
    cell.level = 0
  }
  function assemble(cell, level) {
    clear(cell)
    const batch = new T.Group(),
      parts = new Map()
    const model = (geo, surface) => {
      const m = new T.Mesh(geo, surface)
      m.receiveShadow = true
      m.userData.ownGeometry = true
      batch.add(m)
      return m
    }
    function place(geo, material, tint, x, y, z, w, h, d, rotation) {
      const key = geo.uuid + material.uuid
      if (!parts.has(key)) parts.set(key, { geo, material, items: [] })
      scratch.position.set(x, y, z)
      scratch.scale.set(w, h, d)
      if (rotation?.isQuaternion) scratch.quaternion.copy(rotation)
      else if (rotation) scratch.rotation.set(...rotation)
      else scratch.rotation.set(0, 0, 0)
      scratch.updateMatrix()
      parts.get(key).items.push([scratch.matrix.clone(), colour.set(tint).clone()])
    }
    cell.build({ shape, finish, model, place, level })
    cell.count = batch.children.length
    for (const { geo, material, items } of parts.values()) {
      const mesh = new T.InstancedMesh(geo, material, items.length)
      for (let i = 0; i < items.length; ++i) {
        mesh.setMatrixAt(i, items[i][0])
        mesh.setColorAt(i, items[i][1])
      }
      mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      cell.count += items.length
      batch.add(mesh)
    }
    cell.batch = batch
    cell.level = level
    root.add(batch)
  }
  let frame = 0
  function visit(scene, view, options, q) {
    view.updateWorldMatrix(true, false)
    eye.setFromMatrixPosition(view.matrixWorld)
    clip.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse)
    frustum.setFromProjectionMatrix(clip)
    const reflect = plane !== null && eye.y > plane && q >= 1 && options.reflections !== false
    ++frame
    let visible = 0,
      resident = 0,
      objects = 0,
      high = 0
    for (const cell of zones) {
      envelope.copy(cell.bounds).expandByScalar(0.26)
      const distance = cell.bounds.distanceToPoint(eye)
      let needed = frustum.intersectsBox(envelope)
      if (!needed && reflect) {
        const y = envelope.min.y
        envelope.min.y = 2 * plane - envelope.max.y
        envelope.max.y = 2 * plane - y
        needed = frustum.intersectsBox(envelope)
      }
      const full = options.meshLOD === false || options.capture
      const range = full ? Infinity : cell.range * Math.min(1.13, 0.53 + 0.47 * q)
      if (needed && distance <= range * (cell.level ? 1.08 : 1)) {
        const highDetail = full || (q >= 0.75 && distance < range * (cell.level === 2 ? 0.55 : 0.46))
        const next = highDetail ? 2 : 1
        if (cell.level !== next) assemble(cell, next)
        cell.last = frame
        cell.batch.visible = true
        objects += cell.count
        ++visible
        if (highDetail) ++high
      } else if (cell.level) {
        cell.batch.visible = false
        // A brief look behind should reuse the same buffers on return.
        if (frame - cell.last > 65 || distance > range * 1.52) clear(cell)
      }
      if (cell.level) ++resident
    }
    if (visible) scene.add(root)
    return { visible, resident, high, objects, total: zones.length }
  }
  function restore() {
    root.removeFromParent()
  }
  function dispose() {
    restore()
    for (const cell of zones) clear(cell)
    for (const shape of shapes.values()) shape.dispose()
    for (const finish of finishes.values()) finish.dispose()
    finishes.clear()
    shapes.clear()
  }
  return { zone, visit, restore, dispose }
}
