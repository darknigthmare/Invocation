// Three individual cast metal impacts. Inharmonic shell modes decay at
// different rates. The second impact follows the squall, not a metronome.
const profiles = [
  [
    [241, 1, 0.977],
    [427, 0.59, 0.831],
    [654, 0.24, 0.397],
    [1171, 0.31, 0.361],
    [2423, 0.105, 0.174],
  ],
  [
    [173, 1, 1.492],
    [352, 0.66, 1.25],
    [458, 0.35, 1.16],
    [796, 0.303, 0.679],
    [1750, 0.169, 0.313],
  ],
  [
    [296, 1, 1.296],
    [589, 0.41, 1.18],
    [782, 0.439, 0.882],
    [1522, 0.235, 0.391],
    [2940, 0.098, 0.411],
  ],
]
export function castMetal(tone, noise, move, index, amount, surge, loss, motion) {
  const x = ((move % 3) - 1) * 0.66,
    y = (index - 1) * 0.66
  const touch = move < 3 ? 0.109 : move < 6 ? 0.059 : 0.124
  const hit = motion ? 0.547 : 0.17
  const start = motion ? 0.23 : 0
  noise(0, motion ? 0.39 : 0.154, move >= 6 ? 140 : 371, move >= 6 ? 3102 : 921, touch, 0.037, x * 0.48, 1.35)
  noise(start, 0.094, 4321, 384, 0.22, 0.002, x, 1.63)
  for (const [hz, level, span] of profiles[move % 3]) {
    tone(start, span, hz * 1.013, hz, level * touch, 0.002, x, 1, 0.049)
  }
  if (move >= 6) noise(0.027, 0.43, 148, 1176, 0.193, 0.018, x, 1.7)
  const crash = 0.042 + 0.03 * amount
  noise(hit, 0.361, surge ? 135 : 571, loss ? 101 : 2642, (0.25 * amount) / 3, 0.013, y, 0.92)
  if (loss) tone(hit, 0.267, 182, 55, crash, 0.006, y, 1, 0.139)
  else noise(hit + 0.041, 0.244, 4221, 1395, 0.121, 0.011, y, 2.1)
  for (const [hz, level, span] of profiles[index].slice(0, 3)) {
    tone(hit + 0.024, span * (loss ? 0.42 : 0.66), hz * (loss ? 1.13 : 1), hz, crash * level * 0.51, 0.013, y)
  }
}
