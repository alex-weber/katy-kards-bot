jest.mock('../src/games/topDeck', () => ({topDeck: jest.fn()}))
jest.mock('../src/controller/canvasManager', () => ({drawBattlefield: jest.fn(async () => 'battle.png')}))
jest.mock('fs', () => ({rm: jest.fn()}))

const {topDeck} = require('../src/games/topDeck')
const {handleTD} = require('../src/games/topDeckController')

describe('handleTD', () => {
    test('the opponent ping allows a mention of exactly that player', async () => {
        topDeck.mockResolvedValueOnce({state: 'finished', player1: '111', log: 'log'})
        const send = jest.fn(async () => ({}))
        const message = {channelId: 'c1', channel: {send}}

        await handleTD({discordId: '222'}, 'td', message)

        const ping = send.mock.calls[2][0]
        expect(ping).toEqual({content: '<@111>', allowedMentions: {users: ['111']}})
    })
})
