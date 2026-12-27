// The same mark is used on the skin, the field guide and the circle.
// Explicit lineages keep their traditional palettes independent of pack order.
// Each row has an ink, a motif and the counts in the original and extended lots.
const houses = {
  ABY: [0x6ab7eb, 1, 0, 10],
  AQU: [0x69edcd, 3, 0, 10],
  ARA: [0xf08a59, 2, 0, 10],
  ART: [0xdba966, 4, 0, 10],
  BIO: [0xbcea62, 0, 3, 6],
  CAM: [0xebc794, 3, 2, 0],
  CHI: [0x83deea, 5, 3, 0],
  COS: [0xd498ff, 5, 4, 6],
  CYB: [0x5df2e9, 4, 3, 0],
  DIM: [0xac9fef, 3, 0, 10],
  ELE: [0xf1ab62, 0, 0, 10],
  FON: [0x9fe49c, 1, 2, 6],
  INF: [0xfc6533, 4, 5, 6],
  INS: [0xffc464, 2, 0, 10],
  JOK: [0xefe07c, 1, 3, 0],
  KAW: [0xfab5ce, 5, 3, 0],
  LAB: [0xd9bb74, 2, 3, 12],
  MIN: [0x8ddcec, 2, 0, 10],
  MUT: [0xe28064, 1, 4, 12],
  NEC: [0x99d1ae, 0, 4, 12],
  ONI: [0xde92e8, 5, 0, 10],
  REP: [0x9edb79, 4, 0, 10],
  SPE: [0x91eaff, 3, 3, 6],
  TMP: [0xdda563, 3, 0, 10],
  VEG: [0x8cdd93, 0, 2, 6],
  DLC01: [0xd44730, 0],
  DLC02: [0xe38b99, 3],
  DLC03: [0x9ece4b, 1],
  DLC04: [0xe29cac, 2],
  DLC05: [0xff7f40, 4],
  DLC06: [0x9a8bfc, 5],
  DLC07: [0xf29ac3, 2],
  DLC08: [0x73cadd, 5],
  DLC09: [0x76efd8, 0],
  DLC10: [0xf2bc69, 1],
  DLC11: [0xadaae7, 3],
}

const labels = ['Stries', 'Ocelles', 'Losanges', 'Arcs', 'Chevrons', 'Étoiles']
export const emblems = new Map([
  ['INF-3', 'Ailes de braise'],
  ['INF-4', 'Trois foyers'],
  ['SPE-1', 'Double cadran'],
  ['INS-105', 'Soie lunaire'],
  ['AQU-105', 'Voile des marées'],
  ['REP-110', 'Couronne astrale'],
])

export function speciesMark(family) {
  if (typeof family !== 'string' || emblems.has(family)) return null
  const parts = /^([A-Z]{3}(?:\d{2})?)-([AB]?)([1-9]\d{0,2})$/.exec(family)
  if (!parts || !Object.hasOwn(houses, parts[1])) return null
  const [ink, shape, first, next] = houses[parts[1]]
  const n = Number(parts[3])
  let index
  if (first === undefined) {
    if (!parts[2] || n > 6) return null
    index = (parts[2] === 'A' ? 0 : 6) + n - 1
  } else {
    if (parts[2] || (n > first && !(n > 100 && n <= 100 + next))) return null
    index = n <= first ? n - 1 : first + n - 101
  }
  // Alternate adjacent hues while retaining the lineage's dominant ink.
  const shift = ((index * 7) % 17) - 8
  const channel = (offset, gain) => Math.min(255, Math.max(0, ((ink >> offset) & 255) + shift * gain))
  const color = (channel(16, 2) << 16) | (channel(8, -1) << 8) | channel(0, 1)
  const motif = (shape + Math.floor(index / 4)) % labels.length
  return {
    color,
    motif,
    label: labels[motif],
    count: 3 + ((index * 3) % 8),
    length: 0.75 + ((index * 5 + shape) % 13) / 24,
    phase: (((index * 11 + shape) % 17) * Math.PI * 2) / 17,
  }
}

// A second, species-only stream keeps proportions and rhythm stable when
// the individual mutates or another pack is disabled. Skip the six authored rigs.
const ornaments = ['Plumes', 'Pétales', 'Prismes', 'Volutes', 'Harpes', 'Filaments']
export function speciesForm(family) {
  const mark = speciesMark(family)
  if (!mark) return null
  let value = 5381
  for (const letter of family) value = (Math.imul(value, 33) ^ letter.charCodeAt(0)) >>> 0
  function next() {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0
    return value / 4294967296
  }
  const kind = (mark.motif + mark.count + Math.floor(next() * 6)) % 6
  return {
    kind,
    label: ornaments[kind],
    pairs: 2 + Math.floor(next() * 4),
    length: 0.78 + 0.54 * next(),
    width: 0.76 + 0.57 * next(),
    spread: 0.32 + 0.74 * next(),
    curve: 0.63 + 0.81 * next(),
    radius: 0.86 + 0.31 * next(),
    beat: 0.79 + 0.39 * next(),
    delay: next() * Math.PI * 2,
  }
}
