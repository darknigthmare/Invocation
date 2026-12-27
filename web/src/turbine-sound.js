// A latched contact adds an electrical buzz to the mechanical transient.
// Motion and a failed connection never start a sustained oscillator.
export function winding(tone, noise, move, side, part, before, after) {
  const tap = (t, f, p = side) => {
    noise(t, 0.077, f * 4.73, f * 1.13, 0.14, 0.003, p, 1.9)
    tone(t + 0.007, 0.126, f, f * 0.51, 0.091, 0.002, p, 1, 0.008)
    tone(t + 0.011, 0.17, f * 3.641, f * 3.612, 0.034, 0.002, p, 1, 0.018)
  }
  if (move === 'plan') {
    for (let i = 0; i < 4; i++) tap(0.057 * i, 268 + 71 * (i % 2), i % 2 ? 0.427 : -0.427)
    noise(0, 0.448, 1922, 317, 0.115, 0.029, 0, 1.61)
    return
  }
  const strike = [484, 361, 267, 572][part]
  if (!strike) return
  if (move === 'turn') {
    noise(0, 0.152, 470, 1761, 0.109, 0.007, side, 2.1)
    tap(0.073, strike)
    tap(0.117, strike * 0.663)
  } else if (move === 'lift') {
    tap(0.002, strike * 0.74)
    noise(0.017, 0.244, 323, 3411, 0.119, 0.022, side, 3.8)
  } else if (move === 'seat') {
    noise(0.002, 0.119, 1316, 314, 0.154, 0.009, side, 1.7)
    tone(0.018, 0.21, 131, 57, 0.136, 0.003, side, 1, 0.012)
    tap(0.034, strike)
    tap(0.091, strike * 0.771)
  }
  if (after > before) {
    const connected = after === 4
    noise(0.137, 0.17, 4823, 1468, 0.071, 0.004, side, 2.4)
    for (const dir of [-1, 1]) {
      const f = connected ? 74 : 112
      tone(
        0.134,
        connected ? 0.643 : 0.23,
        f * 0.78,
        f + dir * 1.581,
        0.052,
        0.025,
        connected ? 0.371 * dir : side,
        1,
        0.004,
      )
      tone(
        0.145,
        connected ? 0.534 : 0.161,
        f * 3.11,
        f * 3.111 + dir * 4.61,
        0.028,
        0.021,
        0.28 * dir,
        3,
        0.016,
      )
    }
  } else if (after < before) {
    noise(0.116, 0.313, 6711, 315, 0.12, 0.021, side, 3.71)
    tone(0.124, 0.337, 165, 42, 0.083, 0.012, side, 1, 0.017)
  }
}
