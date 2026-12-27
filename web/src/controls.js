// Device bindings use physical keys. The saved world never depends on a device.
export const commands = {
  KeyE: 'Interagir',
  KeyM: 'Plan',
  Tab: 'Inventaire',
  KeyB: 'Automates',
  Digit3: 'Cercle rituel',
  KeyR: 'Tourner',
  KeyG: 'Déposer',
  KeyJ: 'Grimoire',
  KeyC: 'Contrats',
  F2: 'Sauvegardes',
  F8: 'Photo',
  ShiftLeft: 'Courir',
}
export const buttons = {
  mouse: { 1: 'Molette', 2: 'Clic droit', 3: 'Précédent', 4: 'Suivant' },
  pad: {
    0: 'A / ✕',
    2: 'X / □',
    3: 'Y / △',
    4: 'LB / L1',
    5: 'RB / R1',
    6: 'LT / L2',
    7: 'RT / R2',
    8: 'Vue',
    10: 'L3',
    11: 'R3',
  },
}
export const defaults = {
  mouse: { 1: 'KeyM', 2: 'KeyE' },
  pad: {
    0: 'KeyE',
    2: 'Digit3',
    3: 'Tab',
    4: 'KeyJ',
    5: 'KeyB',
    6: 'KeyR',
    7: 'KeyE',
    8: 'KeyM',
    10: 'ShiftLeft',
    11: 'F8',
  },
}
export const physical = [...Object.keys(commands), 'Space', 'KeyQ', 'KeyZ', 'KeyA', 'KeyW', 'KeyS', 'KeyD']
export function keyLabel(code) {
  return { ShiftLeft: 'Maj', Space: 'Espace', Tab: 'Tab' }[code] || code.replace(/^(Key|Digit)/, '')
}
export function normalizeBindings(prefs) {
  const bindings = { mouse: {}, pad: {}, key: {} }
  for (const device of ['mouse', 'pad']) {
    for (const n of Object.keys(buttons[device])) {
      const current = prefs?.[device]?.[n] ?? defaults[device][n]
      bindings[device][n] = Object.hasOwn(commands, current) ? current : ''
    }
  }
  const keys = physical.map((code) => prefs?.key?.[code])
  if (keys.every((code) => physical.includes(code)) && new Set(keys).size === physical.length)
    bindings.key = Object.fromEntries(physical.map((code, i) => [code, keys[i]]))
  else for (const code of physical) bindings.key[code] = code
  return bindings
}
export function rebind(bindings, device, key, value) {
  if (!Object.hasOwn(bindings, device) || !Object.hasOwn(bindings[device], key)) return
  if (device === 'key') {
    // Swap, so a change can never strand a command without a key.
    const other = physical.find((k) => bindings.key[k] === value)
    if (!other) return
    bindings.key[other] = bindings.key[key]
  } else if (value !== '' && !Object.hasOwn(commands, value)) return
  bindings[device][key] = value
}
export function logical(bindings, code) {
  return physical.find((k) => bindings.key[k] === code) ?? code
}
export function axis(value) {
  const amount = Math.abs(value)
  return amount > 0.18 ? Math.sign(value) * Math.min(1, (amount - 0.18) / 0.82) : 0
}

export function runningMode() {
  const held = new Set()
  let toggled = false
  return {
    change(source, down, toggle) {
      if (!down) return held.delete(source)
      if (!held.has(source) && toggle) toggled = !toggled
      held.add(source)
    },
    active(toggle) {
      return toggle ? toggled : held.size > 0
    },
    clear() {
      held.clear()
      toggled = false
    },
  }
}
