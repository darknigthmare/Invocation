import './bequest.css'
import { game as g, read } from './game.js'
import { btn, field, icon, options } from './ui.js'

const marks = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
const seals = [
  'House',
  'Sprout',
  'Feather',
  'Eye',
  'Gem',
  'FlaskConical',
  'Shield',
  'Landmark',
  'Orbit',
  'Flame',
  'Settings',
]
const roman = (key) => Object.keys(g.catalog.chapters.modes).indexOf(key)

export function terms() {
  const f = g.form
  const mode = f.will || 'career'
  const collection = f.willPacks || 'vanilla'
  const custom =
    mode === 'custom'
      ? {
          origin: f.willOrigin || 'empty',
          kit: f.willKit || 'normal',
          period: Number(f.willPeriod || 0),
          story: f.willStory || 'career',
        }
      : null
  return { mode, collection, custom }
}

function illustration(key, line) {
  const book = g.catalog.chapters,
    story = book.stories[key]
  return `<div class="will-illustration">
    <img src="/testaments/${key}.webp" alt="">
    <div><small>${icon(seals[roman(key)])} ${book.modes[key].title} · ${marks[roman(key)]}</small>
    <h3>${story.title}</h3>
    <blockquote>« ${line ?? story.first} »</blockquote>
    <cite>${story.author}</cite></div>
  </div>`
}
const list = (table, omit = [], key = 'label') =>
  Object.entries(table)
    .filter(([id]) => !omit.includes(id))
    .map(([id, v]) => [id, v[key]])

function sheet(book, choice, collection) {
  const { mode, custom } = choice
  const path = custom ?? book.modes[mode]
  const storyKey = custom?.story || mode
  const story = book.stories[storyKey]
  const origin = book.origins[path.origin],
    kit = book.kits[path.kit]
  const adult = collection.packs.includes('DLC02') || collection.packs.includes('DLC07')
  const description = custom
    ? `<div class="will-terms">
    ${field('Lettre de départ', 'willStory', options(list(book.stories, ['creative', 'sandbox'], 'title'), custom.story))}
    ${field('Demeure', 'willOrigin', options(list(book.origins), custom.origin))}
    ${field('Réserve', 'willKit', options(list(book.kits, ['free']), custom.kit))}
    ${field(
      'Nouvelles failles',
      'willPeriod',
      options(
        book.periods.map((p) => [p.value, p.label]),
        custom.period,
      ),
    )}
  </div>`
    : ''
  const stock = kit.free
    ? `Réassort libre · ${book.supply} de chaque ingrédient`
    : kit.factor > 1
      ? 'Stocks triplés'
      : 'Stocks ordinaires'
  return `${illustration(storyKey)}
    ${description}
    <div class="will-strip">
      <span>${icon('House')} ${origin.label}</span>
      <span>${icon('Coins')} ${kit.credits - origin.cost} crédits</span>
      <span>${icon('Package')} ${stock}</span>
      ${path.period ? `<span class="will-warn">${icon('Bell')} Faille possible toutes les ${path.period} h</span>` : ''}
      ${mode === 'creative' ? `<span>${icon('Dna')} Cabinet de sculpture ouvert</span>` : ''}
    </div>
    <ol class="will-tasks">${story.tasks.map((key, i) => `<li><b>${marks[i]}</b>${book.tasks[key].label}</li>`).join('')}</ol>
    <div class="will-sign">
      <div>
        ${field('Sélection de contenu', 'willPacks', options(list(g.catalog.collections), choice.collection))}
        ${adult ? '<small class="will-warn">Cette sélection inclut des thèmes adultes.</small>' : ''}
      </div>
      ${btn('will-start', icon('Feather') + 'Signer et commencer', 'primary')}
    </div>
    ${read('auto') ? '<small class="will-notice">La signature remplace la sauvegarde automatique. Les trois emplacements manuels restent intacts.</small>' : ''}`
}

export function origins() {
  const choice = terms(),
    book = g.catalog.chapters,
    collection = g.catalog.collections[choice.collection]
  const catalog = Object.entries(book.modes)
  return `<div class="wills">
    <div class="will-index" role="group" aria-label="Modes de jeu">
    ${catalog.map(([key, row], i) => `<button data-act="will-pick:${key}" aria-pressed="${key === choice.mode}"><b>${marks[i]}</b> ${row.title}</button>`).join('')}
    </div>
    <div class="will-main">
      ${field('Mode de jeu', 'will', options(list(book.modes, [], 'title'), choice.mode))}
      ${sheet(book, choice, collection)}
    </div>
  </div>`
}

export function pendingStep(s = g.state) {
  if (!s?.journey) return null
  const p = s.journey,
    i = p.stamps.length
  const book = g.catalog.chapters,
    story = book.stories[p.story]
  const row = book.tasks[story.tasks[i]]
  return { i, story, row, ready: !!row && s.legacy.progress[i] >= row.target }
}

export function willButton(className, compact = false) {
  const step = pendingStep()
  if (!step) return ''
  const { i, row, ready, story } = step
  const text = ready ? 'Lettre à ouvrir' : compact ? 'Testament · ' + i + '/4' : row?.label || story.crest
  const next = g.state.legacy.next
  return btn(
    'open:testament',
    icon(ready ? 'Feather' : row ? 'ScrollText' : 'Crown') +
      text +
      (next
        ? `<span class="will-time ${next <= 2 ? 'will-warn' : ''}">${icon('Bell')} ${next} h</span>`
        : ''),
    className + (ready ? ' will-ready' : ''),
    false,
    'Mon testament · ' + text,
  )
}

export function testament() {
  const p = g.state.journey,
    record = g.state.legacy,
    book = g.catalog.chapters
  const { i, story, row, ready } = pendingStep()
  const kit = book.kits[p.kit]
  const coda = !row
  const list = story.tasks
    .map((id, j) => {
      const task = book.tasks[id],
        signed = j < i
      const text = `<span>${task.label}</span><b>${signed ? 'H ' + p.stamps[j] : record.progress[j] + ' / ' + task.target}</b>`
      if (signed)
        return `<li class="granted"><details><summary>${icon('Check')}${text}</summary>
      <p>« ${record.letters[j]} »</p></details></li>`
      return `<li class="${i === j ? 'next' : ''}">${icon(i === j ? 'Feather' : 'Lock')}${text}</li>`
    })
    .join('')
  return `<div class="will-main">
    ${illustration(p.story, record.letters.at(-1))}
    ${
      coda
        ? `<div class="will-prize">${icon('Crown')} ${story.crest}<small>Les quatre lettres sont ouvertes. La partie continue librement.</small></div>`
        : `<div class="will-call">
       <div><small>Chapitre ${marks[i]} · ${book.prizes[i]} crédits</small><h3>${row.label}</h3>
       <p>${ready ? 'Votre lettre vous attend. Le sceau donne droit à une seule prime.' : row.hint}</p></div>
       ${ready ? btn('will-claim:' + i, icon('Feather') + 'Ouvrir la lettre', 'primary') : btn('will-route', icon('Compass') + 'Rejoindre', 'tool')}
      </div>`
    }
    <ol class="will-log">${list}</ol>
    ${record.next ? `<div class="will-danger">${icon('Bell')} Prochaine cloche dans ${record.next} h. Une cellule alimentée et occupée peut se fissurer.</div>` : ''}
    ${
      kit.free
        ? `<div class="will-extra">
      ${p.mode === 'creative' ? btn('model-open', icon('Dna') + 'Sculpter · ' + record.shapes.length + ' / 8', 'tool') : ''}
      ${btn('will-fill', icon('Package') + 'Réassort libre', 'tool')}</div>
      <small>Complète le stock jusqu’à ${book.supply} unités par ingrédient et le solde jusqu’à ${kit.credits} crédits. Les excédents sont conservés.</small>`
        : ''
    }
  </div>`
}

// Invoke the normal navigation command for each room. This keeps local
// instruments, camera poses and pack checks on the same path as free play.
export function follow(route, { go, open, handle }) {
  if (route === 'contracts') return open('contracts')
  if (route === 'model') return handle('model-open')
  if (route === 'retort') {
    go('alchemy')
    return handle('vat-open')
  }
  if (route === 'carillon') {
    go('grimoire', 'powers')
    return handle('chime-open')
  }
  if (route === 'rose') {
    go('ritual')
    return handle('rose-open')
  }
  if (route === 'nursery') return go('alchemy', 'nursery')
  if (route === 'loom' || route === 'evolve') return go('habitat', 'evolve')
  if (route === 'book') return go('grimoire', 'heraldry')
  if (route === 'meet') {
    go('gallery')
    if (Object.keys(g.state.walkers || {}).length >= 2) return handle('walk-enter')
    return
  }
  return go(route)
}
