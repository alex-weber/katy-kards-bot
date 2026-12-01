const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const {slurs, profanity} = require('./badWords')

/**
 * Deck names and "shared by" nicknames come straight from users and end up
 * drawn on a public image, so they are cleaned and run through a word filter
 * first. The filter has two lists: slurs are blocked everywhere, profanity and
 * sexual words are blocked unless the Discord server is an "Adult Server".
 */

const deckCodeRegEx = /%%(\d{2,3}|\d{1}a)\|(\w*;){1,3}\w*/
const leet = {0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's'}
const cjk = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u

/**
 * Lowercase and strip accents, so "Schéiße" and "scheisse" compare alike.
 *
 * @param text
 * @returns {string}
 */
function fold(text)
{
    return String(text)
        .normalize('NFKD')
        .replace(/\p{M}/gu, '')
        .replace(/ß/g, 'ss')
        .toLowerCase()
}

/**
 * The words of a text, folded, with leetspeak undone in words that have a
 * letter in them ("sh1t" -> "shit", while "1488" stays a number).
 *
 * @param text
 * @returns {string[]}
 */
function tokenize(text)
{
    const tokens = fold(text).match(/[\p{L}\p{N}@$]+/gu) || []

    return tokens.map(token => /\p{L}/u.test(token)
        ? token.replace(/[013457@$]/g, c => leet[c])
        : token.replace(/[@$]/g, c => leet[c]))
}

/**
 * Every spelling of the text's words worth checking: the words themselves,
 * spaced-out letters joined back ("f u c k"), and stretched letters squeezed
 * ("fuuuck"). Squeezing only applies to a run of 3+ letters, otherwise "Bob"
 * would read as "boob" the other way round.
 *
 * @param tokens
 * @returns {Set<string>}
 */
function variants(tokens)
{
    const words = new Set(tokens)
    let run = []
    for (const token of [...tokens, '']) {
        if (token.length === 1) {
            run.push(token)
            continue
        }
        if (run.length >= 3) words.add(run.join(''))
        run = []
    }
    for (const word of [...words]) {
        if (!/(\p{L})\1\1/u.test(word)) continue
        words.add(word.replace(/(\p{L})\1+/gu, '$1'))
        words.add(word.replace(/(\p{L})\1+/gu, '$1$1'))
    }

    return words
}

/**
 * @param list
 * @returns {{exact: Set<string>, prefixes: string[], phrases: string[], substrings: string[]}}
 */
function compile(list)
{
    const compiled = {exact: new Set(), prefixes: [], phrases: [], substrings: []}
    for (const entry of list) {
        const folded = fold(entry).trim()
        if (cjk.test(folded)) compiled.substrings.push(folded.replace(/\s+/g, ''))
        else if (folded.includes(' ')) compiled.phrases.push(' ' + folded + ' ')
        else if (folded.endsWith('*')) compiled.prefixes.push(folded.slice(0, -1))
        else compiled.exact.add(folded)
    }

    return compiled
}

const compiledSlurs = compile(slurs)
const compiledProfanity = compile(profanity)

/**
 * @param compiled
 * @param tokens
 * @param words
 * @returns {boolean}
 */
function matches(compiled, tokens, words)
{
    for (const word of words) {
        if (compiled.exact.has(word)) return true
        if (compiled.prefixes.some(prefix => word.startsWith(prefix))) return true
    }
    const sentence = ' ' + tokens.join(' ') + ' '
    if (compiled.phrases.some(phrase => sentence.includes(phrase))) return true
    const joined = tokens.join('')

    return compiled.substrings.some(part => joined.includes(part))
}

/**
 * Whether the text contains a blocked word. Slurs are always blocked;
 * profanity only when the place is not marked adult.
 *
 * @param text
 * @param adult
 * @returns {boolean}
 */
function isBlocked(text, {adult = false} = {})
{
    if (!text) return false
    const tokens = tokenize(text)
    if (!tokens.length) return false
    const words = variants(tokens)
    if (matches(compiledSlurs, tokens, words)) return true

    return !adult && matches(compiledProfanity, tokens, words)
}

/**
 * Turn raw user text into something safe to draw: no links, mentions or
 * emoji codes, only letters, digits and common punctuation, no stacked
 * combining marks ("zalgo"), at most `maxLength` characters.
 *
 * @param raw
 * @param maxLength
 * @returns {string}
 */
function cleanText(raw, maxLength = 32)
{
    if (typeof raw !== 'string') return ''
    const text = raw.normalize('NFKC')
        .replace(/\b(?:https?:\/\/|www\.)\S+/gi, ' ')
        .replace(/<(?:@[!&]?|#)\d+>/g, ' ')
        .replace(/<a?:\w+:\d+>/g, ' ')
        .replace(/@(?:everyone|here)\b/gi, ' ')
        .replace(/[^\p{L}\p{N}\p{M} \-'.,&()!?\/#+:_]/gu, ' ')
        .replace(/(\p{M}{2})\p{M}+/gu, '$1')
        .replace(/\s+/g, ' ')
        .trim()

    return Array.from(text).slice(0, maxLength).join('').trim()
}

/**
 * Clean a label and check it against the filter. A blocked label comes back
 * empty, with `filtered` set so the caller can tell the user why.
 *
 * @param raw
 * @param adult
 * @param maxLength
 * @returns {{text: string, filtered: boolean}}
 */
function safeLabel(raw, {adult = false, maxLength = 32} = {})
{
    const text = cleanText(raw, maxLength)
    if (!text) return {text: '', filtered: false}
    //the raw text too: cleaning drops "$" and "@", which can spell letters
    if (isBlocked(text, {adult}) || isBlocked(raw, {adult}))
        return {text: '', filtered: true}

    return {text, filtered: false}
}

/**
 * Split a deck message into the deck code / link and the name the user wrote
 * next to it: "!%%42|abc;def My Rush Deck" -> code + "My Rush Deck". The name
 * is taken from after the code, or from before it when nothing follows.
 *
 * @param content the raw message text
 * @param prefix the command prefix, stripped from a name written before the code
 * @returns {{code: string, name: string}}
 */
function splitDeckInput(content, prefix = '')
{
    const text = typeof content === 'string' ? content : ''
    let code
    let before
    let after
    //the link first: a builder link carries the code in its query string
    const linkAt = text.indexOf('https://www.kards.com/')
    const match = linkAt === -1 ? deckCodeRegEx.exec(text) : null
    if (linkAt !== -1) {
        const end = text.slice(linkAt).search(/\s/)
        code = end === -1 ? text.slice(linkAt) : text.slice(linkAt, linkAt + end)
        before = text.slice(0, linkAt)
        after = end === -1 ? '' : text.slice(linkAt + end)
    } else if (match) {
        code = match[0]
        before = text.slice(0, match.index)
        after = text.slice(match.index + code.length)
    } else {
        return {code: text.trim(), name: ''}
    }
    before = before.trim()
    while (prefix && before.startsWith(prefix)) before = before.slice(prefix.length).trim()

    return {code, name: guessDeckName(after.trim() || before)}
}

const escapeRegEx = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * The bot's own "Requested by {{name}}: {{query}}" line in every language, as
 * regexes that capture the query: a reply of the bot copied back must not
 * name the deck after whoever asked for it the first time.
 */
const attributionLines = (() => {
    const dir = path.join(__dirname, 'translation', 'locales')
    const lines = []
    let languages = []
    try {
        languages = fs.readdirSync(dir)
    } catch {
        return lines
    }
    for (const language of languages) {
        try {
            const template = JSON.parse(fs.readFileSync(
                path.join(dir, language, 'translation.json'), 'utf8')).requestedByQuery
            if (!template) continue
            const [before, rest] = template.split('{{name}}')
            const [between] = rest.split('{{query}}')
            lines.push(new RegExp('^\\s*' + escapeRegEx(before) + '.+?' +
                escapeRegEx(between.trim()) + '\\s*', 'u'))
        } catch {
            //a broken locale file must not break deck names
        }
    }

    return lines
})()

//the in-game "copy deck" text: name line, nations, HQ, then "3x (1K) CARD" lines
const exportMarker = /(?:^|\s)(?:major power|ally|hq)\s*:|\b\d+x\s*\(\d+k\)/i

/**
 * The deck name out of a pasted KARDS deck export (or the bot's echo of one):
 * only its first line, without a leading "Requested by …:" and without the
 * nation/card list that follows. Slash command options arrive on one line, so
 * the list is also cut where its first "Major power:" starts. Any other text
 * comes back unchanged.
 *
 * @param text
 * @returns {string}
 */
function guessDeckName(text)
{
    if (!text) return ''
    let name = text
    for (const line of attributionLines) {
        if (line.test(name)) {
            name = name.replace(line, '')
            break
        }
    }
    if (name === text && !exportMarker.test(text)) return text
    name = name.split(/\r?\n/)[0]
    const listAt = name.search(exportMarker)
    if (listAt !== -1) name = name.slice(0, listAt)

    return name.trim()
}

/**
 * The deck name and the "shared by" nickname for the image, both filtered.
 *
 * @param name raw deck name, if the user gave one
 * @param sharedBy raw display name of whoever shared the deck
 * @param adult whether the server is an Adult Server
 * @returns {{name: string, sharedBy: string, adult: boolean, filtered: boolean}}
 */
function deckLabels({name = '', sharedBy = '', adult = false} = {})
{
    const deckName = safeLabel(name, {adult, maxLength: 32})
    const nick = safeLabel(sharedBy, {adult, maxLength: 32})

    return {
        name: deckName.text,
        sharedBy: nick.text,
        adult: Boolean(adult),
        filtered: deckName.filtered || nick.filtered,
    }
}

/**
 * The deck name for the command log, so the name guessing can be checked
 * against real input: the raw name on one line and cleaned, with room past
 * the 32 characters the image takes (an overlong guess is the thing to spot).
 * A filtered name is only marked, never written out.
 *
 * @param raw the deck name as guessed or typed, before deckLabels
 * @param adult whether the server is an Adult Server
 * @returns {{name?: string, nameFiltered?: boolean}}
 */
function deckNameLog(raw, {adult = false} = {})
{
    const {text, filtered} = safeLabel(raw, {adult, maxLength: 64})
    if (filtered) return {nameFiltered: true}

    return text ? {name: text} : {}
}

/**
 * A short, stable key part for a set of labels, so a cached deck image with
 * one name is never replayed for a request with another.
 *
 * @param labels
 * @returns {string}
 */
function labelsKey(labels)
{
    if (!labels || (!labels.name && !labels.sharedBy && !labels.adult)) return ''

    return crypto.createHash('sha256')
        .update(JSON.stringify([labels.name || '', labels.sharedBy || '', Boolean(labels.adult)]))
        .digest('hex')
        .slice(0, 10)
}

module.exports = {
    fold,
    isBlocked,
    cleanText,
    safeLabel,
    splitDeckInput,
    guessDeckName,
    deckLabels,
    deckNameLog,
    labelsKey,
}
