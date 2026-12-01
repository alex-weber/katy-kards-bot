/**
 * Word lists for the deck-name / nickname filter (see deckName.js).
 *
 * Entry syntax:
 *   word     – the whole token must match
 *   word*    – the token starts with it
 *   two words – a phrase: consecutive whole tokens
 *   CJK text  – matched as a substring of the joined text (no word breaks)
 *
 * Entries are folded the same way as the input (lowercase, accents stripped),
 * so write them without accents. Keep false positives in mind: a prefix entry
 * also hits every longer word ("fick*" would block "fickle"), so most entries
 * here are exact words. tests/deckName.test.js lists the innocent words that
 * must keep passing.
 */

//always blocked, also on Adult Servers
const slurs = [
    //English
    'nigger*', 'nigga*', 'faggot*', 'fag', 'fags', 'kike*', 'chink*', 'spic',
    'spics', 'wetback*', 'tranny*', 'retard*', 'coon', 'coons', 'gook*',
    'raghead*', 'towelhead*', 'sandnigger*', 'beaner*', 'dyke*', 'jap', 'japs',
    //hate codes and phrases
    '1488', 'heil hitler', 'sieg heil', 'white power', 'gas the jews',
    //German
    'neger*', 'kanake*', 'kanacke*', 'schwuchtel*', 'judensau', 'kameltreiber*',
    //Spanish
    'maricon*', 'sudaca*', 'negrata',
    //French
    'bougnoul*', 'youpin*', 'pede', 'negre',
    //Italian
    'frocio', 'froci', 'frocia',
    //Portuguese
    'viado', 'viados',
    //Polish
    'ciapaty', 'ciapate', 'ciapaci',
    //Russian
    'пидор*', 'пидар*', 'жид', 'жиды', 'жидов*', 'хач', 'хачи', 'чурка', 'чурки',
    'чурок',
    //Chinese / Korean
    '支那', '黑鬼', '尼哥', '짱깨', '쪽바리',
]

//blocked unless the server is marked as an Adult Server
const profanity = [
    //English
    'fuck*', 'motherfuck*', 'fck', 'fuk', 'shit*', 'bitch*', 'cunt*',
    'cock', 'cocks', 'cocksuck*', 'dick', 'dicks', 'dickhead*', 'pussy',
    'pussies', 'asshole*', 'arsehole*', 'ass', 'asses', 'arse', 'bastard*',
    'whore*', 'slut*', 'porn*', 'penis', 'vagina', 'anal', 'anus', 'dildo*',
    'blowjob*', 'handjob*', 'rimjob*', 'cum', 'cumshot*', 'jizz*', 'tits',
    'titty', 'titties', 'boob', 'boobs', 'rape', 'raped', 'rapist*', 'raping',
    'wank*', 'twat*', 'bollock*', 'piss', 'pissed', 'pissing', 'pisses',
    'sex', 'sexy', 'nude', 'nudes', 'horny', 'hentai', 'milf',
    //German
    'scheisse*', 'fick', 'ficken', 'fickt', 'ficker', 'gefickt', 'fotze*',
    'hure', 'huren*', 'hurensohn*', 'arschloch*', 'wichser*', 'schlampe*',
    'muschi*',
    //Spanish
    'puta', 'putas', 'puto', 'putos', 'mierd*', 'joder', 'cabron*', 'pendej*',
    'verga', 'vergas', 'chinga*',
    //French
    'putain*', 'merde*', 'salope*', 'connard*', 'connasse*', 'encule*',
    //Italian
    'cazzo*', 'vaffanculo*', 'stronz*',
    //Polish
    'kurw*', 'chuj*', 'huj*', 'pierdol*', 'jebac', 'jebany', 'jebana',
    'jebane', 'jebie', 'spierdal*',
    //Portuguese
    'caralho*', 'buceta*', 'merda', 'foda', 'fodase', 'foder',
    //Russian
    'бля*', 'хуй*', 'хуя*', 'хуе*', 'пизд*', 'ебат*', 'ебан*', 'ебал*', 'ебу',
    'еблан*', 'заеб*', 'выеб*', 'уеб*', 'сука', 'суки', 'сучка', 'сучара',
    'мудак*', 'мудил*', 'говно*', 'залуп*', 'шлюх*',
    //Chinese / Korean / Japanese
    '操你', '肏', '屄', '傻逼', '傻屄', '鸡巴', '雞巴', '婊子', '你妈', '他妈的',
    '妈逼', '씨발', '시발', '병신', '개새끼', '좆', 'ちんこ', 'まんこ', 'ちんぽ',
    'セックス', 'ファック',
]

module.exports = {slurs, profanity}
