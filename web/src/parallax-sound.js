// Resonant glass partials and ratchet noise. Positions follow the reading
// on the engraved plate. All cues are one-shots on the effects bus.
export function lensNoise(tone, noise, event, pan = 0, strength = 0, strokes = 1) {
  const level = strength / 100
  const p = Math.min(0.65, Math.max(-0.65, pan))
  const strike = (t, p, amp = 1) => {
    noise(t, 0.038, 4650, 862, 0.133 * amp, 0.002, p, 2.1)
    tone(t + 0.009, 0.071, 634, 218, 0.08 * amp, 0.002, p, 1, 0.008)
  }
  const glass = (t, x, scale, gain) => {
    for (const [f, a, l] of [
      [701, 0.051, 0.48],
      [1421, 0.027, 0.41],
      [2981, 0.02, 0.28],
      [3001, 0.012, 0.26],
    ]) {
      tone(t, l * scale, f / scale, (f - 3) / scale, gain * a, 0.006, x, 1, 0.023)
    }
  }
  switch (event) {
    case 'turn':
      for (let j = 0; j < strokes; j++) strike(0.034 * j, p, 0.64)
      noise(0.017, 0.188, 2083, 588, 0.057, 0.024, p, 2.4)
      if (strength === 100) glass(0.045 * strokes, 0, 1.08, 1.27)
      else tone(0.041, 0.197, 239 + 312 * level, 294 + 430 * level, 0.042 * level, 0.024, p, 1, 0.022)
      break
    case 'seek':
      strike(0.005, -0.51)
      noise(0.024, 0.331, 177, 2604, 0.093, 0.094, p, 3.8)
      noise(0.166, 0.331, 2604, 177, 0.091, 0.106, -p, 3.1)
      strike(0.414, 0.51)
      break
    case 'capture':
      noise(0, 0.725, 1021, 3284, 0.207, 0.185, -0.44, 2.3)
      noise(0.093, 0.736, 1533, 209, 0.179, 0.146, 0.44, 2.1)
      tone(0.117, 0.66, 193, 51, 0.127, 0.041, 0, 1, 0.016)
      for (let i = 0; i < 5; i++) glass(0.194 + 0.037 * i, (i - 2) * 0.253, 0.931 + i * 0.017, 0.507)
      break
    case 'stamp':
      noise(0, 0.141, 1283, 376, 0.18, 0.011, p, 1.12)
      tone(0.021, 0.233, 147, 73, 0.171, 0.003, p, 1, 0.018)
      strike(0.033, p, 1.118)
      glass(0.095, p, 0.79, 0.69)
      break
    case 'undo':
      noise(0.007, 0.187, 587, 2473, 0.141, 0.032, p, 2.4)
      strike(0.087, p)
      break
  }
}
