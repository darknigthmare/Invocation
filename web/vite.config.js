import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.runtime/**'] },
    proxy: { '/api': 'http://127.0.0.1:3000' },
  },
  build: {
    rollupOptions: {
      output: {
        // Pulling shared gameplay rules into a 3D chunk would preload
        // the renderer and all skeletons before the first menu click.
        onlyExplicitManualChunks: true,
        manualChunks(id) {
          if (
            /\/src\/(confluence-(art|basin|view|rules)|metalwork|engraving|moonrays|airlock-art)\.js$/.test(
              id,
            )
          )
            return 'confluence'
          if (id.endsWith('/src/creatures.js') || id.endsWith('/src/watch-surface.js')) return 'creatures'
          if (id.endsWith('/three.core.js')) return 'three-core'
          if (id.endsWith('/three.module.js')) return 'three-renderer'
        },
      },
    },
  },
})
