## 5.14.6

### Bug Fixes

- Telegram: a slow connection to Telegram should no longer lose a message, photo or reaction. Node allows only 250 ms to connect before it falls back to IPv6, which Heroku does not offer, so one slow connect failed the whole request. The bot now waits up to 5 seconds. On 2026-12-25 a deck request got a 👍 but no images because of a connection timeout.
- Telegram: a deck command gets its 👍 only after both images and the deck info have been delivered. If sending fails, the user now gets an error message instead of silence, and the log line says `send failed`.

## 5.14.5

### Maintenance

- Added `overrides` for `mysql2` (3.27.0), `semver@7` (7.8.6) and `semver@6` (6.3.2) to close the open Dependabot alerts (SQL injection under `NO_BACKSLASH_ESCAPES`, ReDoS in range parsing). All three are transitive and do not affect the bot: `mysql2` comes with prisma but the bot runs on PostgreSQL, and `semver` is only used by dev tools. `npm audit` now reports 0 vulnerabilities.

## 5.14.4

### Bug Fixes

- Top Deck: the ping for the opponent after a finished game showed as `@unknown-user` ("You don't have access to this link") and pinged no one. The "requested by" guard disables every mention on bot posts; this one message now allows a mention of exactly that player.
- New users no longer show as "Unknown" in the users-page change log and the Top Deck ranking. Their Discord username was only saved on the old `!` text commands, so anyone who first used a slash command, a button, the Terms of Service flow or the web login got an account without a name. The name is now saved on every path, and accounts still without one get it on their next interaction.

## 5.14.3

### Bug Fixes

- Telegram: the bot no longer goes silent after a failed start. If Telegram cannot be reached right after a restart, or polling stops on an error, the bot now retries with a growing delay (5s up to 60s) instead of staying offline until a manual restart. On 2026-12-16 a single failed request after the daily dyno restart left Telegram down for about three hours.

### Maintenance

- Node 24.24.0 is now the minimum version (`engines.node`), and the README prerequisites match it.
- Raised the `glob` and `minimatch` overrides to 14.0.9 and 11.0.12 to clear GHSA-3924-r96c-gp9w from `npm audit`.

## 5.14.2

### Bug Fixes

- Telegram: the command prefix in front of a deck code or link (`!%%42|…`) is no longer taken as the deck name, which titled the deck image "!".
- Reserved cards in the deck list image are now marked with the crossed shield after the card title, as on kards.com, instead of a gold corner on the left.

### Maintenance

- Removed five module exports that no other file used.

## 5.14.1

### Bug Fixes

- A KARDS deck export pasted into `/search` (or a copied "Requested by …" reply of the bot) no longer names the deck after the person who first asked for it, or after the nation and card list. The name now comes from the export's first line, and the public "requested by" line shows only the deck code instead of the whole paste. The name guessing lives in one function, `guessDeckName`, shared by messages and slash commands.
- Deck command log lines now include the deck name (`name="…"`, up to 64 characters, or `name filtered` when the word filter blocked it), so the name guessing can be checked against real input. Before, only the deck code was logged.
- A deck name written in Cyrillic no longer switches your language to Russian. The automatic switch to Russian when a command contains Cyrillic is now skipped for deck codes and kards.com deck links, on Discord and Telegram. Other commands still switch as before.
- Telegram: custom commands with a WebP image failed with a 400 error from Telegram. The image is now uploaded to Telegram instead of being sent as a link.

### Maintenance

- Bumped `ws` to 8.23.1 (GHSA-37g9-w4hg-h9qr, memory exhaustion through automatic pong replies). The bot is not affected in practice; this clears the Dependabot alert.

## 5.14.0

### Features

- Deck names: write a name next to the deck code or link (`!%%42|… My Rush Deck`, or the name before the code) and it becomes the title of the first deck image, instead of the nations' codes (which are still shown below). The `/deck` modal has a new optional **Deck name** field. Links, mentions, emoji codes and stacked accents ("zalgo") are stripped, and the name is cut to 32 characters.
- The first deck image now shows who shared the deck ("Shared by …"): the server display name on Discord, the first and last name (or @username) on Telegram. It goes through the same cleaning and filter as the deck name.
- Word filter for deck names and nicknames, so child-friendly servers stay clean. Slurs and hate codes are blocked everywhere. Profanity and sexual words in twelve languages are blocked too, unless the server is marked as an **Adult Server**. Spaced-out letters, stretched letters and leetspeak (`sh1t`, `f u c k`, `fuuuck`) are caught, while common game words (*Assault*, *Cockpit*, *Hellcat*, *Spitfire*, *Essex*, …) pass. A blocked name or nickname is left off the image, and the user gets a private note explaining why.
- New per-server **Adult Server** setting in the web UI, off by default. Server managers (VIP and GOD) can switch it; attachment limits stay GOD-only. Telegram and DMs always use the full filter.

### Maintenance

- Cached deck images and in-flight renders are now keyed by the deck name, nickname and adult flag too, so a deck shared under one name is never replayed with another.

## 5.13.0

### Features

- Deck images are drawn by the bot itself instead of being screenshots of kards.com taken through Browserless. Each deck still gets two images: the deck card with its kredit curve, and the card list. Nation flags, card backs, icons and fonts are bundled in `src/assets/deck/`; card art is fetched from kards.com and kept in memory, so popular cards are not downloaded again. No browser service or Browserless key is needed any more. If one card's art fails to load, the deck is still drawn without it. Deck codes, kards.com deck links and deck builder links (`deck-builder?hash=…`) all work, including URL-encoded codes. A deck without a name (every deck code) is titled with its nations' codes, main nation first, e.g. `SOV/JPN` or `USA/ITA`. The whole image follows the requested language: nation names, the work-in-progress label, card titles (for deck codes and links alike) and card art, falling back to English. Cyrillic, Japanese, Korean and Chinese text is drawn with bundled fonts, so it shows on hosts without CJK fonts.

### Maintenance

- Removed `puppeteer-core` and the Browserless settings (`BROWSERLESS_API_KEY`, `BROWSERLESS_HOST`, `SCREENSHOT_CONCURRENCY`). `DECK_RENDER_CONCURRENCY` (default 4) sets how many decks are drawn at once. Two requests for the same deck in the same language at the same time still share one render, and the dashboard's screenshot counters count the new renders.

## 5.12.2

### Bug Fixes

- **Next** on a search answered from the local DB could show "found: 10" with no cards (e.g. `japan 1k unit`). The literal full-text pass that runs before the query is parsed into filters reported the skipped cards as matches when it found nothing, so the second page never reached the filter search that built the first one. Pages 2, 3 … now show the right cards and the same total.
- Discord: results that span more than one page were still sometimes replayed from the cache without their **Next** button. Such results are no longer cached: every page of a search or of the `alt` gallery is sent as a new message with its own button, as before caching was added. Where you paged to is still remembered. Only a search result that fits in a single message is cached and forwarded. Search entries cached under the old rules are dropped the first time they are hit, so a stale page is not forwarded again.

## 5.12.1

### Features

- The dashboard's **Messages** and **Screenshot commands** cards now show the selected period next to the equivalent previous period, with the relative change (e.g. `▲ +1.6 %`, `▼ −5 %`). Only completed days count, so on 7 Oct "Current month" is 1–6 Oct against 1–6 Sep rather than a half-finished today against a full day. *Last month* and *Last year* are compared whole against the period before them; *This year* runs to yesterday against the same days last year. *All-time* has no previous period, so the comparison is hidden there; on the 1st of a month or year it waits for the first full day. A previous period with no activity shows "new" instead of a percentage. The *Screenshots taken* card is unchanged: its counters are kept in Redis for about a month only, so there is no history to compare against.

### Bug Fixes

- `/commands` could answer "no commands" when the list filled more than one message and only non-listed commands (redirects) came after the last full page. The full pages are now kept.
- Telegram: a custom-command image over the 5 MB send limit now gets "This image is too large to send here (max 5 MB)" instead of the generic "Something went wrong", in all twelve languages.
- Discord: a cached `alt` page sometimes came back without its **Next** button. The button was only re-added when the following page had been built right after it, so a page nobody had paged past, or whose next page was already cached, stayed buttonless for the whole cache lifetime. A cached page now always gets a fresh button while more alt art follows, including pages cached before this release.
- Discord: when a role capped the attachment limit below the bot-channel one, a paginated search result was cached with its **Next** button, so a repeated search came back without it. A later page could also overwrite the first in the cache. Paginated results are no longer cached.

### Maintenance

- Removed the obsolete hard-coded "botwar" channel list. Bot channels are recognised by "bot" in the channel name, as before.
- Dependency security updates: `npm audit fix` (fixes the critical `proxy-addr` advisory, plus `compression`, `sharp` and `undici`), Prisma 7.10.0 → 7.10.1 (fixes `mysql2` and `deepmerge-ts`), and `puppeteer-core` 24 → 25 (fixes `extract-zip`, `basic-ftp` and the `proxy-agent` chain). Only `brace-expansion` and `minimatch` inside Jest remain, which are dev-only.
- `puppeteer-core` 25 is ESM-only. The bot still loads it with `require()`, which Node 24 supports, but Jest's CommonJS runtime cannot, so any test that loads the screenshot module must mock `src/tools/puppeteer`.

## 5.12.0

### Features

- New **Activity** page in the admin menu (GOD and VIP): a log of what logged-in users do on the website. It records custom command creates, edits and deletes (with a short summary of the old and new content, e.g. `text: "…" + 2 images` or `redirect → tiger`), role rule changes, system setting changes, guild attachment-limit changes, card sync starts and logins. Settings are logged per changed field (e.g. *Standard · dailyCommandLimit 100 → 200*); saving a form without changes records nothing.
- The page also shows the admin-made status and role changes from the users-page log, so all website changes are in one place. Self-initiated entries (registration, accepting the terms) stay on the users page only. Filter by area and by who made the change; 50 entries per page, newest first. Entries are kept indefinitely.

### Bug Fixes

- Telegram accepts messages up to 4096 characters (Telegram's own limit), up from 256. Longer messages were silently ignored, so a full deck export pasted with its deck code at the end got no reply.

### Maintenance

- New `WebAuditLog` table. Heroku's release phase (`npx prisma db push`) creates it on deploy; locally run `npx prisma db push` and then `npx prisma generate`, since Prisma 7's `db push` no longer regenerates the client.

## 5.11.1

### Bug Fixes

- `/find` matches the chosen faction and card type exactly. They were sent as plain words, which the search also looks for in card text: *Neutral* + *Infantry* returned two British infantry cards whose text says "neutral", and *Tank* also returned orders mentioning tanks. The panel now sends them as explicit `faction:` / `type:` filters (e.g. `faction:germany type:tank 5k 1c term:tiger`), matched against the card's columns.
- The search term goes last behind `term:`, and everything after `term:` is plain text that is never read as a filter or a cost. *Britain* + *Infantry* with the term "neutral" used to return the neutral *Routed Troops*: the word was parsed as a faction and replaced *Britain*. It now returns the two British infantry cards whose text says "neutral". The trade-off: stats like `3/3` in the term are searched for as text, so they match nothing.
- A query with an explicit filter or `term:` skips the literal full-text pass and is always answered from the local DB, since kards.com has no equivalent filter. A free-text term in German, French, Spanish, Italian, Polish or Portuguese is therefore matched against the English, Russian, Japanese, Korean and Chinese card text. `/search` accepts the same `faction:` / `type:` / `term:` syntax; queries without it behave as before.
- The `/find` search term is limited to 40 characters (was 50), so the longest possible query still fits the results' "Next" button, which Discord caps at 100 characters.

## 5.11.0

### Features

- New `/find` command: a private panel for searching cards without knowing the query syntax. Four dropdowns pick the faction, card type, kredits and operation cost (both lists and both costs sorted, costs limited to values cards actually have), and a **✏️ Search term** button opens a popup for free text (2–50 characters). **Search** posts the results to the channel exactly like `/search` — same caching, "Next" paging, "Requested by" line and private "nothing found" — and leaves the panel open so the filters can be tweaked and searched again.
- The panel previews the query it will run (e.g. `germany tank 5k 1c tiger`), so users pick up the `/search` syntax along the way. Each dropdown has an **Any** option to clear it, submitting the term popup empty removes the term, and **Reset** clears everything; **Search** stays disabled until something is picked.
- The selection is carried in the panel's own components rather than Redis, so an open panel keeps working across bot restarts. Blocked and terms-pending users are turned away before the panel opens, as with `/deck`.
- The panel is localised into all twelve supported languages, and `/help` lists `/find`.

### Bug Fixes

- "Minimum 2 characters, please" is now shown only to the user who sent the too-short query (ephemeral on slash commands) instead of being posted into the channel. Legacy `!` commands in DMs have no ephemeral reply and still get it as a normal message.

### Known Issues

- Picking a card type matches the type word as text, the way `/search` always has, so e.g. **Tank** also returns orders whose text mentions tanks. Faction, kredits and operation cost filter exactly.

## 5.10.1

### Bug Fixes

- A search like "air cover" no longer misses the card titled *Air Cover*. Query parsing rewrote "air" into a plane-type filter and dropped it as searchable text, so the card was excluded unless it happened to be a plane itself. The local DB search now tries a literal full-text match first and only falls back to attribute parsing if that finds nothing.

## 5.10.0

### Features

- Three searches in a row that find nothing now get the `/help` text attached to the "no cards found" reply, in the user's own language. A user who does not know the query syntax used to get the same one-line "No cards found..." however many times they tried, with nothing pointing them at the command list. The lead-in ("Not finding what you are looking for? Here is how the search works:") is translated into all twelve supported languages.
- On `/search` the help is ephemeral — it edits the private acknowledgement the slash command already replies with, so the channel never sees it. Legacy `!` commands and Telegram have no ephemeral message and post it into the chat, next to the query that prompted it.
- The streak is counted per user (across both platforms, keyed on the internal user id), expires after an hour of quiet, and is cleared by any search that returns a card — including one answered from the cache — so it only ever fires on three genuine misses in a row. It resets again once the help has been shown, instead of repeating the command list on every further miss. An API or DB failure is not counted: that is not the user getting the query wrong. Both the threshold (`HELP_AFTER_FAILURES`) and the window (`REDIS_EXP_FAIL_STREAK`) are configurable.
- A search with more than 20 matches outside a bot-command channel is refused with "refusing to show anything, please make a more precise search request" — that refusal is now shown to the user alone on `/search`, instead of being posted into the chat. Too broad a query is theirs to narrow down, and the channel gained nothing from watching them do it; the public refusal was a leftover from the prefix-command era, when there was no private channel to put it in. Legacy `!` commands still post it, since they have no ephemeral reply and the query it answers is sitting right above it. Bot-command channels are unaffected: they still get every card.
- The empty-search log line says whether the help went out: `search   · dc/slash  · rainy@KARDS#general · q="zzz" · MISS · p1 · 0 found (help shown)`.
- A moderator note (`user.mode`) shown on the same reply is dropped when the two together would exceed Discord's 2000-character limit — the note appears on every empty search anyway, the help only on the third one in a row.

### Bug Fixes

- The attribute chart and table on the faction card stats pages (`/cards/:faction`) missed every attribute the game stores with a level or a card reference appended. Heavy armor was counted as two dictionary words (`heavy` and `armor`) that match nothing, so its 51 cards were absent entirely; `intel1` / `intel2` / `intel3` (24 cards) and `veteranof:<card>` (44 cards) were dropped for the same reason. Each is now counted as one keyword: **Heavy armor 51**, **Intel 24**, **Veteran 44**. Levels are merged rather than listed separately, and a card carrying two levels of the same keyword is still counted once. `becomesveteran:<card>` stays uncounted — a card that can become a veteran is not one — as does `onlyspawnable`, which is not a keyword attribute.
- The card stats cache version moved to `v3`, so the corrected counts appear on the next page load instead of waiting for a DB sync to clear the 30-day keys.

### Maintenance

- The bot no longer reacts to messages on Discord. Discord withdrew the Message Content intent, so the emoji had nothing left to mark: ✅ on an answered search, ❓ on an empty one, 👆 on a hidden result, 🕛 on `/midnight`, 🚫 on a blocked user and 🔄 on a deck render in progress are all gone, along with the shared `src/tools/reactions.js` they went through. Telegram is unaffected and keeps every reaction it had.
- The "🔔 Reactions: On / Off" toggle is gone from the Discord profile, since there is nothing left for it to switch off. The Telegram profile keeps its own toggle, and the stored `User.reactions` flag still drives it.
- `IMAGE_ALLOWED_HOSTS` is documented properly. It was missing from the README entirely, and `.env.example` described it without saying it is required: a deployment that set `IMG_UPLOAD_API_KEY` and `IMG_UPLOAD_API_ENDPOINT` and skipped the allowlist got uploads refused on the way back and downloads throwing `Image host is not allowed`, with nothing in the setup docs to explain why. The three are now documented as one all-or-nothing group, in both files and in the setup steps. `IMAGE_ALLOWED_INSECURE_HOSTS` (development only) and `PORT` were undocumented in `.env.example` and are now listed, as are this release's `HELP_AFTER_FAILURES` and `REDIS_EXP_FAIL_STREAK`. `CACHE_HISTORICAL_EXPIRE` is removed — nothing has read it since the stats caching rework.

## 5.9.0

### Features

- Every user interaction is now logged with one structured summary line, on both platforms. Telegram commands produced no console line at all before (they were only recorded in the messages table), and on Discord only `search` had one. The line names the platform and how the command arrived, who ran it and where, the query, cache HIT/MISS, the page and every measured step: `search   · dc/button · rainy@KARDS#general · q="zhukov" · MISS · p2 off5 · 3 found · api 76ms`.
- Deck screenshots are no longer logged as a bare `Screenshot captured and sent successfully`. The line now carries the user, the guild and channel, the deck code and the render time, and a cache hit is logged as such: `deck     · dc/text   · rainy@KARDS#general · q="ussr|1a2b" · MISS · sent · shot 2114ms`.
- The log line carries the id the platform gave the interaction — Telegram's `update_id`, Discord's message id — right after who and where: `search   · tg/text   · alex@private · id 592011 · q="чайка" · MISS · 1 found · db 26ms`. Two lines sharing an id are one interaction logged twice; two lines with different ids are two deliveries.
- The log line now times the whole request, not just its lookup: the cache probe (recorded whether it hits or misses — a miss pays for it too, and hiding it made the fallback look cheaper than it is), the image download and webp conversion (`conv`), and the send (`send`, on cached and fresh answers alike, so a HIT and a MISS can be compared). Timings print in the order a request goes through them: `cache 0.6ms db 9.0ms conv 840ms send 310ms`. On Discord the probe's existence check is inside the measurement, so both of its round trips are counted.
- Interactions that used to fail silently are logged too: an expired pagination button, a refused write permission, a blocked user, a role limit and a too-short command.
- Telegram profile button taps are now recorded in the messages table, the way typed commands on both platforms already were. Per-user message counts on the profile and stats pages include them from now on.
- Telegram search answers are cached whole, the way Discord's already were. A repeat query is replayed straight from Redis — no DB lookup, no image download and no upload — and is logged as a `HIT`. Previously only the per-image `file_id` was cached, so every repeat still ran the search and re-sent each card; the `file_id` cache is an upload cache, not a search cache. The key covers the language and the chat's attachment limit, so a group answer is never served into a private chat and vice versa. An answer is stored only once Telegram has confirmed every image, so a failed or partial send is never cached, and a stale `file_id` drops the key and rebuilds the answer instead of leaving the query broken until it expires.
- Searches written in a language the sync stores in `Card.fullText` (English, Russian, Japanese, Korean, Traditional and Simplified Chinese) are now answered straight from the local DB instead of kards.com — measured at 22-33ms against 131-283ms for the API round trip. The other six languages (`de`, `es`, `fr`, `it`, `pl`, `pt`) only exist on kards.com and still go there, keeping the existing no-result and request-failure fallbacks to the DB. The gate accepts both the API locale Discord passes (`ru-RU`) and the short code Telegram passes (`ru`). The DB sync is unaffected: it searches with an empty `q` and keeps fetching from kards.com.
- One visible change from this: a query in Latin letters from a Russian user now also matches English titles, because `fullText` holds every stored locale at once. `/ru tiger` returns 6 cards where kards.com returned 4. No search returns fewer cards than before.

### Maintenance

- The log line moved into the shared `src/tools/commandLog.js`, and both handlers emit it from a single `dispatch()` choke point instead of each command logging itself — so a new command cannot be added without being logged, and no path can log twice. Handlers enrich the line through `setLog()` / `addTiming()`, the way they already filled `ctx.timings`.
- A cache hit now reports the permission and user-lookup time it actually spent, instead of showing the cache lookup alone.
- The `fullText` locale list moved out of `buildFullText()` into the exported `FULL_TEXT_LOCALES`, so adding a locale to the sync enables DB routing for it in the same edit.

## 5.8.0

### Features

- Per-faction card statistics at `/cards/:faction` (e.g. `/cards/usa`), reachable from the faction chips and pie slices on `/cards`. Shows rarity, card types, active / reserved split (with a per-rarity breakdown) and keyword attribute counts (only the keywords in `dictionary.js`), with an All / Active / Reserved filter. Served by the new `/api/card-stats?faction=` method; unknown factions 404 / 400.
- The faction pages use only the faction palette from `/cards` for charts, chips and info panels (this faction's colour leads the type/attribute slices; neutral's near-black is skipped). The selected All / Active filter is filled with France blue / USA green; Reserved keeps the default grey.
- Total / Active / Reserved info panels (styled like the users page summary) at the top of `/cards` and every faction page. `cards-by-faction` now also returns per-faction `active` / `reserved` counts.
- Card stats (`card-stats` and `cards-by-faction`) are now cached for 30 days under their own keys (`api:cards:v2:*`), and a DB sync that creates or updates cards clears them. Previously `cards-by-faction` was cached forever; the old `api:v3:cards-by-faction:` key is removed by the first sync that changes cards.

### Maintenance

- Pinned the Prisma packages (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) to exact `7.10.0`. The CLI had floated to 7.10.0 while the client and adapter stayed at 7.9.1, so `prisma generate` produced a 7.10.0 client against a 7.9.1 runtime; the exact pins keep the CLI and client in lockstep on every install.

## v5.7.0

### Features

- Per-guild attachment limits, configurable on `/servers` (GOD-only); previously hardcoded at 5 (normal channel) / 10 (bot channel). New `src/tools/guildSettings.js` stores them in Redis; DMs and unconfigured guilds keep the 5 / 10 defaults. Values sanitised and capped at 10 (`MAX_ATTACHMENTS`). The bot-channel limit still drives pagination page size.

### Maintenance

- Removed the obsolete legacy `!`-prefix deprecation nudge (bot moved to slash commands 2 Aug 2026). Dropped `warnLegacyCommand`, the `REDIS_EXP_DEPRECATION` / `DEPRECATION_DEADLINE` env vars, the `deprecated` locale key (all 13 locales), and its test. DM `!` commands still work.
- Trimmed unused module exports in `termsCommands.js`, `syncFormat.js`, and `syncRunner.js`. No behavioural change.

## v5.6.2

### Maintenance

- Image-host upload (`postImageFile`) now streams the file off disk instead of base64-encoding it into a JSON body, keeping peak memory flat. API key moved to the `X-Api-Key` header, folder to `?path=custom`; dropped the inert `expiration` arg. No change to the returned URL.

## v5.6.1

### Logging

- Search logging collapsed into one structured summary line per request (source, user, channel, query, HIT/MISS, page, timings), e.g. `search · slash · rainy@KARDS#general · q="zhukov" · MISS · p1 · 3 found · api 75ms`, replacing ~8 scattered lines. Per-step `console.time` labels moved to `ctx.timings`; dropped the generic per-command "received" line and trimmed noisy per-command logs. Cuts log volume (see L10 fix below).

### Bug Fixes

- Cut log output triggering Heroku `Error L10 (output buffer overflow)`: removed the duplicate `uncaughtExceptionMonitor` listener, log `err.stack`/`reason.stack` instead of full objects, and throttle Redis error logs to one line per 10s (with a suppressed count).
- Fixed an `unhandledRejection` (`50001 Missing Access`) for commands in channels the bot can't see. The `hasWritePermissions` gate checked `SendMessages`/`AttachFiles` but not `ViewChannel`; it now requires `ViewChannel` too. Stale cached verdicts re-evaluate within the hour.

## v5.6.0

### Maintenance

- Upgraded Prisma v6 → v7 (`7.9.1`): now uses the `@prisma/adapter-pg` driver adapter, config moved to `prisma.config.ts`, and the six per-file clients consolidated into one shared pool (`src/database/prisma.js`), closed once on shutdown. The `deepmerge-ts` advisory (GHSA-ggr8-5vv4-36mx) remains, confined to the build-time CLI.
- Added a `start:local` npm script (`node --env-file=.env src/index.js`) for local development.

### Bug Fixes

- Fixed the production web dyno failing Postgres with `P1010` after the Prisma 7 upgrade: the pg driver adapter wasn't negotiating SSL with Heroku. `src/database/prisma.js` now enables SSL (`rejectUnauthorized: false`) for any non-local database.

## v5.5.7

### Bug Fixes

- Fixed alt-art gallery pagination breaking after any `alt`-prefixed command (e.g. a typo like `alt zhukov`) was cached as its own page with a dead "Next" link. `handleAlt` now treats only `alt` plus an offset (`alt10`, `alt20`…) as pagination; anything else collapses to the first page. Phantom keys purged.

## v5.5.6

### Security

- Pinned transitive `js-yaml` (via jest) to `3.15.1`, clearing the high-severity quadratic-CPU advisory (GHSA-5p4m-2wfm-xmqj). Dev-only; production unaffected. The `extract-zip` advisory in the puppeteer-core chain is deferred — that code path is never exercised (the bot uses remote Browserless).

### Internationalisation

- Localised the remaining hardcoded slash-command strings — the `/deck` modal and the `/commands` "no commands found" reply — across all 12 locales.

### Bug Fixes

- Removed obsolete text-command wording from the Terms of Service copy (`termsExplain`, `termsDeclined`), now pointing at `/terms` (`en`, `de`, `ru`).
- A slash command in a channel where the bot can't post now replies privately with an actionable note instead of a generic error, and the error reply is localised to the user's language (`en`, `de`, `ru`).

## v5.5.5

### Maintenance

- Replaced `axios` with the built-in `fetch` (one less prod dependency); call sites share a small `fetchJson` helper. The image download keeps its per-redirect SSRF host-allowlist check by following redirects by hand. No behavioural change.

## v5.5.4

### Security

- Pinned the transitive `brace-expansion` dependency (via jest) to patched versions using an `overrides` block, clearing the high-severity DoS advisory (GHSA-mh99-v99m-4gvg / GHSA-rgw5-rvv9-x895). Dev-only tooling; the production runtime was never affected.

### Maintenance

- Raised the declared engines to Node `^24.19.0` and npm `^12.0.2`.

### Bug Fixes

- Telegram auto-activations are now recorded in the Users-page change log. New users are created as "pending" for the Discord Terms-of-Service gate; Telegram has no terms flow, so its users are auto-activated on first interaction. That flip was persisted but never logged, so the change log kept showing only "registered → pending" — making activated Telegram users look permanently stuck. Auto-activations now write a "pending → active" entry, the same way the Discord Terms flow does.

## v5.5.3

### Bug Fixes

- Pending Telegram users are also activated on inline-button taps (for example the public "Show profile" button in a group), not just text commands — that path previously created and blocked the user without activating them.

## v5.5.2

### Security

- chore(deps): bump ip-address from 10.2.0 to 10.4.0

### Bug Fixes

- Fixed Browserless API key rotation so the two keys share the screenshot load evenly. The "least-loaded key" selection broke ties by always taking the first key, and since screenshots run one at a time the keys were almost always tied at zero load — so nearly every request went to the first key and exhausted its quota (returning 401s once the limit was hit) while the second key sat nearly idle. Ties are now broken at random, spreading requests across all configured keys.

## v5.5.1

### Features

- Added a Share button to the Discord `/profile` view. It re-posts the profile card publicly in the same channel, led by a line naming who shared it (mentions disabled, so a nickname cannot ping the channel). If the bot is not allowed to post in that channel, it tells the user privately instead of failing silently.

### Bug Fixes

- Added a "This year" option to the dashboard's statistics period selector. When the periods moved from relative windows (last 30 days, last 12 months) to calendar ones (current month, last month, last year), the current calendar year was left out, so the months of the year so far could not be viewed on their own — only the whole previous year or all-time. "This year" shows January through the current month.

## v5.5.0

### Features

- The profile — both the web page and the `/profile` command — now shows how a player ranks and how active they have been: an all-time rank and a rank for the current month (by number of commands used), the all-time and current-month command totals, and the commands run in the last 24 hours. This replaces the previous rolling "last 30 days" count.
- The web profile groups these into two colour-coded sections, All-Time and This Month, next to the account's avatar and display name.
- On Discord, `/profile` now replies with a card headed by the user's avatar and the nickname they use on that server, with the stats laid out in the same All-Time and This Month sections — replacing the old plain "Your stats" text. Telegram gets the same all-time and this-month breakdown.

## v5.4.1

### Bug Fixes

- Fixed cached answers being re-served across channels, so a result first shown in a chat channel could be forwarded into a bot-command channel without its "Next" button — leaving the alt-art gallery and other paginated searches stuck on the first page. Answers are now cached per channel, so each channel gets the version built for it (with the button, and honouring that channel's attachment limit) instead of whatever a different channel happened to build first.

## v5.4.0

### Features

- Bot messages are now available in every supported search language (added Spanish, French, Italian, Polish, Portuguese, Japanese, Korean, Simplified and Traditional Chinese), answering in the user's search language instead of English. Terms of Service stays English/German/Russian; new translations are machine-generated pending native review.

### Bug Fixes

- Polished the Users page change log: the status and role badges now match the size of the surrounding text instead of appearing shrunken, the "Change" badge uses the info colour, status values in the "From → To" column are colour-coded (green for active, yellow for pending, and so on), and a registration entry reads "new → active" rather than showing a bare dash as the old value.

## v5.3.0

- Reworked the dashboard's period selector. It now offers Current month, Last month, Last year and All-time, and applies as soon as it is changed — the Apply button is gone. The all-time chart adapts its resolution to how much history there is: quarters once the data spans more than five years, months below that.
- The Users page status filter gained a "New (today)" option, listing the users who registered today — the same figure the User Overview shows.
- New user registrations now appear in the Users page change log, recorded the first time someone uses the bot, so an account's first log entry is its sign-up rather than its first later change.

## v5.2.0

### Features

- The Users page now opens with a User Overview: the total number of registered users, how many are active, pending, declined or banned — "banned" being anyone whose status is none of the first three — and how many users registered today.
- Added a status and role change log to the Users page, showing the last 20 changes to any user's status or role. Each entry records what changed, the value before and after, when it happened (in UTC) and who made it — an admin from the dashboard, or the user themselves by accepting or declining the Terms of Service.
- The User Overview, the change log and the role rules are now grouped into tabs above the user filter, with the overview shown by default and the log and role rules a click away.

## v5.1.0

### Features

- The "Requested by" line under a slash-command result, and the notice before a cached result is re-forwarded, now name the requester by the nickname they show on that server instead of their unique @username — the name the other people in the channel actually recognise. In DMs, or where no nickname is set, the account's display name is used, then the username.

### Bug Fixes

- The "Requested by" line is now posted once per command instead of once per message. A finished Top Deck game posts three messages — the progress notice, the battle result and the ping for the opponent — and each carried its own attribution line, filling the bot-command channel with three times the notices it needed.
- Fixed the dashboard reporting roughly twice as many screenshots as were taken (23 screenshot commands against 42 screenshots on the day it was reported). Each capture counted once per image file it cropped out of the page — two — rather than once per Browserless session. The counters that had already been written were halved to match.
- Deck links are now counted as screenshot commands alongside deck codes. Both have the bot render a deck through Browserless, but only the codes were counted, so the command total read lower than the screenshots it produced.
- Fixed deck statistics counting some cards twice. A card that exists in the database under more than one card id — a reprint — had all of its copies counted once per row, so a deck could be reported as holding more cards than it does (the reported case showed 21 infantry in a deck of 17).
- Fixed the average kredit cost of a deck, which was averaged over the distinct cards in it rather than over the copies, so a card played as a single weighed as much as one played four times.
- Fixed deck codes being misread when a group's length is not a whole number of card ids: ids are now read one group at a time instead of from the groups concatenated, and matched exactly rather than by substring.
- Uploading a command image from the dashboard now says so immediately when the bot would not be able to deliver it, instead of accepting the upload and quietly saving the command without its picture.
- Fixed the attribution line's formatting breaking when a name contains markdown characters — including plain usernames, which may contain underscores.
- The bot can no longer be made to ping a whole server through the attribution line: mentions are disabled on the messages it posts on a user's behalf, so a nickname of `@everyone` is printed as text.

## v5.0.0

### Security

- Custom-command images now download only from allowlisted hosts (SSRF guard). Discord's CDN is always allowed; set `IMAGE_ALLOWED_HOSTS` to your uploader's host — **images on any other host stop working until it is listed**.

### Bug Fixes

- Fixed custom commands showing the wrong picture. Downloaded images were cached under the file name from their URL, so two images that happened to share one — `image.png` is a common attachment name — landed on the same file, and whichever was fetched first was served for both until the temp file was cleared.

### Features

- Added Discord slash commands ahead of the Message Content Intent removal. All commands are top-level (matching the familiar bare commands, e.g. `/utc`): `/search <query>` and `/deck`, `/alt`, `/td` (Top Deck mini-game, with an optional unit-type choice: infantry/artillery/bomber/fighter/tank), `/commands` (custom-command list, replied privately; optional text filters by prefix, e.g. `/commands a`), `/profile` (also where the search language is changed), `/online`, `/utc`, `/midnight`, `/ranking`, `/myrank`, `/contact`, `/terms`, and `/help`.
- `/profile`, `/contact`, and `/terms` reply directly and privately.
- Slash-command channel messages are attributed to the requesting user (and, where known, the command text they used), including a notice posted before a cached result is re-forwarded — so a public message from the bot is always traceable to who triggered it.
- "Nothing found" replies (search, alt) are now shown privately to the requester instead of posted publicly.
- Rewrote the in-bot help text (all languages) to document the slash commands instead of the legacy `!` prefix.
- Auto-registered slash commands for every connected guild on startup, and whenever the bot joins a new guild, the already-registered commands are checked first, so restarts skip needless re-registration.
- Added a deprecation notice (rate-limited to once per user per day) that nudges legacy `!` prefix-command users toward the new slash commands.
- Added full custom-command management (add/edit/delete) to the dashboard's Custom Commands page (admin-only), replacing the `^key=value` chat syntax. Supports text replies, image uploads and search-alias redirects, with search, type filter and pagination.
- Command attachments are visible in the list as thumbnails, and clicking one opens a full-size preview showing its image URL.
- Filter dropdowns across the dashboard (user role and status, dashboard period, custom-command type) now apply as soon as they change, instead of also needing the Filter button.
- Added a Card Database Sync panel to the dashboard's System page (admin-only): sync from kards.com with live progress, last-run counts/duration, and a log of the last 20 syncs (`SYNC_HISTORY_LIMIT`). Works without JavaScript.
- Removed the `!sync` Discord command — sync now runs only from the System page.
- Only one sync runs at a time; a wedged sync is stopped after `SYNC_TIMEOUT_MS` (default 15 min) and recorded as a failure.

## v4.14.1

### Bug Fixes

- Added safe Browserless API key slot logging so logs show which configured key is selected without exposing token values.
- Fixed Browserless key rotation tracking so duplicate token values in different environment variables still keep independent request slots.
- Fixed screenshot counters to count every generated Browserless screenshot file from a real capture instead of only one logical deck render.

## v4.14.0

### Features

- Added `!contact` command to allow users to reach bot administrators, and updated legal pages to mention it for data deletion and opt-out requests.

## v4.13.0

### Features

- Restricted the Top 100 Users dashboard widget and API endpoint to managers only.
- Expanded the Top 100 Commands dashboard widget to full-width for non-managers.
- Restricted public profile pages to managers only.
- Moved Guilds and Top Deck pages to the admin section and restricted them to managers only.
- Updated Terms of Service and Privacy Policy to clarify that username, avatar, and commands are no longer public and are visible only to Admins.

## v4.12.0

### Features

- Updated the Privacy Policy to state the website is secured over HTTPS, specify stored personal information limits, connection visibility, and top 100 commands anonymization (`85b7a32`).
- Updated the Terms of Service to clarify user consent for data usage, public sharing of avatars/usernames/commands, search improvement usage, and a clause regarding access restriction (`ec361db`, `85b7a32`).

## v4.11.1

### Bug Fixes

- Fixed the issue where the "Top 100 Commands" widget on the start page was showing less than 100 commands by increasing the database fetch limit before aggregation (`a30fc80`).

## v4.11.0

### Features

- Added `pending` and `declined` options to the Users page status filter (`aefbf78`).
- Aggregated Top 100 Commands list on the dashboard by command name, dropping server and channel information (`ec2a248`).
- Added a 30-day counter to the screenshots-taken widget and a total message counter to the screenshot-commands widget on the home page (`063424a`).
- Simplified the Users page layout (`b126acf`).
- Added `KARDS_API_URL` configuration support (`c1d73fa`).

### Bug Fixes

- Fixed caching of error messages: bot responses are now only cached after a successful screenshot run (`b3d6d60`).

## v4.10.1

- Added Terms of Service and Privacy Policy bot command (`9461b54`).

## v4.10.0

### Features

- Added Terms of Service and Privacy Policy pages (`deb85df`).
- Extracted sortable-table component for better reusability (`1312da9`).

### Dependencies

- Updated `i18next-fs-backend` from `2.6.4` to `2.6.6` (`03f712d`).

## v4.9.1

### Documentation

- Added memory usage fixes documentation (`fa69269`).

### Bug Fixes

- Added recoverable Forward Errors for cache failures (`2a1a3f8`).
- Added fallback to re-rendering on forward failure (`d35b2bc`).
- Fixed alternate art command files handling (`8c61e4e`).

## v4.9.0

### Features

- Refactored screenshot dispatcher to use concurrency instead of sequential processing, reducing user wait time (`10d6c94`).
- Added messages and screenshots widgets and counters (`c8e078e`).
- Swapped colors for screenshots and screenshot commands (`7e28615`).
- Refactored CSS and templates for better organization (`4a680f6`).

## v4.8.3

### Bug Fixes

- Fixed login process for Discord OAuth (`62ad337`).
- Fixed CSRF secret storage in session, limiting it to logged-in users (`109e9ff`).

## v4.8.2

- Performed a general cleanup (`446670a`).

## v4.8.1

### Features

- Introduced cache versioning (`211c6c2`).

### Bug Fixes

- Fixed alt art cards pagination (`d20a1ed`).
- Fixed RSS peak memory display and handling (`8f9406f`).
- Removed unused metric (`d3dd609`).
- Removed unused function `buildRankPositions` (`74331e9`).

## v4.8.0

### Features

- Added all-time position for profile, top 100 users, and top 100 commands (`3d280bf`).
- Enhanced system monitoring by adding memory-available settings for Node and Redis (`16f3f6b`).

### Bug Fixes

- Fixed roles settings resetting after restart (`94a43fc`).
- Fixed empty Redis keys for roles without command limits (`1ce209d`).
- Corrected English in a commentary (`a089bea`).

## v4.7.1

- Removed dead runtime memory logger code after memory sampling moved into the system monitor (`0854998`).
- Removed the unused Uptime view and its dedicated CSS (`0854998`).
- Removed unused direct dependencies `@supercharge/fs`, `dotenv`, and `supertest`, reducing installed package count and audit surface (`0854998`).
- Restored system duration labels to explicit `h`/`m` formatting such as `2h 10m` (`0854998`).

## v4.7.0

### Features

- Added a manager-only `/system` page for Redis cache health and process memory monitoring (`1ee07b4`).
- Added Redis cache hit/miss ratio, hit/miss pie chart, Redis server information, Redis memory information, and Redis uptime display (`1ee07b4`, `ea6cc7b`).
- Added runtime memory charts for RSS, heap used, heap total, and array buffers with threshold reference lines (`1ee07b4`).
- Added Redis-backed memory sample retention with configurable sample limit and sample interval (`1ee07b4`, `ea6cc7b`).
- Added configurable memory warning threshold, editable by GOD users only (`1ee07b4`).
- Added sudden memory jump detection with warning banners for large RSS, heap, external, or array-buffer increases (`1ee07b4`).
- Added human-readable memory sample time spans such as `26 samples / 2h 10m` (`ea6cc7b`).
- Added `/system` navigation for managers (`1ee07b4`).
- Redesigned the Top Deck page with full-width chart widgets, outcome percentages, richer Top Scores data, and a sortable detailed ranking table (`701d058`).
- Added wins, loses, and draws to Top Scores chart data and tooltips (`701d058`).
- Added clickable usernames in the Log page that link to public profiles (`9d4f118`).
- Added `CodeStats.md` with project code statistics (`f944542`).

### Security / Dependencies

- Updated npm dependencies and lockfile to address dependency security alerts (`a09d752`).
- Updated `qs` from `6.14.2` to `6.15.2` (`3e56778`).
- Updated `ws` from `8.18.3` to `8.21.0` (`72bfdb2`).
- Updated `form-data` from `4.0.5` to `4.0.6` (`b5ee1dd`).
- Relaxed Node and npm engine ranges so compatible patch/minor updates can be applied automatically (`a73fe60`).

### Bug Fixes

- Removed stale `/system` memory sample table because the chart already shows the retained sample history (`1ee07b4`).
- Made Redis uptime and memory values more readable on the System page (`ea6cc7b`).
- Removed obsolete live-server web test that depended on `localhost:3000` being available during Jest runs (`ea6cc7b`).

## v4.6.1

### Features

- Added a Commands count column to the Users page.
- Updated Users page sorting to order by role hierarchy first (`GOD`, `VIP`, `SPECIAL`, `STANDARD`, `PRISONER`) and then by total command count descending within each role.
- Updated the Guilds page to use the same sticky page header pattern as Log and Custom Commands, with the table scrolling with the page.
- Changed the dashboard yearly period label from `Last 5 years` to `All-time`.
- Updated yearly dashboard buckets to start at the year of the first message in the database and continue through the current year, while preserving yearly accumulation.
- Updated Cards page faction labels to uppercase and sorted faction chart/table data by share descending.

### Bug Fixes

- Removed nested table scrolling from the Guilds page.
- Kept Users page sorting aligned with the visible Commands count column.
- Fixed all-time yearly dashboard behavior so it is no longer limited to five years.

## v4.6.0

### Features

- Redesigned the web UI with a modern dark panel system across dashboard, Cards, Servers, Top Deck, Messages, Profile, Roles, Users, Custom Commands, Auth, and Uptime pages (`ca2e303`).
- Rebuilt the start page Top 100 Commands and Top 100 Users sections as modern leaderboard panels with rank badges, activity bars, formatted counts, sticky table headers, and responsive layouts (`ca2e303`).
- Updated Cards page visualization from a bar chart to a pie chart.
- Split Cards faction count data into Main Nations and Ally Nations tables.
- Kept faction table badges synchronized with chart slice colors.
- Added compact Cards page 50/50 desktop layout, with chart on the left and faction tables on the right.
- Updated Profile page last-24-hours command timestamps to use relative labels such as `Today` and `Yesterday`.
- Added responsive page-level panel, table, chart, stat-card, filter, profile, and uptime styles in `src/views/style.css`.

### Bug Fixes

- Fixed Pug template warning introduced during redesign (`b29a458`).
- Removed redundant CSS width property from redesigned UI styles (`f232728`).
- Fixed Top Deck chart canvas stretching/cropping by sizing canvases to their chart containers.
- Fixed Log and Custom Commands nested scrolling by removing inner table scroll wrappers.
- Removed timezone suffixes such as `CEST` from Profile history timestamps.
- Preserved mobile responsiveness across redesigned nav, dashboard panels, data tables, charts, and Cards faction layout.

## v4.5.0

### Features

- Added web-based user management with filtering, pagination, editable user mode/custom reply, role assignment, status toggles, and admin badges (`202a859`).
- Added a public Top Deck stats/ranking page with player ranking, score totals, outcomes, activity/win-ratio charts, and profile links (`202a859`).
- Added role management and command-limit enforcement for roles (`1cd76cb`).
- Added role rule configuration for daily command limits, hourly command limits, daily deck screenshot limits, and attachment limits (`1cd76cb`).
- Added role rule UI at `/roles` for GOD-level administration (`1cd76cb`).
- Added GOD/VIP/admin permission handling for web user edits and role assignments (`1cd76cb`, `202a859`).
- Added translated role-limit messages in German, English, and Russian (`1cd76cb`).
- Added CSRF protection for web forms and session-backed actions (`6350e08`).
- Added web rate limiting for routes (`6350e08`).
- Added custom command/synonym cache with a 30-day default expiration and invalidation on update/delete (`e0fc3be`).
- Refactored the main navigation into a mobile-friendly Bootstrap navbar with grouped public/admin navigation and responsive collapse behavior (`2fa0243`).
- Added tests covering roles, user management, router access rules, Top Deck ranking, user DB behavior, and synonym cache behavior.

### Bug Fixes

- Fixed role enum handling and role rule cache behavior (`c2df2cc`).
- Improved role rules cache consistency after updates (`c2df2cc`).
- Protected admin/user edit behavior through role-aware permission checks (`1cd76cb`, `202a859`).
- Fixed custom command cache invalidation on update/delete (`e0fc3be`).
- Updated login/logout flow to preserve CSRF requirements and safer session handling (`6350e08`).

## v4.4.2

### Features

- Added better stats caching and period-aware dashboard filtering (`1f9e674`).
- Optimized frontend data caching for dashboard/API calls (`d5447a5`).
- Added API dispatch tests, message bucketing tests, message DB tests, stats cache tests, and router tests around cached dashboard data (`d5447a5`, `bf6465c`).
- Added avatar resolution/caching helper for public profile display (`1f9e674`).
- Refactored old tests and added additional focused tests to reduce regression risk (`bf6465c`).

### Bug Fixes

- Fixed stats cache rollover issue where yesterday's data disappeared when today's live cache rolled over (`874a3b2`).
- Optimized and corrected `top-messages` and `top-users` cache/query behavior (`baa28a2`).
- Enforced LF line endings for all files (`63a608a`).
- Removed dead code (`c5e9ba5`).
- Fixed punctuation in displayed output (`58e8ad2`).

## v4.4.1

### Features

- Continued stats caching work from the `feat/stats` branch.
- Added improved frontend/backend cache boundaries for dashboard period data.

### Bug Fixes

- Fixed query/cache behavior for dashboard top-message and top-user calculations.
- Fixed line-ending consistency before the follow-up `v4.4.2` tag.

## v4.4.0

### Features

- Added profile stats and settings handlers for Discord and Telegram users (`41a495a`).
- Added profile rendering helpers and profile stats text generation (`41a495a`).
- Added profile language/reaction controls and settings handling (`41a495a`, `61d8ec1`).
- Added an "activate DM" button to the profile dashboard (`61d8ec1`).
- Documented the `!profile` command in the help message (`cc15b42`).
- Added special bot reactions to user messages or bot-sent messages (`dec4ae2`).
- Added reactions for custom commands (`b2095ce`).
- Added reusable reaction helper logic (`41a495a`).
- Refactored the Discord handler into command modules:
  - `deckCommands.js`
  - `infoCommands.js`
  - `searchCommand.js`
  - `synonymCommands.js`
  - `topDeckCommand.js`
  (`1ee5a55`)
- Added reusable message context and message cache controller helpers (`1ee5a55`).
- Refactored Telegram command handling, including reaction handling and command resolution (`d79f4f0`).
- Added ephemeral Discord command-list responses (`d84656c`).
- Added Redis cache expiration/settings support (`73cbf0e`).
- Added ANZAC and forecast dictionary/translation support (`b1df28c`, `01354dc`).
- Added ANZAC support to deck-code regex parsing (`9aff41d`).
- Added a release script to `Procfile` to push Prisma database schema changes when detected (`b0c5818`).
- Changed web cache storage prefix handling (`5e0f2ae`).
- Added direct-message caching by user id (`357cfb6`).

### Bug Fixes

- Fixed UTC time handling for stats (`3235b7c`).
- Fixed command handling to always return a wrong-message response to the sender in relevant failure cases (`56dfed1`).
- Fixed user-command key handling so user entities are not overwritten by command records (`7c83ca5`).
- Fixed processing guard to check whether title and text exist before using them (`9d367c0`).
- Fixed permissions check behavior (`060e376`).
- Removed unused `GuildMembers` intent (`2cd0cb4`).
- Fixed ANZAC and neutral card colors in overview charts (`db31aa8`).
- Added and then removed the temporary ANZAC deck-code hotfix once the upstream website bug was resolved (`5dcf948`, `da9b811`).
- Refactored Discord and Telegram handlers to reduce command-dispatch bugs and centralize command context (`1ee5a55`, `d79f4f0`).

## v4.3.0

### Features

- Upgraded deployment target to Heroku-26 (`a65d1f8`).
- Added reserved keyword translations (`1f4c9a5`).
- Added Telegram command logging with user and chat details (`d67bbfe`).
- Added CDN-based handling for image attachments (`df6143e`).
- Added special bot reactions to user messages or bot-sent messages (`dec4ae2`).
- Added total counts to the dashboard chart (`f59fbbc`).
- Added reactions to custom commands (`b2095ce`).
- Added Discord message caching and forwarding from cache when a message is reused in the same guild (`562ee5b`).

### Bug Fixes

- Fixed cleanup of generated files and in-memory answers after processing (`13faa04`).
- Fixed Telegram command logging (`2e6cbe9`).
- Fixed Telegram custom command text output formatting (`dab69ac`).
- Fixed attachment handling by using Discord proxy URLs/CDN-hosted URLs instead of unstable Discord links (`7df4534`, `b15954c`, `df6143e`).
- Fixed deck screenshot filename collisions by using unique filenames (`1d453f1`).
