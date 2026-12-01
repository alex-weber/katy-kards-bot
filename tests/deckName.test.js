const {
    isBlocked,
    cleanText,
    safeLabel,
    splitDeckInput,
    guessDeckName,
    deckLabels,
    deckNameLog,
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

//a /search reply of the bot, copied back by a user (real report, 5.14.0)
const pastedExport = [
    'Requested by JustBore (stuart PL suppremacy): BRIT/US AIR',
    'Major power: britain',
    'Ally: usa',
    'HQ: ALEXANDRIA',
    'britain',
    '3x (1K) CLOSE AIR SUPPORT',
    '2x (2K) SPITFIRE',
    'usa',
    '2x (3K) P-47 THUNDERBOLT',
    '%%25|060c0F1a1DbqsRwbyP;08171L1td7dddfdiotsCsDwc;07gg;',
].join('\n')
const pastedCode = '%%25|060c0F1a1DbqsRwbyP;08171L1td7dddfdiotsCsDwc;07gg;'

describe('guessDeckName', () => {
    test('takes the name line of a pasted export, without the bot attribution', () => {
        expect(guessDeckName(pastedExport.replace(pastedCode, '').trim())).toBe('BRIT/US AIR')
    })

    test('works on the export flattened to one line (slash options)', () => {
        const flat = pastedExport.replace(pastedCode, '').replace(/\n/g, ' ').trim()
        expect(guessDeckName(flat)).toBe('BRIT/US AIR')
    })

    test('an export without an attribution line gives its first line', () => {
        expect(guessDeckName('Desert Rats\nMajor power: britain\nAlly: usa\n3x (1K) SPITFIRE'))
            .toBe('Desert Rats')
    })

    test('strips the attribution in other languages', () => {
        expect(guessDeckName('Запрос от Иван: Красная армия')).toBe('Красная армия')
        expect(guessDeckName('Angefragt von Max: Panzer Rush')).not.toMatch(/Max/)
    })

    //shapes seen in the production logs: lowercase markers, localized HQ and
    //card names, a blank line before each "nation:" block, digits in the name
    const realExports = [
        ['苏法', '苏法\nmajor power: soviet\nally: france\nhq: 斯大林格勒\n\nsoviet:\n' +
            '1x (1k) 冬季战争\n2x (6k) kv-1 1939\n1x (6k) t-34-85 1945'],
        ['苏联卡组 4', '苏联卡组 4\nmajor power: soviet\nally: usa\nhq: 库尔斯克\n\nsoviet:\n1x (1k) 冬季战争'],
        ['競技場卡組', '競技場卡組\nmajor power: usa\nally: finland\nhq: 中途島\n\nusa:\n' +
            '2x (1k) 奎寧\n1x (5k) m4 螢火蟲 pl\n\nfinland:\n1x (1k) 第 15 輕步兵支隊'],
    ]

    test.each(realExports)('real export "%s", multi-line and flattened', (name, text) => {
        expect(guessDeckName(text)).toBe(name)
        expect(guessDeckName(text.replace(/\n+/g, ' '))).toBe(name)
        expect(splitDeckInput(text + '\n' + pastedCode)).toEqual({code: pastedCode, name})
    })

    test('an export without a name line gives no name', () => {
        expect(guessDeckName('major power: usa ally: finland 2x (1k) 奎寧')).toBe('')
    })

    test('leaves plain names alone', () => {
        expect(guessDeckName('My Rush Deck')).toBe('My Rush Deck')
        expect(guessDeckName('Note: aggro')).toBe('Note: aggro')
        expect(guessDeckName('')).toBe('')
        expect(guessDeckName(undefined)).toBe('')
    })
})

describe('splitDeckInput on a pasted export', () => {
    test('finds the code and the real deck name', () => {
        expect(splitDeckInput(pastedExport)).toEqual({code: pastedCode, name: 'BRIT/US AIR'})
    })

    test('the same, flattened to one line', () => {
        expect(splitDeckInput(pastedExport.replace(/\n/g, ' ')))
            .toEqual({code: pastedCode, name: 'BRIT/US AIR'})
    })
})

describe('deckNameLog', () => {
    test('logs the name on one line, longer than the image takes', () => {
        const long = 'A very long deck name that goes well past thirty-two characters'
        expect(deckNameLog(long)).toEqual({name: long})
        expect(deckNameLog('苏联卡组 4\nmajor power: soviet')).toEqual({name: '苏联卡组 4 major power: soviet'})
    })

    test('no name, no field', () => {
        expect(deckNameLog('')).toEqual({})
        expect(deckNameLog(undefined)).toEqual({})
    })

    test('a filtered name is only marked, never written out', () => {
        expect(deckNameLog('fuck rush')).toEqual({nameFiltered: true})
        expect(deckNameLog('fuck rush', {adult: true})).toEqual({name: 'fuck rush'})
    })
})
