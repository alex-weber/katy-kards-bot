const mockFindMany = jest.fn(async () => [])
const mockFindUnique = jest.fn()
const mockCreate = jest.fn()
const mockUpdate = jest.fn()
const mockAuditCreate = jest.fn(async () => ({}))

jest.mock('../src/database/prisma', () => ({
    prisma: {
        user: {
            findMany: mockFindMany,
            findUnique: mockFindUnique,
            create: mockCreate,
            update: mockUpdate,
        },
        userAuditLog: {
            create: mockAuditCreate,
        },
    },
}))

const {getUser, getUsers} = require('../src/database/user')

describe('getUsers', () => {
    beforeEach(() => {
        mockFindMany.mockClear()
    })

    test('inactive status filter matches exact inactive status', async () => {
        await getUsers({status: 'inactive'})

        expect(mockFindMany).toHaveBeenCalledWith(expect.objectContaining({
            where: {
                status: { not: 'active' }
            },
        }))
    })

    test('new status filter matches users registered today, not a status', async () => {
        const startOfUtcToday = new Date(Date.UTC(
            new Date().getUTCFullYear(),
            new Date().getUTCMonth(),
            new Date().getUTCDate()
        ))

        await getUsers({status: 'new'})

        const where = mockFindMany.mock.calls[0][0].where
        expect(where.status).toBeUndefined()
        expect(where.createdAt.gte).toBeInstanceOf(Date)
        expect(where.createdAt.gte.getTime()).toBe(startOfUtcToday.getTime())
    })

    test('sorts by role hierarchy, then total command count descending', async () => {
        mockFindMany.mockResolvedValueOnce([
            {id: 1, role: null, _count: {messages: 100}},
            {id: 2, role: 'VIP', _count: {messages: 5}},
            {id: 3, role: 'GOD', _count: {messages: 10}},
            {id: 4, role: 'VIP', _count: {messages: 20}},
            {id: 5, role: 'GOD', _count: {messages: 50}},
            {id: 6, role: 'PRISONER', _count: {messages: 500}},
        ])

        const result = await getUsers()

        expect(result.users.map(user => user.id)).toEqual([5, 3, 4, 2, 1, 6])
    })
})

describe('getUser', () => {
    beforeEach(() => {
        mockFindUnique.mockReset()
        mockCreate.mockReset()
        mockUpdate.mockReset()
        mockAuditCreate.mockClear()
    })

    test('a new account is created with the given name', async () => {
        mockFindUnique.mockResolvedValueOnce(null)
        mockCreate.mockImplementationOnce(async ({data}) => ({id: 7, ...data}))

        const user = await getUser('123', 'alice')

        expect(mockCreate.mock.calls[0][0].data.name).toBe('alice')
        expect(user.name).toBe('alice')
        expect(mockAuditCreate).toHaveBeenCalledTimes(1)
    })

    test('an existing nameless account gets the name filled in', async () => {
        mockFindUnique.mockResolvedValueOnce({id: 7, discordId: '123', name: null})
        mockUpdate.mockImplementationOnce(async ({data}) => ({id: 7, discordId: '123', ...data}))

        const user = await getUser('123', 'alice')

        expect(mockUpdate).toHaveBeenCalledWith({where: {id: 7}, data: {name: 'alice'}})
        expect(user.name).toBe('alice')
    })

    test('an existing name is never overwritten', async () => {
        mockFindUnique.mockResolvedValueOnce({id: 7, discordId: '123', name: 'old'})

        const user = await getUser('123', 'alice')

        expect(mockUpdate).not.toHaveBeenCalled()
        expect(user.name).toBe('old')
    })

    test('without a name a new account still gets created', async () => {
        mockFindUnique.mockResolvedValueOnce(null)
        mockCreate.mockImplementationOnce(async ({data}) => ({id: 8, ...data}))

        const user = await getUser('456')

        expect(user.name).toBeNull()
        expect(mockUpdate).not.toHaveBeenCalled()
    })
})
