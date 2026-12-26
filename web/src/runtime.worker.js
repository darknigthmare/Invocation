// A dedicated worker keeps Pyodide and all the game state off the render
// thread. The Python entry points are shared with the desktop server.
const base = new URL('/engine/', self.location.origin).href
let engine
async function start(key) {
  importScripts(base + 'pyodide.js')
  const [python, files] = await Promise.all([
    self.loadPyodide({ indexURL: base }),
    fetch(base + 'game.json').then((res) => {
      if (!res.ok) throw Error('Missing game data')
      return res.json()
    }),
  ])
  for (const [name, source] of Object.entries(files)) {
    const path = '/abyssarium/' + name
    python.FS.mkdirTree(path.slice(0, path.lastIndexOf('/')))
    python.FS.writeFile(path, source)
  }
  python.globals.set('profile_key', key)
  return python.runPython(`
import sys, json
sys.path.insert(0, '/abyssarium/web')
from server import ActionError, apply_action, catalog, encode_json
_key = bytes.fromhex(profile_key)

def process(payload):
    try:
        data = catalog() if not payload else apply_action(_key, json.loads(payload))
    except ActionError as error:
        data = {'error': str(error)}
    return encode_json(data).decode('utf-8')

process
`)
}
self.onmessage = async ({ data: { id, key, payload } }) => {
  try {
    engine ??= start(key)
    const process = await engine
    self.postMessage({ id, reply: JSON.parse(process(payload)) })
  } catch (error) {
    console.error('Moteur autonome', error)
    self.postMessage({ id, failed: true })
  }
}
