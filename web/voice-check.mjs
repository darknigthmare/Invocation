import assert from 'node:assert/strict'
import { residentCaption, voiceBank } from './src/resident-voice.js'

export function checkVoices(species) {
  const bank = voiceBank({
    createBuffer: (channels, n, rate) => {
      const a = new Float32Array(n)
      return { getChannelData: () => a, duration: n / rate }
    },
  })
  const captions = new Set()
  for (const { id: family, rig } of species) {
    const e = { genome: { rig, family, seed: '42' } }
    for (const reaction of 'feed care play transfer alert hatch apparition greet rest'.split(' ')) {
      const clip = bank(e, reaction)
      const wave = clip.getChannelData(0)
      assert.equal(wave[0], 0)
      assert.equal(wave.at(-1), 0)
      let power = 0,
        peak = 0
      for (const v of wave) {
        power += v * v
        peak = Math.max(peak, Math.abs(v))
      }
      assert.ok(peak < 0.471 && power / wave.length > 0.000081, family + ' ' + reaction)
      captions.add(residentCaption(e, reaction))
    }
  }
  assert.equal(captions.size, species.length * 9)
}
