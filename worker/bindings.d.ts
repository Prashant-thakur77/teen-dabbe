import type { Env as AppEnv } from './env.ts'

declare global {
  namespace Cloudflare {
    interface Env extends AppEnv {}
    interface GlobalProps {
      mainModule: typeof import('./index.ts')
      durableNamespaces: 'ComicRoom' | 'Ledger' | 'Gate'
    }
  }
}
