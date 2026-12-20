import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import packageJson from './package.json' with { type: 'json' }
import { readGitCommit } from './scripts/gitCommit.ts'

function normalizeBasePath(value?: string): string {
    if (!value) return ''

    const trimmed = value.trim()

    if (!trimmed) return ''

    const withLeadingSlash = trimmed.startsWith('/')
        ? trimmed
        : `/${trimmed}`

    return withLeadingSlash.replace(/\/+$/, '')
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '')
    const basePath = normalizeBasePath(env.VITE_BASE_PATH)
    const apiProxyTarget = env.VITE_API_PROXY_TARGET
    const apiProxyPath = env.VITE_API_PROXY_PATH

    return {
        base: basePath ? `${basePath}/` : '/',
        plugins: [react()],
        define: {
            'import.meta.env.VITE_APP_VERSION': JSON.stringify(packageJson.version),
            'import.meta.env.VITE_APP_COMMIT': JSON.stringify(readGitCommit('.git')),
        },
        optimizeDeps: {
            include: ['@ant-design/plots'],
        },
        build: {
            // @ant-design/plots bundles all of G2 (~1.5 MB, ~420 kB gzip).
            // Pages import it lazily, so it already gets its own chunk. Do not
            // group it by hand: that made two chunks import each other and
            // left the page blank. The limit is set just above that chunk so
            // any other oversized chunk still warns.
            chunkSizeWarningLimit: 1500,
        },
        server:
            apiProxyTarget && apiProxyPath
                ? {
                      proxy: {
                          [apiProxyPath]: {
                              target: apiProxyTarget,
                              changeOrigin: true,
                              secure: true,
                          },
                      },
                  }
                : undefined,
    }
})
