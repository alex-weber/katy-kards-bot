const {
    isBlocked,
    cleanText,
    safeLabel,
    splitDeckInput,
    deckLabels,
    labelsKey,
} = require('../src/tools/deckName')

describe('splitDeckInput', () => {
    test('takes the name after the code', () => {
        expect(splitDeckInput('!%%42|abc;def;ghi My Rush Deck', '!'))
            .toEqual({code: '%%42|abc;def;ghi', name: 'My Rush Deck'})
    })

    test('takes the name before the code when nothing follows, without the prefix', () => {
        expect(splitDeckInput('!My Rush Deck %%42|abc;def', '!'))
            .toEqual({code: '%%42|abc;def', name: 'My Rush Deck'})
    })

    test('splits a builder link from its name', () => {
        const link = 'https://www.kards.com/decks/deck-builder?hash=%%42|abc;def'
        expect(splitDeckInput(link + ' Tank Spam')).toEqual({code: link, name: 'Tank Spam'})
    })

    test('a bare code has no name', () => {
        expect(splitDeckInput('%%42|abc;def')).toEqual({code: '%%42|abc;def', name: ''})
    })

    test('text without a code is passed through as the code', () => {
        expect(splitDeckInput(' hello ')).toEqual({code: 'hello', name: ''})
        expect(splitDeckInput(undefined)).toEqual({code: '', name: ''})
    })
})

describe('cleanText', () => {
    test('drops links, mentions, custom emoji and @everyone', () => {
        expect(cleanText('Rush https://evil.example/x <@123> <@&45> <#67> <:kek:890> @everyone Deck'))
            .toBe('Rush Deck')
    })

    test('flattens zalgo', () => {
        const zalgo = 'Z' + '́̂̃̄̅̆'
        expect(Array.from(cleanText(zalgo)).length).toBeLessThanOrEqual(3)
    })

    test('limits the length', () => {
        expect(cleanText('a'.repeat(100))).toHaveLength(32)
        expect(cleanText('a'.repeat(100), 10)).toHaveLength(10)
    })

    test('non-strings become empty', () => {
        expect(cleanText(null)).toBe('')
        expect(cleanText(42)).toBe('')
    })
})

describe('isBlocked', () => {
    test.each([
        'fuck this deck', 'Sh1t Deck', 'f u c k', 'fuuuuck', 'Scheiße', 'kurwa mać',
        'a$$hole', 'сука', '傻逼',
    ])('blocks profanity: %s', text => {
        expect(isBlocked(text)).toBe(true)
    })

    test.each(['nigger', 'n1gger', 'faggot deck', '1488', 'Sieg Heil'])('blocks slurs: %s', text => {
        expect(isBlocked(text)).toBe(true)
        expect(isBlocked(text, {adult: true})).toBe(true)
    })

    test('an adult server lets profanity through', () => {
        expect(isBlocked('fuck this deck', {adult: true})).toBe(false)
        expect(isBlocked('Scheiße', {adult: true})).toBe(false)
    })

    test.each([
        'Assault', 'Cockpit', 'Scunthorpe', 'Shell', 'Class', 'Dickens', 'Analysis',
        'Bob', 'Booby trap', 'Pissarro', 'Vergangenheit', 'fickle', 'Japan',
        'Hellcat', 'Assassin', 'Sussex', 'Essex', 'Cumberland', 'Spitfire',
        'Blitzkrieg 1944', 'Soviet Guards',
    ])('lets innocent words pass: %s', text => {
        expect(isBlocked(text)).toBe(false)
    })
})

describe('safeLabel', () => {
    test('returns the cleaned text', () => {
        expect(safeLabel('  Rush   Deck  ')).toEqual({text: 'Rush Deck', filtered: false})
    })

    test('a blocked label comes back empty and flagged', () => {
        expect(safeLabel('Shit Deck')).toEqual({text: '', filtered: true})
    })

    test('checks the raw text too, so dropped symbols still count', () => {
        expect(safeLabel('$hit')).toEqual({text: '', filtered: true})
    })

    test('empty input is not flagged', () => {
        expect(safeLabel('')).toEqual({text: '', filtered: false})
    })
})

describe('deckLabels', () => {
    test('filters name and nickname independently', () => {
        expect(deckLabels({name: 'Shit Deck', sharedBy: 'Katy'}))
            .toEqual({name: '', sharedBy: 'Katy', adult: false, filtered: true})
    })

    test('adult servers keep profane names', () => {
        expect(deckLabels({name: 'Shit Deck', sharedBy: 'Katy', adult: true}))
            .toEqual({name: 'Shit Deck', sharedBy: 'Katy', adult: true, filtered: false})
    })
})

describe('labelsKey', () => {
    test('is empty without labels', () => {
        expect(labelsKey(null)).toBe('')
        expect(labelsKey({name: '', sharedBy: '', adult: false})).toBe('')
    })

    test('is stable and distinguishes labels', () => {
        const a = labelsKey({name: 'Rush', sharedBy: 'Katy'})
        expect(a).toMatch(/^[0-9a-f]{10}$/)
        expect(labelsKey({name: 'Rush', sharedBy: 'Katy'})).toBe(a)
        expect(labelsKey({name: 'Rush', sharedBy: 'Alex'})).not.toBe(a)
    })
})
