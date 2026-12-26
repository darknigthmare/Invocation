import { btn, icon, ib } from './ui.js'

const motifs = ['Orbit', 'Flame', 'Snowflake']
const symbols = ['I', 'II', 'III']

// Mechanical locks rotate in eighths of a turn. Only the last shard is sealed.
// Cancelling always leaves the shard and its reward intact.
export function createLock(theme) {
  const starts = { void: [6, 1, 7], inferno: [2, 7, 5], frost: [5, 6, 2] }
  const turns = [...starts[theme]]
  let active = 0
  function rotate(value) {
    const i = Number(value)
    if (i === -1 || i === 1) turns[active] += i
  }
  function select(index) {
    active = index
  }
  function assist() {
    turns.fill(0)
  }
  const aligned = (i) => turns[i] % 8 === 0
  function template() {
    const rings = turns
      .map(
        (
          angle,
          i,
        ) => `<div class="wheel ${aligned(i) ? 'aligned' : ''} ${active === i ? 'turning' : ''}" style="--level:${i};--angle:${angle * 45}deg">
      <div class="rune">${symbols[i]}</div></div>`,
      )
      .join('')
    const actions = turns
      .map((_, i) => btn('ring:' + i, icon(motifs[i]) + symbols[i], i === active ? 'active' : ''))
      .join('')
    return `<div class="astrolabe ${theme}"><p>Alignez les trois chiffres sur la pointe dorée, en haut du cadran.</p>
    <div class="dial"><i></i>${rings}${icon('Gem')}</div>
    <div class="rotation">${ib('turn:-1', 'ArrowLeft', 'Tourner à gauche')}<div class="glyphs">${actions}</div>${ib('turn:1', 'ArrowRight', 'Tourner à droite')}</div>
    ${btn('unlock', 'Libérer l’éclat', 'primary', !turns.every((_, i) => aligned(i)))}
    ${btn('align', 'Alignement assisté', 'tool')}</div>`
  }
  return { select, rotate, assist, template, solved: () => turns.every((_, i) => aligned(i)) }
}
