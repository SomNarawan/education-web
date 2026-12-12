import { defineConfig } from 'vitest/config'

// Unit tests for pure logic.
// Run them with `npm test`, which goes through scripts/vitest.mjs.
export default defineConfig({
    test: {
        include: ['src/**/*.test.ts'],
        environment: 'node',
    },
})
