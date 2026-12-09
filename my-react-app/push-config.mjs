import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
export function pushAssets(env) {
  const assets = new Map()
  for (const library of ['app', 'messaging']) {
    const file = 'firebase-' + library + '-compat.js'
    assets.set('/push-sdk/' + file, readFileSync(join(dirname(require.resolve('firebase/package.json')), file), 'utf8'))
  }
  const config = Object.fromEntries(Object.entries({
    apiKey: 'API_KEY', authDomain: 'AUTH_DOMAIN', projectId: 'PROJECT_ID',
    storageBucket: 'STORAGE_BUCKET', messagingSenderId: 'MESSAGING_SENDER_ID', appId: 'APP_ID',
  }).map(([key, suffix]) => [key, env['VITE_FIREBASE_' + suffix]]))
  assets.set('/push-sdk/config.js', 'self.journalFirebaseConfig = ' + JSON.stringify(config))
  return {
    name: 'journal-push-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const body = assets.get(req.url?.split('?')[0])
        if (!body) return next()
        res.setHeader('Content-Type', 'application/javascript')
        res.end(body)
      })
    },
    generateBundle() {
      for (const [path, source] of assets) this.emitFile({ type: 'asset', fileName: path.slice(1), source })
    },
  }
}
