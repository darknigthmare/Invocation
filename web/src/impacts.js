// Frequency of the main mode, secondary modes (Hz), decay length (s),
// initial noise band (Hz). Each strike has a contact transient and a body.
const modes = {
  stone: [118, 426, 763, 0.39, 2080],
  pane: [679, 1885, 3654, 0.84, 4500],
  glass: [1807, 3028, 5320, 0.72, 6510],
  metal: [504, 1146, 2851, 0.98, 4470],
  wood: [191, 379, 1061, 0.28, 1490],
  seal: [298, 1871, 3575, 0.53, 5180],
  water: [355, 542, 979, 0.29, 2730],
}

// Distinct material transitions around the existing glass impact. Every
// event uses the effects budget and the same positional channel as its tail.
const structure = {
  timber(v, tone, air) {
    // A long grain tearing, then two short splints releasing under tension.
    air(0.026, 0.27, 3450, 310, 0.68 * v, 0.012, 0, 1.3)
    tone(0.049, 0.33, 218, 58, 0.19 * v, 0.003, 0, 1, 0.19)
    for (const [delay, f] of [
      [0.109, 1226],
      [0.197, 1814],
    ]) {
      air(delay, 0.115, f * 2, 732, 0.43 * v, 0.002)
      tone(delay, 0.17, f, f * 0.35, 0.071 * v, 0.001)
    }
  },
  rubble(v, tone, air) {
    air(0, 0.83, 620, 172, 0.94 * v, 0.029, 0, 0.92)
    tone(0, 0.65, 96, 39, 0.32 * v, 0.012)
    for (const [delay, f] of [
      [0.11, 210],
      [0.29, 354],
    ]) {
      air(delay, 0.28, f * 8, 650, v * 0.38, 0.004)
      tone(delay, 0.225, f, 0.57 * f, v * 0.14, 0.005)
    }
  },
  rebuild(v, tone, air) {
    // Air is drawn in towards the block, followed by its locking pin.
    air(0, 0.39, 291, 2864, 0.52 * v, 0.28, 0, 1.4)
    tone(0.04, 0.39, 158, 441, 0.082 * v, 0.22)
    air(0.37, 0.114, 3140, 871, 0.48 * v, 0.003)
    tone(0.37, 0.23, 187, 94, 0.22 * v, 0.004)
    tone(0.391, 0.41, 1713, 1617, 0.036 * v, 0.003)
  },
}

export function acceptsImpact(material, strength) {
  return (
    (Object.hasOwn(modes, material) || Object.hasOwn(structure, material)) &&
    Number.isFinite(strength) &&
    strength > 0
  )
}

export function strike(material, strength, tone, air) {
  if (Object.hasOwn(structure, material))
    return structure[material](Math.sqrt(Math.min(1, strength)), tone, air)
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
