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
from server import ActionError, apply_action, catalog, encode_json, restore, snapshot
from portable import import_world
_key = bytes.fromhex(profile_key)

def process(payload):
    try:
        command = json.loads(payload) if payload else None
        if not payload:
            data = catalog()
        elif command.get('action') == 'export_world':
            data = {'world': restore(_key, command['save']).dump()}
        elif command.get('action') == 'import_world':
            try:
                world = import_world(command['world'], catalog())
                data = snapshot(_key, world, None)
            except Exception:
                data = {'error': 'Partie incompatible ou endommagée.'}
        else:
            data = apply_action(_key, command)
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
