import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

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
        optimizeDeps: {
            include: ['@ant-design/plots'],
        },
        build: {
            // @ant-design/plots bundles all of G2 (~1 MB, ~290 kB gzip). It
            // sits in its own "charts" chunk, loaded only by the pages that
            // draw charts and cached once for all of them; start-up loads
            // about 260 kB gzip without it. The limit is set just above that
            // chunk so any other oversized chunk still warns.
            chunkSizeWarningLimit: 1100,
            rolldownOptions: {
                output: {
                    codeSplitting: {
                        groups: [
                            {
                                name: 'charts',
                                test: /node_modules[\\/](@ant-design[\\/]plots|@antv)[\\/]/,
                                // Leave shared helpers (used by antd too) where
                                // they were, or start-up would load this chunk.
                                includeDependenciesRecursively: false,
                            },
                        ],
                    },
                },
            },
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
