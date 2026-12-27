// Pass actual API transcripts through the same module as the player's grimoire.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { advanceCareer, rankOf, studies, validCareer } from '../web/src/scholarship.js'

export function simulate() {
  const script = fileURLToPath(new URL('./campagnes.py', import.meta.url))
  const raw = execFileSync(process.env.PYTHON || 'python', ['-B', script], { maxBuffer: 8 * 1024 * 1024 })
  return JSON.parse(raw).map(({ mode, trace, recoveries }) => {
    let done = [],
      career,
      previous
    const suspended = []
    for (const frame of trace) {
      const { state, action, args } = frame
      const value = advanceCareer(done, career, previous, action, args, frame)
      assert.ok(validCareer(value.career, state))
      assert.ok(done.every((id) => value.studies.includes(id)))
      if (action === 'load') {
        assert.deepEqual(value.career, career)
        suspended.push(state.cycles)
      }
      previous = state
      done = value.studies
      career = value.career
    }
    assert.deepEqual(
      done,
      studies.map((row) => row[0]),
    )
    const level = rankOf(done.length)
    assert.equal(level.title, 'Transcendant')
    assert.equal(career.dates.length, 10)
    const [cycles, cash, actions] = career.dates.at(-1)
    return {
      mode,
      cycles,
      actions,
      cash,
      spent: career.spent,
      received: career.received,
      lowest: career.lowest,
      depleted: career.depleted,
      market: career.emptyOffers,
      suspended,
      recoveries,
      ranks: career.dates,
    }
  })
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log(JSON.stringify(simulate(), null, 2))
