
const https = require('https')
const {Telegraf, Input, Markup } = require('telegraf')
const {message} = require('telegraf/filters')

//Node gives each address of a host only 250ms to connect before it tries the
//next one. Heroku has no IPv6, so a single slow IPv4 connect to Telegram failed
//the whole call with an empty ETIMEDOUT. Same agent as Telegraf's own default
//otherwise.
const CONNECT_ATTEMPT_TIMEOUT_MS = 5000
const telegramAgent = new https.Agent({
    keepAlive: true,
    keepAliveMsecs: 10000,
    autoSelectFamilyAttemptTimeout: CONNECT_ATTEMPT_TIMEOUT_MS,
})

let telegramClient = false
if (process.env.TELEGRAM_TOKEN !== undefined) {
    telegramClient = new Telegraf(process.env.TELEGRAM_TOKEN,
        {telegram: {agent: telegramAgent}})
}
const telegramMessage = message

function onTelegramError(err) {
    console.error('telegramAPI error occurred:', err)

    if (err.on?.payload?.chat_id) {
        telegramClient.telegram
            .sendMessage(err.on.payload.chat_id, 'Error: file upload failed')
            .then()
    }
}

/**
 *
 * @param files
 * @returns {*[]}
 */
function getMediaGroup(files) {
    const mediaGroup = []

    for (const value of files) {
        if (!value.attachment) continue

        mediaGroup.push({
            type: 'photo',
            media: value.isTelegramFileId
                ? value.attachment
                : Input.fromLocalFile(value.attachment),
            caption: value.description || ''
        })
    }

    return mediaGroup
}

module.exports = {
    telegramClient,
    telegramMessage,
    getMediaGroup,
    onTelegramError,
    Input,
    Markup,
}