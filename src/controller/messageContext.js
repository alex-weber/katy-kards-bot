const bot = require("./bot")
const {cacheKeyPrefix} = require("./messageCache")
const {getUser, updateUser} = require("../database/db")
const {
    getLanguageByInput,
    defaultLanguage,
} = require("../tools/language")
const {isEnglishOnlyChannel} = require("../tools/search")
const {requiresTermsAcceptance} = require("./commands/termsCommands")

//refresh window for the cached user record
const userExp = process.env.REDIS_EXP_USER || 60 * 60 * 24 * 7 // 7 days

/**
 * Resolve the command cache key and, for button presses, rewrite the
 * message content from the cached command.
 *
 * @param message
 * @param redis
 * @param prefix
 * @returns {Promise<{cmdCacheKey: string, stop?: boolean}>}
 */
async function resolveButtonCommand(message, redis, prefix)
{
    let cmdCacheKey = 'command:'
    if (!message.buttonId) {
        cmdCacheKey += 'next_button_' +
            bot.parseCommand(prefix, message.content).replace(' ', '_')
    }
    if (message.buttonId) {
        const isAltArtButton =
            message.buttonId.startsWith('next_button_alt')
        if (isAltArtButton) {
            message.content =
                message.buttonId.replace('next_button_', prefix)
            message.language = defaultLanguage
        } else {
            cmdCacheKey += message.buttonId
            const result = await redis.json.get(cmdCacheKey, '$')
            if (!result || !result.command) return {cmdCacheKey, stop: true}
            message.content = result.command
            message.language = result.language
        }

        message.author.bot = false
    }

    return {cmdCacheKey}
}

/**
 * Load the user from cache, or from the DB and warm the cache.
 *
 * @param message
 * @param redis
 * @returns {Promise<*>}
 */
async function loadUser(message, redis)
{
    let user
    const userId = message.author.id.toString()
    const userKey = cacheKeyPrefix + 'user:' + userId
    const userName = message.author.username || null
    const cachedUser = await redis.json.get(userKey, '$')
    //a cached account without a name goes back to the DB once, so the name
    //gets saved there too (slash commands and buttons never reach
    //ensureUserName)
    const missingName = cachedUser && !cachedUser.name && userName
    if (!cachedUser || !cachedUser.hasOwnProperty('id') || missingName) {
        user = await getUser(userId, userName)
        await redis.json.set(userKey, '$', user)
        await redis.expire(userKey, userExp)
    } else {
        user = cachedUser
    }

    return user
}

/**
 * Whether the user is blocked from using the bot outright. Users who still
 * need to accept the Terms of Service ('pending'/'declined') are not counted
 * as blocked here — the terms gate handles them separately so they can read
 * the policy and accept.
 *
 * @param user
 * @returns {boolean}
 */
function isUserBlocked(user)
{
    return user.status !== 'active' && !requiresTermsAcceptance(user)
}

/**
 * React and reply for blocked users.
 *
 * @param user
 * @param message
 * @returns {boolean} true when the user is blocked (stop processing)
 */
function checkUserStatus(user, message)
{
    if (!isUserBlocked(user)) return false

    console.log('blocked user\n', user)
    if (user.mode) message.channel.send(user.mode)

    return true
}

/**
 * Persist the Discord username on first contact.
 *
 * @param user
 * @param message
 * @returns {Promise<void>}
 */
async function ensureUserName(user, message)
{
    if (!user.name) {
        user.name = message.author.username
        await updateUser(user)
    }
}

/**
 * Resolve the language to use for this command.
 *
 * @param ctx
 * @returns {Promise<string>}
 */
async function resolveLanguage(ctx)
{
    const {message, redis, user, command} = ctx
    const userId = message.author.id.toString()
    const userKey = cacheKeyPrefix + 'user:' + userId

    let language = user.language
    //use the message language if it's the "next" button
    if (message.buttonId) language = message.language
    //set user language to russian if they type in cyrillic
    //(not for deck codes/links: a deck name may be cyrillic)
    const isDeck = bot.isDeckCode(command) || bot.isDeckLink(command)
    if (!isDeck && getLanguageByInput(command) === 'ru' && language !== 'ru') {
        user.language = 'ru'
        console.time('updateUser' + userId)
        await updateUser(user)
        //change user language to ru
        await redis.json.set(userKey, '$.language', 'ru')
        await redis.expire(userKey, userExp) //refresh expiration
        console.timeEnd('updateUser' + userId)
        language = 'ru'
    }
    //switch to English for English only channels
    if (isEnglishOnlyChannel(message) && language !== 'en') {
        language = 'en'
    }

    return language
}

module.exports = {
    resolveButtonCommand,
    loadUser,
    isUserBlocked,
    checkUserStatus,
    ensureUserName,
    resolveLanguage,
}
