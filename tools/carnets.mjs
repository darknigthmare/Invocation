/**
 * Consolidate independent volunteer notebooks locally. Re-check all strokes,
 * never include file names or raw paths in the aggregate. Use each notebook
 * once. Exporting twice does not give a new sample.
 */
import { readFileSync, statSync } from 'node:fs'
import { decode, inputs, tally } from '../web/src/observations.js'

const files = process.argv.slice(2)
function summary(rows) {
  const { shifts, prism, guided, free } = tally(rows)
  const first = tally(rows.filter((r) => r.type === 'shift' && r.firstPlay)).shifts
  return {
    entries: rows.length,
    free,
    guided,
    confusion: Object.fromEntries(['all', ...inputs].map((k) => [k, tally(rows, k).matrix])),
    shifts: shifts.map((s, i) => ({
      index: i + 1,
      attempts: s.n,
      noOrder: s.n - s.orders.length,
      meanFirstOrder: s.orders.length ? s.orders.reduce((a, b) => a + b) / s.orders.length : null,
      broken: s.broken,
      completed: s.completed,
      firstPlay: first[i].n,
      firstWithoutHelp: first[i].alone,
    })),
    prism,
  }
}
try {
  if (!files.length) throw Error('Usage · node tools/carnets.mjs dossier/*.json')
  const seen = new Set()
  const entries = files.flatMap((path) => {
    const f = statSync(path)
    if (!f.isFile() || f.size > 1600000) throw Error('Fichier non reconnu ou trop volumineux.')
    const key = f.dev + '/' + f.ino
    if (seen.has(key)) throw Error('Même fichier fourni deux fois.')
    seen.add(key)
    return decode(readFileSync(path, 'utf8'))
  })
  const split = (name) => summary(entries.filter((e) => e.origin === name))
  process.stdout.write(
    JSON.stringify({ files: files.length, play: split('play'), check: split('check') }, null, 2) + '\n',
  )
} catch (error) {
  console.error(error.code ? 'Impossible de lire un des carnets.' : error.message)
  process.exitCode = 1
}
