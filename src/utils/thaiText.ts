const thaiCharacter = /[\u0E00-\u0E7F]/

/**
 * Joins Thai message parts. Thai words run together, but a part that starts
 * or ends with another script (such as "ประเภท Note") needs a space next to
 * the Thai text beside it to stay readable.
 */
export function thaiPhrase(...parts: string[]) {
    return parts.reduce((phrase, part) => {
        if (!phrase || !part) return phrase + part

        const thaiBoundary =
            thaiCharacter.test(phrase.at(-1) ?? '') &&
            thaiCharacter.test(part[0])

        return thaiBoundary ? phrase + part : `${phrase} ${part}`
    }, '')
}
