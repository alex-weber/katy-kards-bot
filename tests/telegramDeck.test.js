// Unit tests for delivering a deck on Telegram: the success reaction may only
// follow a complete delivery, and a failed send must be answered and logged as
// failed. Redis and the Telegram context are mocked, so nothing is sent.

jest.mock('../src/database/db', () => ({
    getUser: jest.fn(async () => (
        {id: 7, status: 'active', language: 'en', name: 'alex'})),
    updateUser: jest.fn(async () => true),
    getSynonym: jest.fn(async () => null),
    createMessage: jest.fn(async () => true),
    getProfileStats: jest.fn(),
    createUserAudit: jest.fn(),
}))
jest.mock('../src/tools/search', () => ({getCards: jest.fn(), getFiles: jest.fn()}))
jest.mock('../src/tools/deckRenderer', () => ({renderDeck: jest.fn(async () => 'deck_1')}))
jest.mock('../src/tools/deck', () => ({analyseDeck: jest.fn(async () => '```deck info```')}))
jest.mock('../src/tools/fileManager', () => ({
    getDeckFiles: jest.fn(() => ['1.webp', '2.webp']), deleteDeckFiles: jest.fn(),
}))
jest.mock('../src/tools/imageUpload', () => ({
    downloadImageAsFile: jest.fn(), convertImageToWEBP: jest.fn(),
}))
jest.mock('../src/tools/stats', () => ({getStats: jest.fn()}))
jest.mock('../src/tools/roles', () => ({
    checkRoleCommandLimit: jest.fn(async () => ({allowed: true})),
    checkRoleDeckScreenshotLimit: jest.fn(async () => ({allowed: true})),
}))

const {translate} = require('../src/tools/translation/translator')
const {deleteDeckFiles} = require('../src/tools/fileManager')
const {telegramHandler} = require('../src/controller/telegramHandler')

const code = '%%4a|7Z8C9b;E0F7;F0y9;'
const errorText = translate('en', 'error')

function makeRedis(cached = null) {
    return {
        exists: jest.fn(async () => (cached ? 1 : 0)),
        json: {get: jest.fn(async () => cached)},
    }
}

function makeTgCtx() {
    return {
        update: {message: {
            text: '!' + code,
            from: {id: 42, username: 'alex', is_bot: false},
            chat: {type: 'private'},
        }},
        react: jest.fn(async () => true),
        reply: jest.fn(async () => ({message_id: 1})),
        replyWithPhoto: jest.fn(async () => ({})),
        deleteMessage: jest.fn(async () => true),
    }
}

let logged

beforeEach(() => {
    jest.clearAllMocks()
    logged = []
    jest.spyOn(console, 'log').mockImplementation(line => logged.push(String(line)))
    jest.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
    console.log.mockRestore()
    console.error.mockRestore()
})

const deckLine = () => logged.find(line => line.startsWith('deck'))

describe.each([
    ['fresh', null],
    ['cached', {files: ['id1', 'id2'], content: '```deck info```'}],
])('a %s deck', (name, cached) => {
    test('reacts only after both images arrived', async () => {
        const tgCtx = makeTgCtx()
        await telegramHandler(tgCtx, makeRedis(cached))

        expect(tgCtx.replyWithPhoto).toHaveBeenCalledTimes(2)
        expect(tgCtx.react).toHaveBeenCalledTimes(1)
        expect(tgCtx.react).toHaveBeenCalledWith('👍')
        expect(tgCtx.react.mock.invocationCallOrder[0])
            .toBeGreaterThan(tgCtx.replyWithPhoto.mock.invocationCallOrder[1])
        expect(deckLine()).not.toContain('failed')
    })

    test.each([1, 2])('answers with an error when image %i fails', async nth => {
        const tgCtx = makeTgCtx()
        if (nth === 2) tgCtx.replyWithPhoto.mockResolvedValueOnce({})
        tgCtx.replyWithPhoto.mockRejectedValueOnce(new Error('ETIMEDOUT'))
        await telegramHandler(tgCtx, makeRedis(cached))

        expect(tgCtx.react).not.toHaveBeenCalled()
        expect(tgCtx.reply).toHaveBeenLastCalledWith(errorText)
        expect(deckLine()).toContain('send failed')
    })
})

test('a failing error reply still cleans up and logs', async () => {
    const tgCtx = makeTgCtx()
    tgCtx.replyWithPhoto.mockRejectedValue(new Error('ETIMEDOUT'))
    tgCtx.reply.mockResolvedValueOnce({message_id: 1})
        .mockRejectedValue(new Error('ETIMEDOUT'))
    await telegramHandler(tgCtx, makeRedis())

    expect(tgCtx.deleteMessage).toHaveBeenCalledWith(1)
    expect(deleteDeckFiles).toHaveBeenCalledWith('deck_1')
    expect(deckLine()).toContain('send failed')
})

test('the Telegram client allows slow connects', () => {
    const before = process.env.TELEGRAM_TOKEN
    process.env.TELEGRAM_TOKEN = '1:test'
    try {
        jest.isolateModules(() => {
            const {telegramClient} = require('../src/clients/telegram')
            const {agent} = telegramClient.telegram.options
            expect(agent.options.autoSelectFamilyAttemptTimeout).toBe(5000)
            expect(agent.options.keepAlive).toBe(true)
        })
    } finally {
        if (before === undefined) delete process.env.TELEGRAM_TOKEN
        else process.env.TELEGRAM_TOKEN = before
    }
})
