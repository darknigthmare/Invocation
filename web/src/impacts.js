// Frequency of the main mode, secondary modes (Hz), decay length (s),
// initial noise band (Hz). Each strike has a contact transient and a body.
const modes = {
  stone: [118, 426, 763, 0.39, 2080],
  glass: [1807, 3028, 5320, 0.72, 6510],
  metal: [504, 1146, 2851, 0.98, 4470],
  wood: [191, 379, 1061, 0.28, 1490],
  seal: [298, 1871, 3575, 0.53, 5180],
  water: [355, 542, 979, 0.29, 2730],
}

export function acceptsImpact(material, strength) {
  return Object.hasOwn(modes, material) && Number.isFinite(strength) && strength > 0
}

export function strike(material, strength, tone, air) {
  const [base, mid, high, tail, band] = modes[material]
  const energy = Math.min(1, strength)
  const length = tail * (0.56 + 0.44 * energy)
  const level = Math.sqrt(energy)
  // Harder contacts excite the high modes more than the low ones.
  const bright = band * (0.33 + 0.67 * energy)
  if (material === 'water') {
    air(0, length * 1.35, bright, 734, 0.55 * level, 0.012, 0, 0.87)
    for (const [i, f] of [base, mid, high].entries())
      tone(0.01 + 0.042 * i, length * 0.69, f, f * 2.67, level * 0.097, 0.004)
    return
  }
  air(0, 0.083, bright, bright * 0.35, level * 0.46, 0.001)
  tone(0, length, base * 1.035, base, 0.175 * level, 0.002, 0, 1, 0.013)
  tone(0.001, length * 0.71, mid, mid * 0.995, 0.112 * energy, 0.001)
  tone(0.003, length * 0.44, high, high, 0.071 * energy, 0.001)
  if (material === 'seal') {
    // A few small splinters follow the principal contact.
    air(0.072, 0.094, 4530, 1570, 0.25 * level, 0.001, -0.26)
    tone(0.132, 0.178, 2325, 2213, 0.039 * energy, 0.002, 0.19)
  }
}
