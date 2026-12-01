import { defineConfig } from 'vitest/config'

// Unit tests for pure logic. Browser tests live in tests/e2e (Playwright).
// Run them with `npm test`, which goes through scripts/vitest.mjs.
export default defineConfig({
    test: {
        include: ['src/**/*.test.ts'],
        environment: 'node',
    },
})
