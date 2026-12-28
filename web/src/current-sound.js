// Droplets with a rising resonance. Position follows the moving bead.
export function droplets(tone, noise, move, from = 0, to = 0, duration = 0.3, target = false) {
  const plop = (t, f, p, volume = 1) => {
    noise(t, 0.081, f * 4.12, f * 0.79, 0.09 * volume, 0.004, p, 2.1)
    tone(t + 0.009, 0.106, f * 0.77, f * 1.67, 0.097 * volume, 0.008, p, 1, 0.011)
    tone(t + 0.016, 0.094, f * 2.7, f * 3.108, 0.033 * volume, 0.005, p, 1, 0.012)
  }
  if (move === 'gold' || move === 'blue') {
    const warm = move === 'gold'
    const base = warm ? 484 : 301
    noise(0, 0.614, 362, 1571, 0.087, 0.187, from, 1.691)
    tone(0.035, 0.581, base * 0.731, base * 0.584, 0.035, 0.178, from, 1, 0.013)
    const beads = warm ? [0, 0.116, 0.169, 0.207] : [0, 0.163, 0.281, 0.362, 0.436]
    for (const [i, d] of beads.entries()) {
      const offset = i / beads.length
      const centre = base * (1 + 0.207 * Math.sin(13.13 * offset))
      plop(d + 0.074, centre, from + (offset - 0.5) * 0.216, 0.49)
    }
    return
  }
  if (move === 'surge') {
    plop(0, 359, from, 0.69)
    const drift = Math.max(0.095, duration)
    noise(0.019, drift, 1063, 2713, 0.069, 0.29 * drift, from, 1.61)
    noise(0.125 * drift, drift + 0.04, 1643, 427, 0.079, 0.52 * drift, to, 2.139)
    for (let i = 0; i < 3; i++) {
      const s = [0.18, 0.413, 0.72][i]
      const f = [519, 288, 711][i]
      tone(0.017 + s * duration, 0.113, f, f * 1.359, 0.013, 0.024, from + (to - from) * s, 1, 0.003)
    }
    const t = duration
    plop(t, target ? 512 : 284, to)
    const freq = target ? 1137 : 387
    tone(t, 0.163, freq * 0.89, freq, 0.045, 0.009, to, 1, 0.023)
    if (target) {
      tone(t + 0.02, 0.47, freq * 2.694, freq * 2.681, 0.013, 0.008, to, 1, 0.021)
      tone(t + 0.03, 0.402, 256, 184, 0.058, 0.022, to, 1, 0.008)
    }
  } else if (move === 'begin') {
    noise(0, 0.437, 635, 2375, 0.116, 0.017, 0, 1.36)
    plop(0.057, 465, -0.57)
    plop(0.209, 317, 0.58)
  } else if (['undo', 'reset', 'cancel', 'untie'].includes(move)) {
    const short = move === 'undo'
    noise(0, short ? 0.22 : 0.515, 2601, 213, 0.121, 0.023, 0, 2.51)
    tone(0.018, short ? 0.153 : 0.395, 221, 54, 0.068, 0.017, 0, 1, 0.022)
    if (!short) plop(0.281, 256, 0, 0.7)
  } else if (move === 'finish') {
    noise(0, 0.684, 322, 6062, 0.123, 0.064, 0, 2.08)
    for (const dir of [-1, 1]) {
      tone(0.087, 0.841, 68, 124 + dir * 2.172, 0.075, 0.173, 0.389 * dir, 1, 0.021)
      tone(0.417, 0.791, 488, 508 + dir * 3.179, 0.035, 0.153, 0.391 * dir, 1, 0.021)
      plop(0.602 + (dir + 1) * 0.056, dir < 0 ? 348 : 486, 0.471 * dir)
    }
  }
}
