// Runs Vitest from the canonical spelling of the project path.
//
// On Windows, a folder opened as "c:\..." (as VS Code does) makes Vitest load
// its runner twice, once per drive-letter case, and every suite then fails
// with "Cannot read properties of undefined (reading 'config')".
import { spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const vitestPackage = require.resolve('vitest/package.json')
const vitestBin = realpathSync.native(
    join(dirname(vitestPackage), require(vitestPackage).bin.vitest),
)
const cwd = realpathSync.native(process.cwd())

const { status } = spawnSync(
    process.execPath,
    [vitestBin, ...process.argv.slice(2)],
    { cwd, stdio: 'inherit' },
)

process.exit(status ?? 1)
