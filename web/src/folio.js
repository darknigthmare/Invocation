// The by-product table comes from the same world data as an actual harvest.
// A hidden card must never stay selected in either the UI or the save.
export function selection({ creatures, byproducts }, active, rig, form, masked = []) {
  const available = creatures.filter((row) => active.includes(row.pack) && !masked.includes(row.id))
  if (!available.length) return { rows: [], total: 0, index: 0, resource: '' }
  const yieldOf = (row) => byproducts[rig[row.id]]
  const counts = new Map()
  for (const row of available) {
    const id = yieldOf(row)
    counts.set(id, 1 + (counts.get(id) || 0))
  }
  const resource = counts.has(form.yieldId) ? form.yieldId : ''
  const rows = resource ? available.filter((row) => yieldOf(row) === resource) : available
  const index = Math.max(
    0,
    rows.findIndex((row) => row.id === (form.folio || form.archetype)),
  )
  const row = rows[index]
  return { rows, index, row, resource, ingredient: yieldOf(row), counts, total: available.length }
}
export function keepPage(game) {
  const { row, resource } = selection(
    game.catalog,
    game.active,
    game.rig,
    game.form,
    game.state?.masked_families,
  )
  game.form.folio = row?.id || ''
  game.form.yieldId = resource
}

// Use the native change path so a pad, a horizontal swipe and a select box
// share the exact same filtering, wrapping, focus and autosave behaviour.
export function turnPage(root, field, direction) {
  const el = root?.querySelector(`.folio select[data-field="${field}"]`)
  if (!el || el.disabled || !el.options.length) return false
  el.selectedIndex = (el.selectedIndex + el.options.length + direction) % el.options.length
  el.dispatchEvent(new Event('change', { bubbles: true }))
  return true
}
export function bindPaging(panel) {
  let drag
  panel.addEventListener('pointerdown', (e) => {
    drag = null
    const card = e.target.closest('.folio-card')
    if (!card || e.pointerType === 'mouse' || !e.isPrimary || e.target.closest('button')) return
    drag = { card, x: e.clientX, y: e.clientY, id: e.pointerId }
    card.setPointerCapture(e.pointerId)
  })
  panel.addEventListener('pointercancel', () => {
    drag = null
  })
  panel.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const { card, x, y } = drag
    drag = null
    const dx = e.clientX - x
    if (!card.isConnected || Math.abs(dx) < 42 || Math.abs(dx) < 1.5 * Math.abs(e.clientY - y)) return
    turnPage(panel, 'folio', dx < 0 ? 1 : -1)
  })
}
