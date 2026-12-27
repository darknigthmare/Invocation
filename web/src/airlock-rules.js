import { MathUtils } from 'three'
const { lerp, clamp, smootherstep } = MathUtils
export const rail = 9.6
export const halfDoor = 2.85
export const doorZ = [rail * 0.5, -rail * 0.5]
export const commands = [
  'Replier les ailes',
  'Ouvrir A',
  'Entrer dans le sas',
  'Verrouiller A',
  'Ouvrir B',
  'Sortir côté B',
  'Verrouiller B',
  'Faire demi-tour',
  'Replier les ailes',
  'Ouvrir B',
  'Revenir dans le sas',
  'Verrouiller B',
  'Ouvrir A',
  'Sortir côté A',
  'Verrouiller A',
  'Terminer le transfert',
]

// Stops at integral times are compared with the Python dossier in the tests.
// A and B have independent motors. A moving carriage always has one full
// opening, with wings tucked, and one closed door.
export function flight(t) {
  t = clamp(t, 0, commands.length)
  const u = Math.min(t, commands.length - t)
  const ease = (start, x = u) => smootherstep(x, start, start + 1)
  const fold = ease(0) - ease(7)
  const gates = [ease(1) - ease(3), ease(4) - ease(6)]
  const z = rail * (1 - ease(2) - ease(5))
  const turn = ease(7, t)
  const yaw = Math.PI * (1 - turn)
  const transit = [2, 5].some((n) => u > n && u < n + 1)
  return { z, fold, gates, yaw, turn, transit }
}

export function hinges(root) {
  const wings = []
  root.traverse((node) => {
    if (/^(Wing|Forewing|Hindwing):/.test(node.name)) wings.push(node)
  })
  return wings
}

// Called after the rig's own animation on every frame. Preserve the two
// wrist angles of the secondary wings so the membranes do not coincide.
export function onSled(actor, wings, pose, time, dt) {
  const root = actor.group
  root.rotation.y = pose.yaw
  root.position.set(0, 0.27, pose.z)
  actor.attention(0, 0.12, 'watch', 0.47)
  actor.update(time, dt, 'idle')
  for (const wing of wings) {
    const lower = /lower|Hindwing/.test(wing.name)
    const s = Math.sign(wing.position.x)
    const k = pose.fold
    wing.rotation.y = lerp(wing.rotation.y, s * (lower ? 1.09 : 1.28), k)
    wing.rotation.z = lerp(wing.rotation.z, s * (lower ? -0.22 : -0.09), k)
    wing.rotation.x = lerp(wing.rotation.x, lower ? 0.05 : -0.075, k)
  }
}
