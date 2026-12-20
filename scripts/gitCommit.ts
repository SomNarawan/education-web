// Reads the checked-out commit from the .git files instead of running git,
// which the Docker build image does not have. .dockerignore lets through only
// the files read here.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const SHORT_HASH_LENGTH = 7
const REF_PREFIX = 'ref: '

/** The short commit hash, or null when there are no .git files. */
export function readGitCommit(gitDirectory: string): string | null {
    const read = (file: string) => {
        const path = join(gitDirectory, file)

        return existsSync(path) ? readFileSync(path, 'utf8').trim() : ''
    }

    const readRef = (ref: string) => {
        // git moves refs that rarely change into packed-refs.
        const packedLine = read('packed-refs')
            .split('\n')
            .find((line) => line.trim().endsWith(` ${ref}`))

        return read(ref) || (packedLine ?? '')
    }

    const head = read('HEAD')
    // On a branch, HEAD names the ref that holds the hash.
    const hash = head.startsWith(REF_PREFIX)
        ? readRef(head.slice(REF_PREFIX.length))
        : head

    return /^[0-9a-f]{40}/.test(hash) ? hash.slice(0, SHORT_HASH_LENGTH) : null
}
