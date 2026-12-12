/* eslint-disable no-console -- the one place the app writes to the console */

/**
 * Logs the underlying failure for developers, including in production.
 */
export function logError(...args: unknown[]): void {
    console.error(...args)
}

/** Development-only diagnostics; silent in production builds. */
export function logDebug(...args: unknown[]): void {
    if (import.meta.env.DEV) {
        console.log(...args)
    }
}
