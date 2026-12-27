// The hall and the two campaign entrances (gallery and crypt) are in the
// initial scene. Everything below can be fetched on the first visit. A
// destination is always complete before ownership of the old room changes.
const entrances = {
  dream: () => import('./dream-view.js'),
  basket: () => import('./basket-view.js'),
  mortar: () => import('./mortar-view.js'),
  tide: () => import('./tide-view.js'),
  mirror: () => import('./mirror-view.js'),
  crucible: () => import('./crucible-view.js'),
  whisper: () => import('./whisper-view.js'),
  gantry: () => import('./gantry-view.js'),
  wing: async () => {
    const [wing, myr] = await Promise.all([import('./wing-view.js'), import('./myr.js')])
    return { createWingView: wing.createWingView, createMyr: myr.createMyr }
  },
  depot: () => import('./depot.js'),
  garden: () => import('./garden.js'),
}

export function roomLoader(sources = entrances) {
  const pending = new Map(),
    ready = new Set()
  const art = Object.create(null)
  function prepare(id) {
    if (typeof id !== 'string' || !Object.hasOwn(sources, id) || ready.has(id)) return
    if (!pending.has(id)) {
      const flight = Promise.resolve()
        .then(sources[id])
        .then((modules) => {
          for (const [key, create] of Object.entries(modules)) {
            if (key.startsWith('create') && typeof create === 'function') art[key] = create
          }
          ready.add(id)
        })
        .catch((cause) => {
          throw new Error('Ouverture de la salle interrompue. Vérifiez la connexion et rechargez la page.', {
            cause,
          })
        })
        .finally(() => pending.delete(id))
      pending.set(id, flight)
    }
    return pending.get(id)
  }
  return { prepare, art }
}
