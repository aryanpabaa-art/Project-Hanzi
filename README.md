<div align="center">
  <img src="public/icon-192.png" width="88" alt="Hanzi seal" />
  <h1>Project Hanzi · 汉</h1>
  <p>Start with the four tones. Learn to read, write and recognize Mandarin a few words at a time.</p>
  <p><a href="https://aryanpabaa-art.github.io/Project-Hanzi/"><strong>Open Hanzi on iPhone or the web</strong></a> · <a href="https://github.com/aryanpabaa-art/Project-Hanzi/releases/latest/download/Hanzi-Mac.zip"><strong>Download for Mac</strong></a> · <a href="https://github.com/aryanpabaa-art/Project-Hanzi/releases/latest/download/Hanzi-Offline.zip"><strong>Download offline edition</strong></a></p>
</div>

## Get started

| Device | How to use Hanzi |
| --- | --- |
| iPhone or iPad | Open [Hanzi](https://aryanpabaa-art.github.io/Project-Hanzi/) in Safari. Choose **Share → Add to Home Screen**, turn on **Open as Web App** if offered, then tap **Add**. Open the new icon online first. Under **More → Settings**, look for **Ready for offline study**. |
| Mac, Intel or Apple silicon | Download [Hanzi-Mac.zip](https://github.com/aryanpabaa-art/Project-Hanzi/releases/latest/download/Hanzi-Mac.zip), unzip it and move Hanzi to Applications. Requires macOS 14 or newer. This community build is ad hoc signed and lacks Apple notarization. If macOS blocks it, open the [web app](https://aryanpabaa-art.github.io/Project-Hanzi/) in Safari and choose **File → Add to Dock**. |
| Windows, Mac or Linux | Download [Hanzi-Offline.zip](https://github.com/aryanpabaa-art/Project-Hanzi/releases/latest/download/Hanzi-Offline.zip), extract it and open **Hanzi.html** in a recent desktop browser. Keep the file in a consistent location. |
| Any modern browser | [Start studying online](https://aryanpabaa-art.github.io/Project-Hanzi/). No Hanzi account or API key is required. |

Use the [release downloads](https://github.com/aryanpabaa-art/Project-Hanzi/releases/latest) for the finished apps. GitHub's **Code → Download ZIP** contains the source for developers.

## What you can study

- Start at Level 0 with pinyin, tones, strokes and beginner lessons. Continue through HSK 3.0 vocabulary based on the 2025 exam outline.
- Review vocabulary with FSRS scheduling, custom decks and Anki import and export.
- Search 118,668 dictionary records by Chinese, English or pinyin. Save words to your own deck.
- Watch stroke order, trace and write from memory with data for 9,574 characters.
- Listen to 40 recorded words and use device voices for additional pronunciation practice.

**Your progress stays on your device.** Each installation starts fresh. Use **Settings → Download backup** on the first device and **Restore JSON backup** on the second. Restoring replaces the destination progress. Keep backups private. Export before removing the app, deleting website data or switching browsers.

Microphone access, speech recognition and Mandarin voices depend on the device. Speech recognition can send audio to the browser vendor. It provides only a transcript. The optional AI tutor and server backups require a separate private backend. The public version has no shared tutor key or learner database.

See [data credits and licensing](ATTRIBUTION.md) for CC-CEDICT, HSK vocabulary, stroke data, examples, audio and third-party software.

## Developer guide

This repository includes the React and TypeScript study app, offline data packs, Swift desktop and iOS shells, Next.js project and optional FastAPI backend.

### Build from source

Use Node 22 or 24 and run `npm install` in the project folder. Run `npm test` and `npm run test:components` to verify the study engine, both offline caches, imports, reviews and learning screens.

- `npm run build:installable` produces a static web app in `dist/`. Serve that folder at an HTTPS origin or a subdirectory with a trailing slash. Serve sw.js without long-term caching and serve manifest.webmanifest as application/manifest+json. For development use `python3 -m http.server 4283 --bind 127.0.0.1 --directory dist` and open http://127.0.0.1:4283/. For private hosting, allow authenticated same-origin static asset requests and service workers.
- `npm run build:mac` generates the embedded study file and builds `apple/build/Hanzi.app` for the current Mac architecture with Apple Command Line Tools, Swift and macOS 14 or later. For a universal binary, run `ARCHS="arm64 x86_64" npm run build:mac`. If you already have Hanzi.html in the project root, you can run `bash apple/make-mac.sh` without Node. The build uses an isolated module overlay if an older Command Line Tools installation left an identical SwiftBridging declaration.
- **Optional iOS app** — Use a Mac with Xcode and the iOS SDK. Run `npm run offline` after any changes or if Hanzi.html is missing. Open `apple/Hanzi.xcodeproj`, select the Hanzi target and set your signing team and a unique bundle ID. Select an iPhone or simulator running iOS 17 or newer and choose Run. Signing credentials are never included. This target needs device testing before distribution. The web installation above is independent of Xcode.
- The native targets load only the bundled study file. The Mac uses system open and save panels. The iOS source uses the share sheet. Use the same filename for JSON backups on either platform.

### Publishing

The public web app is served from `docs/` on GitHub Pages. [Release instructions](RELEASING.md) cover rebuilding, checksums, publishing and private data exclusions.

## First session

1. Open the app using the device instructions above.
2. Choose **Start learning** and set your starting level, minutes, learning goal, script and preferred practice. An absolute beginner should start at Level 0.
3. Open **The four tones** in the daily session. Play and repeat each syllable. Select **Check understanding**. A score of at least 80% unlocks the next unit. A short four-question quiz requires all four.
4. Open **Flashcards → First 100 words**. Study a small set, reveal each answer and rate your recall honestly. Revisit **Due now** on future days. A card marked Again becomes due in a minute.
5. Try **Handwriting → Watch → Trace → Recall**. Freehand search suggests characters on the basis of stroke count, order and geometry. The guided quiz checks order and direction against Hanzi Writer data.
6. Use **Settings → Download backup** before moving the file, changing browsers, or clearing browser storage. Restore this JSON from Settings after moving to the server version. The two origins have separate browser storage.

Speech playback requires a Mandarin system voice except for the Native recordings deck. On macOS, check the spoken content or read-and-speak options under Accessibility. Recording depends on browser permissions and a supported secure context. For microphone issues with a file, use the localhost version below. Recordings are transient. Recognition may send audio to the browser vendor. The app compares transcript text only. It does not grade pronunciation or infer a tone score from the microphone.

## Source installation

Use Node 22 or 24, npm and Python 3.11–3.13. The first full installation downloads packages. Data is included. No dictionary download or AI account is required for core study.

### macOS

In Terminal from this extracted folder run the following.

```sh
bash Start-Hanzi.command
```

This creates a local virtual environment, installs packages, creates .env with a random access token if absent, builds the production web app and starts both servers on loopback. Open [the app](http://127.0.0.1:3000). Stop it with Control-C. If Python or Node is unavailable install it first. The launcher leaves an existing .env unchanged.

### Manual setup

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
npm install
cp .env.example .env
python -c "import secrets; print(secrets.token_hex(32))"
```

Set HANZI_TOKEN in .env to the random value. Generate a separate value for POSTGRES_PASSWORD if using Compose. Never put provider credentials into browser storage, source control or NEXT_PUBLIC variables.

Run the API from this folder in one terminal.

```sh
.venv/bin/python -m uvicorn backend.main:app --env-file .env --host 127.0.0.1 --port 8000
```

Use a second terminal for the website.

```sh
npm run dev
```

For production locally use the following in place of the dev command.

```sh
npm run build
npm run start -- --hostname 127.0.0.1
```

The build’s postbuild step creates public/sw.js with the actual generated chunk and font names. In production the service worker caches the app, data, fonts and WASM after a complete online load. Stay connected through initial installation. Verify a reload before relying on offline access. Install from the browser app menu on localhost or HTTPS. Dynamic API requests bypass the service worker. Development mode skips registration.

### Private backend, AI and backups

The web app proxies /api to FastAPI. In **Settings → Private server**, enter HANZI_TOKEN and click Connect. This token stays in memory until reload. The provider keys live on the server. Without HANZI_TOKEN the API rejects access. The standalone HTML edition runs without server controls.

Configure any combination of these environment values, then restart the API.

| Provider | Required values |
| --- | --- |
| OpenAI | OPENAI_API_KEY and OPENAI_MODEL |
| Custom compatible service | CUSTOM_BASE_URL ending in /v1, CUSTOM_MODEL and CUSTOM_API_KEY |
| Local compatible model | LOCAL_BASE_URL such as http://127.0.0.1:11434/v1 and LOCAL_MODEL, optionally LOCAL_API_KEY |

Providers must implement the OpenAI-compatible /chat/completions interface. Remote base URLs require HTTPS. The tutor sends up to 12 chat messages, the selected level, goal, script, number of passed lessons and at most 10 difficult words to the chosen service when you press Send. Charges may apply. Tutor output is unverified. Open **Save dictionary words** below replies to turn recognized terms into dictionary-backed cards.

Progress saves on this browser in IndexedDB with a localStorage fallback when IndexedDB is unavailable. If a storage warning appears, export a local backup immediately. The server stores one private snapshot through explicit Back up and Restore actions. This is a single-learner installation. Avoid simultaneous edits in multiple tabs. A backup includes tutor chat but excludes recordings and keys. Anyone with the access token can read or replace the server backup and invoke the tutor. Use a trusted private device and encrypted storage for sensitive exports.

### Deployment

1. Install Docker with Compose. Prepare .env as above with distinct random hex values. Use one deployment per learner.
2. Run `docker compose up --build -d` from this folder. The web server listens on 127.0.0.1 port 3000. Database and API ports stay internal. The db volume persists across restarts.
3. For a private remote deployment terminate HTTPS at a trusted reverse proxy, restrict access, set request and rate limits, and keep secrets out of the web image. Use a secret manager in production. Take database backups separately.
4. Run `docker compose down` to stop. Keep the named volume to retain backups.

SQLite is the development default. DATABASE_URL can point to postgresql+psycopg://user:password@host/database. SQLAlchemy applies single-statement numbered migrations under backend/migrations at startup. Run one API instance during migrations. The browser handles dictionary lookup and scheduling independently.

## Study model and scope

- The local database has 118,668 dictionary records, including reading variants. Search simplified or traditional characters, English, accented pinyin or numbered pinyin. Pinyin search is tone-insensitive. Definitions and readings derive from datasets documented in [ATTRIBUTION.md](ATTRIBUTION.md). Examples, part of speech, related terms, radical annotation and voice recordings have partial coverage.
- HSK 3.0, 2025 outline. The seven exclusive groups have 300, 200, 500, 1,000, 1,600, 1,800 and 5,600 records. The final group is 7–9 combined. Its three study sections of 1,900, 1,900 and 1,800 are internal teaching divisions. Some homographs have different ordinal IDs and shared meanings. No official separate 7, 8 or 9 classification is inferred.
- There are 39 authored introductory, grammar, dialogue and reading lessons and 1,100 generated ten-word sets. The sets include practice and randomized checks, with examples when available. This is an initial course, especially at advanced levels. Vocabulary coverage alone does not establish fluency or exam readiness. Authored examples and dictation use simplified Chinese. Traditional display applies to vocabulary when available.
- The daily plan prioritizes due reviews and weaker measured skills, and scales new vocabulary by the time goal and current difficult queue. It is a flexible menu, not a timed exam. A starting-level choice lets experienced learners skip earlier levels. Independent decks and the grammar reference stay accessible.
- FSRS-6 uses the standard 21 weights without individualized model fitting. Again retries in 1 minute. An initial Hard or Hard after Again retries in 6 minutes. Otherwise intervals come from the memory state, rounded to days and limited to 1–36,500 days. One card has one shared memory state across modes. The review queue shows cards due at or before the current time. Opposite directions, listening, pinyin, drawing, cloze and tone recall are self-rated. Missing sentences use a character gap or meaning cue.
- Learned means the latest rating is Good or Easy. Review retention is the share of non-first reviews rated Hard or better. Difficulty uses the latest grade, estimated difficulty and lapses. Stable cards have at least 14 days of estimated stability and a Good or Easy rating. Three error-free recall writes count as character mastery. Skill percentages summarize logged attempts, including self-ratings. A dash means insufficient evidence. Speaking measures transcript matches only. Study time counts visible active study screens, pausing after 90 seconds without interaction. A streak requires logged practice on consecutive local dates.

## Data transfer and keyboard controls

**Flashcards → Import** accepts CSV, TSV, JSON or Anki packages. Use double colons in names such as Travel::Hotels for subdecks. For delimited text use these columns in order. Only the first two are required. Quote commas inside text.

```csv
front,back,pinyin,traditional,tags,example
你好,"hello, hi",nǐ hǎo,你好,greeting,你好！
```

JSON accepts a list of cards with s, e, p, t, tags and example fields, or front, back and pinyin aliases. One import is limited to 30,000 cards. A deck ignores repeats with matching headword, normalized pinyin and English text. Anki support reads common text fields from classic SQLite packages and Zstandard collections. It writes a classic .apkg. It does not migrate media, cloze logic, scheduling, template behavior, or full deck trees. Complex notes can require field cleanup. Keep a JSON progress backup for lossless app restoration. The Anki workflow was round-trip tested internally, without verification in Anki Desktop.

| Key | Action |
| --- | --- |
| Command or Control + K | Search |
| Space | Reveal card |
| 1 through 4 | Again, Hard, Good, Easy |
| R | Replay |
| Escape | Leave study or close a dialog |

## Developer checks

```sh
npm run typecheck
npm test
npm run test:components
.venv/bin/python -m pytest -q tests/test_api.py
npm run offline
```

The offline command builds Hanzi.html using esbuild and embeds the assets. The component harness loads only your locally built app in a Node DOM environment. Run it only on a trusted build. It exercises the storage fallback. Test actual IndexedDB persistence, voice selection, permissions, stroke gestures, display sizes, installation and a disconnected reload on the target browser before production use. For a release, review and lock package versions for your platform.

The included data is ready to use. To regenerate the four data packs from the pinned source blobs, run these optional maintenance commands with internet access. Regeneration can change ordinal card IDs if you change the source data. Back up and migrate user progress before updating any pack.

```sh
python3 scripts/fetch_data.py ./upstream
python3 scripts/compile_data.py ./upstream
python3 scripts/compile_data.py ./upstream --ink
npm test
```

The compiled packs themselves are readable with Python gzip and json. Dictionary rows use simplified, traditional, pinyin, English, band, part of speech and frequency rank. The HSK file also carries the CC-CEDICT notice. The stroke pack has a notice and a character-indexed data object.

## Source map

| Path | Purpose |
| --- | --- |
| app/ | Next.js layout, Tailwind, themes, Framer Motion |
| ui/ | Screens, navigation, labs and review interactions |
| lib/ | Dictionary, FSRS, state, analytics, recognition, course, examples and Anki transfers |
| backend/ | FastAPI, tutor adapters, SQLAlchemy, migrations |
| public/ | Local dictionary and writing data, WASM, artwork, icons and PWA metadata |
| scripts/ | Build and dataset tools |
| tests/ | Scheduling, data, navigation and backend tests |
| licenses/ | Attribution and redistribution terms |
