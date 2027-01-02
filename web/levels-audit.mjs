/**
 * Walk the three dimension plans and the oath in Chromium, one profile each.
 * Run `npm run build` first (not build:static, which targets the worker), then: node levels-audit.mjs [screenshot folder]
 * Playwright is resolved from the environment, it is not a game dependency.
 * Times come from a software renderer. They prove the route, not a frame rate.
 */
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { levelFor } from './src/levels.js'

const { chromium } = createRequire(import.meta.url)('playwright')
const shots = process.argv[2]
const folder = mkdtempSync(join(tmpdir(), 'abyss-levels-'))
const boot = `
import sys
from pathlib import Path
from server import GameServer
with GameServer(("127.0.0.1", 0), key_file=Path(sys.argv[1]) / "key") as s:
    print(s.server_port, flush=True)
    s.serve_forever()`
const server = spawn('python3', ['-B', '-c', boot, folder], { stdio: ['ignore', 'pipe', 'ignore'] })

async function visit(browser, port, theme, fork = false) {
  const level = levelFor(theme, fork)
  const context = await browser.newContext({ viewport: { width: 760, height: 500 } })
  const page = await context.newPage()
  page.setDefaultTimeout(25000)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(`http://127.0.0.1:${port}`)
  await page.evaluate(() =>
    localStorage.setItem(
      'abyssarium.1.settings',
      JSON.stringify({ quality: '0.55', motion: false, manualClock: true, cinema: false, volume: 0 }),
    ),
  )
  await page.reload()
  const click = (act) => page.locator(`[data-act="${act}"]:visible`).first().click()
  const capture = async (name) => {
    if (!shots) return
    await page.waitForTimeout(500)
    await page.screenshot({ path: join(shots, `${fork ? 'carrefour' : theme}-${name}.png`) })
  }
  async function action(act, operation) {
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) => r.url().endsWith('/api/action') && r.request().postDataJSON().action === operation,
      ),
      click(act),
    ])
    const reply = await response.json()
    assert.ok(!('error' in reply), JSON.stringify(reply.error))
    return reply
  }
  const pin = () => page.locator('#pin').getAttribute('transform')
  await click('open:portal')
  await page
    .waitForSelector('.destination', { timeout: 8000 })
    .catch(() => assert.fail('Atlas closed. Run npm run build, the standalone dist has no server API.'))
  await click('realm:' + theme)
  await action(fork ? 'oaths' : 'depart', 'depart')
  await page.waitForFunction(() => document.querySelector('#pin')?.getAttribute('transform'))
  const [x, z] = level.islands[0]
  assert.ok((await pin()).startsWith(`translate(${x} ${z})`), 'threshold')
  assert.equal(await page.locator('.map svg path[transform*="scale"]').count(), 4)
  await capture('0-seuil')
  const ready = (text) =>
    page.waitForFunction(
      (s) => document.querySelector('#trail-label')?.textContent.startsWith(s),
      text,
    )
  if (fork) {
    // The oath keeps the original junction and its modelled gates.
    await click('use')
    await ready('Choisir')
    await capture('1-serment')
    await click('use')
    let { state } = await action('vow:2', 'crossing')
    await click('oath-hint')
    for (let n = 0; n < 5 && !state.crossing.open; n++) {
      // The next clue is only valid once the panel counts the last move.
      await page.waitForFunction(
        (k) => document.querySelector('.vow > small')?.textContent.includes(`Gestes · ${k} ·`),
        n,
      )
      const lever = await page.locator('.vow-lamp.suggested').getAttribute('data-act')
      state = (await action(lever, 'crossing')).state
    }
    assert.ok(state.crossing.open)
    await click('cross-bridge')
    await ready('Recueillir')
    await capture('2-rive')
    state = (await action('use', 'collect')).state
    assert.deepEqual(state.expedition.collected, [2])
    await click('use')
    assert.equal((await action('leave-rift', 'return')).result.count, 1)
    assert.deepEqual(errors, [])
    await context.close()
    return 'carrefour · serment, rive est et butin'
  }
  for (let i = 0; i < 3; i++) {
    await click('use')
    await ready('Recueillir')
    const [px, pz] = (await pin()).match(/-?[\d.]+(?:e-?\d+)?/g).map(Number)
    assert.ok(level.canWalk(px, pz))
    assert.ok(Math.hypot(px - level.shards[i][0], pz - level.shards[i][1]) < 2.06, 'shard reached')
    await capture(`${i + 1}-eclat`)
    if (i === 2) {
      await click('use')
      await click('align')
      await action('unlock', 'collect')
    } else {
      const { state } = await action('use', 'collect')
      assert.deepEqual(state.expedition.collected, [0, 1].slice(0, i + 1))
    }
    if (i === 0) {
      // Resume where the keeper stood, on the new plan.
      await page.reload()
      await action('load:auto', 'load')
      await page.waitForFunction(() => document.querySelector('#loading').hidden)
      await page.waitForFunction(() => document.querySelector('#pin')?.getAttribute('transform'))
      const [rx, rz] = (await pin()).match(/-?[\d.]+(?:e-?\d+)?/g).map(Number)
      assert.ok(Math.hypot(rx - px, rz - pz) < 0.1, 'pose resumed')
    }
  }
  await click('use')
  const { result } = await action('leave-rift', 'return')
  assert.equal(result.count, 3)
  assert.ok(result.bonus > 0)
  assert.deepEqual(errors, [])
  await context.close()
  return `${theme} · trois éclats, reprise et prime`
}

let browser
try {
  const port = await new Promise((ok, no) => {
    server.stdout.once('data', (d) => ok(Number(d)))
    server.once('exit', () => no(new Error('Server stopped')))
  })
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const runs = await Promise.allSettled([
      ...['void', 'inferno', 'frost'].map((t) => visit(browser, port, t)),
      visit(browser, port, 'void', true),
    ])
  for (const r of runs) console.log(r.status === 'fulfilled' ? r.value : r.reason)
  if (runs.some((r) => r.status === 'rejected')) process.exitCode = 1
} finally {
  await browser?.close()
  server.kill()
  rmSync(folder, { recursive: true, force: true })
}
