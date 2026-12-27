import { sign } from './gift-seals.js'
import { game as g } from './game.js'
import { btn, cap, escape, ib, icon, options } from './ui.js'
import { choice, numerals, strokes, summary, lockReason, performers } from './chime-score.js'

const name = (id) => cap(g.byId[id].name)
const select = (key, label, values, current) => `<label class="chime-select">${label}
  <select data-chime="${key}">${options(values, current)}</select></label>`
const choose = (id, label, picked, disabled = false, title = '') =>
  `<button data-act="chime-${id}" aria-pressed="${picked}" ${disabled ? 'disabled' : ''} ${title ? `aria-label="${escape(title)}"` : ''}>${label}</button>`

export function shell() {
  return `<section class="chime-grid">
    <div class="chime-view">
      <div id="chime-frame">
        <div class="chime-tool">${ib('photo', 'Camera', 'Photographier le carillon · F8')}</div>
        <div class="chime-subject"></div>
        <div class="chime-hits"></div>
        <div id="chime-label" role="status"></div>
      </div>
      <div class="chime-bars"></div>
    </div>
    <div id="chime-book"><div id="chime-sheet"></div><div id="chime-end"></div></div>
  </section>`
}

function doors(rules, actor, active = []) {
  return `<div class="chime-powers">${actor.powers
    .map((id, i) => {
      const hot = active.find((cue) => cue.code === id)
      const amount = hot
        ? hot.fire.reduce((n, x) => n + x, 0) + hot.ward.reduce((n, x) => n + x, 0) + hot.breath
        : 0
      return `<article class="${hot ? 'fired' : ''}">
      <span>${sign(id, rules.schools[id.split('-')[1]].color)}</span>
      <div><small>${['Don actif', 'Passif', 'Résistance'][i]}${hot ? (amount ? ' · en action' : ' · au plafond') : ''}</small>
      <h4>${name(id)}</h4><p>${rules.effects[id]}</p></div>
    </article>`
    })
    .join('')}</div>`
}
const explain = `<details class="chime-help"><summary>Comment jouer</summary>
  <p>Gardez au moins 4 feux sur chaque cloche après la sixième onde. La force d’une onde retire d’abord les protections, puis les feux. On peut conserver 6 feux et 3 protections par cloche.</p>
  <p>Choisissez une cloche, puis un geste. Les flèches des jauges indiquent le résultat après l’onde. Éclairer ou garder rend un souffle. Le don actif en consomme deux. Les passifs réagissent automatiquement. La résistance se déclenche aux deux rafales.</p>
  <p>Les effets se basent sur les niveaux avant le geste. En cas d’égalité on classe Étain, Cuivre puis Argent. Une voisine de droite après Argent revient sur Étain. La liste des ondes suit aussi cette boucle.</p>
  <p>Au clavier, 1, 2 et 3 visent une cloche. A éclaire, G garde, D choisit le don. E valide le geste. F8 prend une photo. Échap conserve la partition en cours.</p>
</details>`

export function setup(d, actor, available) {
  const rules = g.catalog.carillon
  const titles = performers(g.state, g.visibleIds).map((id) => [
    id,
    g.label(g.state.entities[id]) + ' · ' + id.slice(0, 6),
  ])
  const awards = g.state.laurels?.[d.uid] || []
  const awarded = awards.some((row) => row.stage === d.stage)
  const blocked = lockReason(null, actor, awarded)
  const group = d.uid ? '' : rules.schoolsById[d.family]
  const abilities = group
    ? rules.studies.map((ns, i) => [
        i,
        ns
          .slice(0, 2)
          .map((n) => g.byId[`ABL-${group}-${n}`].name)
          .join(' · '),
      ])
    : []
  const body = `<h3>Les trois cloches</h3>
    <p>Six ondes approchent. Préservez au moins quatre feux sur chaque cloche.</p>
    ${titles.length ? select('uid', 'Interprète', [...titles, ['', 'Projection du grimoire']], d.uid || '') : ''}
    ${
      d.uid
        ? ''
        : select(
            'family',
            'Projection',
            available.map((id) => [id, g.byId[id].name + ' · ' + id]),
            d.family,
          ) + select('study', 'Combinaison des dons', abilities, d.study)
    }
    <div class="chime-pick">${rules.stages.map((s, i) => choose('stage:' + i, (awards.some((row) => row.stage === i) ? icon('Crown') : '') + s, d.stage === i)).join('')}</div>
    ${
      d.uid
        ? `<p class="chime-cost">${blocked || 'Un laurier par difficulté. Une victoire coûte 15 d’énergie et 5 h de repos. Elle apaise le résident et augmente sa confiance et sa stimulation.'}</p>`
        : '<p class="chime-cost">Essayez les dons sans dépenser de ressources. Les lauriers se gagnent avec vos résidents en habitat.</p>'
    }
    ${explain}${doors(rules, actor)}`
  const end =
    btn('chime-begin:study', icon('RotateCcw') + 'Répéter', d.uid ? 'tool' : 'tool primary') +
    (d.uid ? btn('chime-begin:live', icon('Crown') + 'Épreuve', 'tool primary', !!blocked) : '')
  return { body, end, hint: '' }
}

export function bells(d, run) {
  const rules = g.catalog.carillon,
    pred = choice(run, d.target, d.stroke)
  const meter = (current, next, kind, label) => {
    const nextValue = next != null && next !== current
    return `<span class="chime-unit">${icon(kind)}<span>${current}</span>${nextValue ? `<b class="${next > current ? 'more' : 'less'}">→${next}</b>` : ''}</span>`
  }
  return rules.bells
    .map((bell, i) => {
      const risk = run.waves[run.moves.length]?.[0] === i
      const focused = i === d.target
      const light = run.lights[i]
      const reads = `${bell}, ${light} feux, ${run.wards[i]} protections${pred ? `. Après le geste, ${pred.lights[i]} feux et ${pred.wards[i]} protections` : ''}${risk ? ', menacée' : ''}`
      return choose(
        'target:' + i,
        `<span class="chime-id">${numerals[i]}</span>
      <span><span class="chime-title">${bell}${risk ? icon('Zap') : light >= 4 ? icon('Check') : ''}</span>
      <span class="chime-stats">${meter(light, pred?.lights[i], 'Flame') + meter(run.wards[i], pred?.wards[i], 'Shield')}</span></span>`,
        focused,
        !pred,
        reads,
      )
    })
    .join('')
}

export function masked(run = true) {
  if (!run)
    return {
      body: '<p>Aucune fiche disponible.</p>',
      end: btn('close', 'Revenir au grimoire', 'tool primary'),
      hint: '',
    }
  return {
    body: '<h3>Partition suspendue</h3><p>Le résident est masqué. Rétablissez sa fiche dans le grimoire pour continuer, ou rangez la partition sans dépenser d’énergie.</p>',
    end: btn('chime-end', 'Ranger la partition', 'tool primary'),
    hint: '',
  }
}

function storm(run, rules) {
  const turn = run.moves.length
  return `<ol class="chime-time" aria-label="Les six ondes">${run.waves
    .map(
      ([k, loss, surge], i) =>
        `<li class="${i < turn ? 'past' : i === turn ? 'current' : ''}" ${i === turn ? 'aria-current="step"' : ''}
         aria-label="Temps ${i + 1}, ${surge ? 'rafale' : 'onde'} de force ${loss} sur ${rules.bells[k]}">
        <b>${numerals[k]}</b><span>${surge ? icon('Zap') : ''}−${loss}</span>
       </li>`,
    )
    .join('')}</ol>`
}

export function turnPage(d, run, actor) {
  const rules = g.catalog.carillon
  const turn = run.moves.length,
    completed = turn === rules.length
  const line = summary(run, rules)
  const id = actor.powers[0]
  const school = rules.schools[rules.schoolsById[actor.genome.family]]
  const mode = run.live ? 'Épreuve' : 'Répétition'
  const head = `<div class="chime-head"><span>${mode} · ${rules.stages[run.stage]}</span><b>${Math.min(turn + 1, 6)} / 6</b></div>`
  if (completed) {
    const reward = run.won
      ? run.live
        ? 'Laurier acquis. Le résident récupère dans son habitat pendant cinq heures.'
        : 'Répétition réussie. La réserve du résident est intacte.'
      : 'Il manque au moins un feu. La tentative n’a rien coûté.'
    const body = `${head}<h3>${run.won ? 'Les trois voix' : 'Une voix s’éteint'}</h3><p>${reward}</p>
      ${storm(run, rules)}
      <div class="chime-taken">${run.moves.map((n, i) => `<span><b>${i + 1}</b> ${strokes[Math.floor(n / 3)]} · ${rules.bells[n % 3]}</span>`).join('')}</div>
      ${doors(rules, actor, run.result.cues)}`
    return {
      body,
      end: btn('chime-end', icon('BookOpen') + 'Choisir une épreuve', 'tool primary'),
      hint: line,
    }
  }
  const [k, amount, surge] = run.waves[turn]
  const option = choice(run, d.target, d.stroke)
  const blocked = lockReason(run, null, false)
  const help = [
    'Donne 2 feux à la cible et rend 1 souffle.',
    'Donne 1 feu et 2 protections à la cible. Rend 1 souffle.',
    rules.effects[id],
  ]
  const who = rules.bells[d.target]
  const warning = `${surge ? school.surge : 'Onde'} sur ${rules.bells[k]} · force ${amount}`
  const next = option?.cues.map((c) => name(c.code)).join(' · ') || 'Aucun don déclenché'
  const body = `${head}<h3>${warning}</h3>
    ${storm(run, rules)}
    <div class="chime-breath"><span>Souffle</span><strong>${run.air}${option && option.air !== run.air ? ' → ' + option.air : ''} / 3</strong></div>
    <div class="chime-pick">${strokes.map((title, i) => choose('stroke:' + i, (i === 2 ? sign(id, school.color) : icon(['Flame', 'Shield'][i])) + title, d.stroke === i, i === 2 && run.air < 2)).join('')}</div>
    <article class="chime-next"><strong>${d.stroke === 2 ? name(id) : strokes[d.stroke]} · ${who}</strong><p>${help[d.stroke]}</p>
    <small>Après l’onde</small><p>${next}${turn === 5 && option ? (option.won ? ' · Accord complet' : ' · Accord incomplet') : ''}</p></article>
    ${blocked ? `<p role="status">${blocked}</p>` : ''}
    ${explain}
    ${doors(rules, actor, option?.cues)}
    ${btn('chime-end', d.confirm ? 'Confirmer l’abandon' : 'Abandonner la partition', 'tool chime-abort')}`
  return {
    body,
    end: btn('chime-play', icon('Bell') + `Jouer le temps ${turn + 1}`, 'tool primary', !option || !!blocked),
    hint: line || '4 feux par cloche après la dernière onde',
  }
}
