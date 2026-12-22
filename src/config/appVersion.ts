// Both are set at build time by vite.config.ts.
export const appVersion: string = import.meta.env.VITE_APP_VERSION

/** The short git commit, or null when the build had no .git files. */
export const appCommit: string | null = import.meta.env.VITE_APP_COMMIT
