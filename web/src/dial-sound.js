// Two brass cups struck by a single vibrating armature. These short foley
// bursts go through the regular effects bus and never repeat in the background.
export const dialCaption = {
  ring: 'Sonnerie double du standard',
  lift: 'Le crochet se soulève, la ligne grésille',
  erase: 'Le relais libère un cran',
  connect: 'La fiche s’enclenche, le courant passe',
  wrong: 'Ligne occupée, deux impulsions sourdes',
  hang: 'Le combiné retombe sur ses crochets',
  demo: 'Déclic de la ligne d’essai',
}
export function lineNoise(tone, noise, event, digit) {
  function click(t, x, weight = 1) {
    noise(t, 0.056, 3272, 636, 0.138 * weight, 0.002, x, 1.3)
    tone(t + 0.004, 0.083, 413, 183, 0.084 * weight, 0.001, x, 1, 0.005)
  }
  switch (event) {
    case 'ring':
      for (let i = 0; i < 8; i++) {
        const f = i % 2 ? 1241 : 1007
        const t = i * 0.069 + (i > 3 ? 0.143 : 0)
        const x = i % 2 ? -0.235 : -0.578
        tone(t, 0.193, f, f * 0.996, 0.034, 0.002, x, 1, 0.013)
        tone(t, 0.161, 2.127 * f, 2.124 * f, 0.018, 0.002, x, 1, 0.01)
        noise(t, 0.046, f * 2.561, 728, 0.067, 0.002, x, 3)
      }
      break
    case 'lift':
    case 'hang': {
      const lifted = event === 'lift'
      click(0, lifted ? -0.56 : -0.27, lifted ? 0.83 : 1.27)
      click(0.067, lifted ? -0.27 : -0.56)
      noise(0.071, 0.369, lifted ? 441 : 1878, lifted ? 2422 : 336, 0.111, 0.011, -0.44, 2)
      if (lifted) tone(0.159, 0.41, 384, 388, 0.041, 0.117, -0.316, 1, 0.052)
      break
    }
    case 'dial': {
      if (!Number.isInteger(digit) || digit < 0 || digit > 9) return
      const count = digit || 10
      const span = 0.145 + 0.041 * count
      noise(0, span, 1542, 422, 0.091, 0.031, -0.447, 3.8)
      for (let i = 0; i < count; i++) click(0.036 + (span * i) / count, -0.351 - (0.18 * i) / count, 0.594)
      click(span + 0.047, -0.282, 0.92)
      break
    }
    case 'wrong':
      for (const t of [0, 0.246]) {
        tone(t, 0.186, 331, 329, 0.07, 0.009, 0.265, 1, 0.036)
        tone(t, 0.188, 321, 312, 0.063, 0.01, 0.261, 1, 0.035)
      }
      break
    case 'connect':
      click(0.031, 0.158)
      click(0.112, 0.492)
      noise(0.109, 0.499, 517, 2572, 0.097, 0.083, 0.361, 3.379)
      tone(0.123, 0.36, 1650, 1192, 0.021, 0.044, 0.481, 1, 0.072)
      break
    case 'erase':
    case 'demo':
      click(0, -0.394, 0.83)
      click(0.064, -0.316, 0.64)
  }
}
