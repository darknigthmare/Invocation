// The arched front is shared with the geometry in pane-fall. Positive Z
// points towards the walkway. A ray leaving the enclosure crosses
// z = 1.82 - 1.17 * ((x-centre)/1.98)^2 before reaching the listener.
export const cellCentres = [-4.5, 0, 4.5]
const curve = 1.17 / (1.98 * 1.98)
const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))

// Heights are fractions of the local opening. Use the same three bands
// as the player rebuilds, including animated travel of the detached shards.
function panelStrength(sample, x, height) {
  const aperture = 1.93 + 2.155 * Math.sqrt(Math.max(0, 1 - (x / 1.98) ** 2))
  const band = (3 * (height - 0.2)) / aperture
  const gap = smooth((sample.elapsed - 0.025 - 0.05 * Math.hypot(x, height - 1.67)) / 0.19)
  const [a, b, c] = sample.bands
  const removed = a + (b - a) * smooth((band - 0.77) / 0.46) + (c - b) * smooth((band - 1.77) / 0.46)
  const stone = Math.max(
    smooth((Math.abs(x) - 1.86) / 0.12),
    smooth((height - 0.16 - aperture) / 0.11),
    smooth((0.23 - height) / 0.12),
  )
  return { glass: (1 - stone) * (1 - smooth(removed) * gap), stone }
}

export function throughGlass(listener, source, screens) {
  if (!screens) return null
  // Always solve from the inside. This also handles a listener inside
  // the cell without filtering an impact in front of it a second time.
  const [near, far] = source[2] <= listener[2] ? [source, listener] : [listener, source]
  if (near[2] >= 1.82) return null
  const i = Math.round(near[0] / 4.5) + 1
  const pane = screens[i]
  if (!pane) return null
  const u = near[0] - cellCentres[i]
  const x = far[0] - near[0],
    y = far[1] - near[1],
    z = far[2] - near[2]
  const a = curve * x * x,
    b = 2 * curve * x * u + z,
    c = curve * u * u + near[2] - 1.82
  if (c >= 0 || a + b + c <= 0) return null
  // Negating the constant avoids catastrophic cancellation near the glass.
  const d = Math.sqrt(Math.max(0, b * b - 4 * a * c))
  const t = b >= 0 ? (-2 * c) / (b + d) : (d - b) / (2 * a)
  const hit = u + t * x,
    height = near[1] + t * y
  const { glass, stone } = panelStrength(pane, hit, height)
  const normal = 2 * curve * hit
  const direct = clamp(Math.abs(normal * x + z) / (Math.hypot(normal, 1) * Math.hypot(x, y, z)))
  return { i, t, hit, height, glass, stone, direct }
}

// A gentle glass resonance, material-dependent high-frequency loss and
// diffraction near a jamb. The intermediate values are sound design targets.
export function transmission(path, open) {
  if (!path) return [open, 1, 0]
  const { glass, stone, direct } = path
  const loss = glass * (1 - direct)
  const cutoff =
    open * (Math.min(open, 2680) / open) ** glass * (Math.min(open, 730) / open) ** stone * 0.57 ** loss
  return [cutoff, Math.max(0.22, 1 - 0.38 * glass - 0.71 * stone - 0.13 * loss), 3.8 * glass]
}
