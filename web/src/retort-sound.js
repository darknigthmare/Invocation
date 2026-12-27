// Mechanical effects synthesised from the displacement of one handle.
export const noises = {
  load: 'Deux attaches se referment',
  siphon: 'La fiole se vide dans la cuve',
  pour: 'Le robinet laisse passer la dose',
  draw: 'La préparation tombe dans le récepteur',
  stir: 'Le verre tinte dans le tourbillon',
  tune: 'Les fourches métalliques vibrent',
  pump: 'Le soufflet se tend',
  release: 'La soupape s’ouvre',
  join: 'Une glissière coulisse',
  return: 'Les capsules se débloquent',
}
export function laboratory(tone, noise, { move, part, amount }, v) {
  const n = Math.abs(amount || 0)
  const side =
    move === 'pour'
      ? part === 0
        ? -0.653
        : 0.653
      : move === 'tune'
        ? [0, -0.413, 0.413][part]
        : move === 'join'
          ? [0, 0.451, 0, -0.451][part]
          : 0
  function catchPin(t, pitch, pan = side) {
    noise(t, 0.094, pitch * 3.1, pitch * 0.453, 0.16, 0.002, pan, 2.1)
    tone(t + 0.004, 0.124, pitch * 1.03, pitch, 0.061, 0.001, pan, 1, 0.019)
    tone(t + 0.012, 0.174, pitch * 2.568, pitch * 2.516, 0.03, 0.002, pan, 1, 0.029)
  }
  if (move === 'pour' || move === 'siphon' || move === 'draw') {
    const ma = move === 'siphon' ? v.fill[0] : n
    const base = move === 'draw' ? 469 : 298
    const span = 0.183 + 0.0045 * ma
    catchPin(0, 787)
    noise(0.047, span, 2112, 407, 0.22, 0.031, side, 1.52)
    noise(0.127, span, 194, 714, 0.115, 0.045, side * 0.4, 0.66)
    for (let i = 0; i < Math.ceil(0.049 * ma) + 2; i++) {
      const hz = base * (0.68 + ((i * 635 + ma) % 314) / 453)
      const t = 0.077 + 0.07 * i
      tone(t, 0.093, hz, hz * 1.76, 0.047, 0.006, side * (1 - i * 0.11), 1, 0.039)
      noise(t + 0.033, 0.079, 2724, 412, 0.083, 0.01, side * 0.44, 2.5)
    }
  } else if (move === 'stir') {
    const turns = Math.ceil(n / 90)
    for (let i = 0; i < turns; i++) {
      const x = Math.sign(amount) * (i % 2 === 0 ? -0.27 : 0.27)
      noise(i * 0.135, 0.282, 294, 1358, 0.168, 0.075, x, 2.14)
      noise(i * 0.135 + 0.021, 0.17, 1960, 288, 0.102, 0.013, -x, 1.7)
    }
    catchPin(turns * 0.135, 1324)
  } else if (move === 'tune') {
    const f = [478, 648, 874][part] * (1 + v.gear[part] * 0.0127)
    const damp = 0.63 + n * 0.036
    catchPin(0, 1373)
    for (const [k, g] of [
      [1, 0.074],
      [1.007, 0.043],
      [2.718, 0.038],
      [4.006, 0.025],
    ]) {
      tone(0.018, damp, f * k * 0.991, f * k, g, 0.003, side, 1, 0.064)
    }
  } else if (move === 'pump') {
    noise(0, 0.468, 158, 514 + n * 4, 0.227, 0.064, 0, 0.81)
    tone(0.022, 0.372, 59, 105 + n * 0.793, 0.05, 0.016, 0, 1, 0.22)
    catchPin(0.283, 512)
  } else if (move === 'release') {
    noise(0, 0.617, 4962, 439, 0.273, 0.007, 0, 1.21)
    noise(0.022, 0.243, 421, 173, 0.14, 0.012, 0, 0.83)
    tone(0.039, 0.49, 815, 296, 0.073, 0.014, 0, 1, 0.378)
    catchPin(0.367, 673)
  } else if (move === 'join') {
    noise(0, 0.16 + n * 0.002, 1266, 286, 0.158, 0.024, side, 3.8)
    catchPin(0.058 + n * 0.0019, 1036 - part * 85)
    if (v.gear[1] === 0) tone(0.257, 0.158, 171, 89, 0.103, 0.003, side)
  } else {
    const f = move === 'return' ? 713 : 394
    catchPin(0, f, -0.274)
    catchPin(0.121, f * 1.076, 0.274)
    noise(0.086, 0.311, 151, 717, 0.114, 0.021, 0, 1.5)
  }
}
