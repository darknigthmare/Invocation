// Append a self-contained Python runtime to the Vite build. Copy only game
// data, source modules and redistributable runtime files, never local saves.
import { readFile, writeFile, copyFile, mkdir, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = path.join(root, 'web/dist/engine')
const pyodide = path.join(root, 'web/node_modules/pyodide')
await mkdir(output, { recursive: true })
const files = {}
async function add(name) {
  files[name] = await readFile(path.join(root, name), 'utf8')
}
async function collect(folder, extension) {
  for (const entry of await readdir(path.join(root, folder), { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name.startsWith('test_') || entry.name === '__pycache__') continue
    const name = folder + '/' + entry.name
    if (entry.isDirectory()) await collect(name, extension)
    else if (entry.isFile() && extension.test(name)) await add(name)
  }
}
await collect('data', /\.(csv|json)$/)
await collect('prototype', /\.py$/)
await add('web/server.py')
await writeFile(path.join(output, 'game.json'), JSON.stringify(files))
for (const file of [
  'pyodide.js',
  'pyodide.asm.js',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
]) {
  await copyFile(path.join(pyodide, file), path.join(output, file))
}
const licenses = path.join(root, 'web/dist/licenses')
await mkdir(licenses, { recursive: true })
for (const dependency of [
  'three',
  'lucide',
  '@fontsource-variable/cinzel',
  '@fontsource-variable/eb-garamond',
  '@fontsource-variable/manrope',
]) {
  await copyFile(
    path.join(root, 'web/node_modules', dependency, 'LICENSE'),
    path.join(licenses, path.basename(dependency) + '.txt'),
  )
}
console.log('Moteur autonome · ' + Object.keys(files).length + ' fichiers de simulation et de données')
for (const file of ['Pyodide.txt', 'Python.txt', 'NOTICE.txt']) {
  await copyFile(path.join(root, 'web/licenses', file), path.join(licenses, file))
}
