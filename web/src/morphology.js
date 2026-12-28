// Rings are [distance, half width, half height, rise, drift]. The ring centre
// can travel off axis. Sculpt the sections in the joint's local frame so the
// existing skin, breathing, crease and LOD passes all see the same surface.
const { PI, sin, cos, sign, abs } = Math
const superellipse = (x, k) => sign(x) * abs(x) ** k

function section(rows, v, column) {
  const x = v * (rows.length - 1)
  const i = Math.min(Math.floor(x), rows.length - 2)
  const t = x - i,
    a = rows[i][column] ?? 0,
    b = rows[i + 1][column] ?? 0
  const p = rows[Math.max(i - 1, 0)][column] ?? 0
  const q = rows[Math.min(i + 2, rows.length - 1)][column] ?? 0
  // Hermite tangents, bounded at both ends to protect a pointed tip.
  const limit = (d) =>
    Math.sign(b - a) * Math.max(0, Math.min(2 * Math.abs(b - a), d * Math.sign(b - a) * 0.5))
  return a + (b - a) * t * t * (3 - 2 * t) + t * (1 - t) * ((1 - t) * limit(b - p) - t * limit(q - a))
}

export function loft(
  ctx,
  joint,
  tint,
  rows,
  { upright = false, power = 1, columns = 20, refine = 3, emboss, glow = false, lane = 0 } = {},
) {
  const geometry = ctx.panel(columns, (rows.length - 1) * refine, (u, v) => {
    const a = 2 * PI * u
    let x = superellipse(sin(a), power) * section(rows, v, 1)
    const y = superellipse(cos(a), power) * section(rows, v, 2) + section(rows, v, 3)
    const z = section(rows, v, 0)
    x = section(rows, v, 4) + (upright ? -x : x)
    const point = upright ? [x, z, y] : [x, y, z]
    return emboss ? emboss(point, a, v) : point
  })
  ctx.bake(joint, geometry, tint, glow, lane)
  return geometry
}

// Closed tapered plates with a raised midrib. Less geometry than one sphere,
// including a rounded root curving into the animal and the underside.
export function scute(c, parent, tint, root, tip, breadth, depth, roll = 0) {
  const rx = cos(roll),
    ry = sin(roll)
  const geo = c.panel(8, 6, (u, v) => {
    const a = u * 2 * PI,
      b = sin(PI * v ** 0.72)
    const side = sin(a) * breadth * b
    const bump = depth * b * (cos(a) + 0.21 * Math.max(0, cos(a)) ** 4)
    return [
      root[0] + (tip[0] - root[0]) * v + rx * side - ry * bump,
      root[1] + (tip[1] - root[1]) * v + ry * side + rx * bump,
      root[2] + (tip[2] - root[2]) * v,
    ]
  })
  c.bake(parent, geo, tint)
}
