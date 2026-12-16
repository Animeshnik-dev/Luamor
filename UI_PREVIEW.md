# Kingmor Studio UI

The 3.6.25 interface uses one repo-local `web-theme.css`: a white/light canvas,
eight selectable accent themes, a full-height desktop Studio rail, contextual
navigation and a five-section mobile dock. Self-hosted private-family fonts
cover Latin and the Arabic/Japanese/Korean interface; there is no font CDN or
installed-font alias dependency. See `fonts/README.md` for licensing/subsetting.

## Five sections, existing features retained

| Main section | Contextual pages |
| --- | --- |
| Workspace | Scripts, Obfuscator, Projects, Activity |
| Access | My keys, Team (paid plan) |
| Connect | Bot setup, Switch bot, API tokens, Guide |
| Account | Profile, Changelog, Redeem, Plans, Admin (operator) |
| Backup | PIN-gated personal original-source archive |

Desktop has a dedicated rail, compact account/language header and contextual
links. At widths up to 900 px, five labeled bottom buttons retain every section;
Backup is directly after Account. Account notices remain visible. Script cards
retain Edit source, history, key management, CSV export, loader copy,
enable/disable and delete actions, plus Transfer. Search filters locally.

Profile selects eight white/accent themes, separate from Discord embed colors.
The top-right language selector offers twelve curated locales, English by
default, Arabic RTL and English fallback for untranslated phrases. Names,
source and keys are never sent to a translation service or rewritten.

The Dashboard publisher is a collapsible source editor plus explicit build mode:
**Obf Kingmor** or **No Obfuscate**. Edit loads the saved mode rather than silently
resetting it. Descriptions disclose readable source and retained access control.
The standalone Obfuscator intentionally offers only Kingmor. New downloads
use server authentication, with capability scope and anti-deobfuscation limits
explained before building. History distinguishes authenticated/revocable builds
from older offline files that need regeneration. Source, engine and history
surfaces retain readable light-canvas colors. Publishing Dashboard scripts does
not consume standalone OBF quota.

Valid 2 MiB source backups pass a dedicated bounded JSON parser; unrelated APIs
keep their 1 MiB body cap and concurrent private uploads get a retry hint.
Leaving Backup aborts pending requests/body reads, clears memory-only unlock
state and revokes download object URLs. Browser Back relocks the vault. Local
HTTP and browser tests cover Backup → Dashboard → Back without a raw error;
the original production 500's cause is still unverified. Session-storage faults
get a non-cached 503 with retry links; unexpected rendering errors remain 500
with a safe recovery page for operator observability.

## Admin Maintenance restored (3.6.24)

Open **Account → Admin → Maintenance**, or use **Open Maintenance** on Admin
Overview. The shared Admin tabs retain Overview, Maintenance, Player Source and
Changelog. The switch/message are drafts until **Save maintenance** succeeds;
activation asks for confirmation. The badge shows the last confirmed ON/OFF.
Reload saved recovers from a failed request or a conflicting Admin tab.

Admin sign-in remains available while normal workspace, loader delivery and
Discord access actions are paused. Running Dashboard sessions stop at the next
lease check. Turning the switch off and saving restores access. Legacy ignored
flags do not activate on deployment; only an explicit save can turn it on.

The local `/maintenance` preview is a separate fictional HTTP-503 page fixture,
not evidence that production is down. The preview editor still rejects real
mutations; successful toggles in browser tests use intercepted fixture requests
only. No production activation, account change or live Discord call is made.

## Read-only live preview

```sh
npm install --no-package-lock --no-audit --no-fund
npm run preview:ui
```

The server listens on **0.0.0.0:3000** (override `PORT` if needed) and works behind
an Arena preview host without a host/origin allowlist. Browser requests use
relative URLs; no browser-facing fetch points to sandbox localhost.

This preview runs the **real server templates** with an isolated harness and
clearly labeled fictional account/script data. It does not use production
credentials, connect to PostgreSQL or log into Discord. Mutation endpoints return
405; no upload, key creation, bot selection or account change is saved. It is not
an authenticated production integration environment. API/loader security is
covered separately by the test suite.

`node tools/ui-preview.mjs` writes ignored snapshots to `.ui-preview/`. Screenshots
and reports also stay there, out of Git and the Docker context.

## Optional real-browser smoke checks

Start the preview first. Use a compatible local Chromium via `CHROME_BIN`, or
install the optional serverless browser (not a production dependency):

```sh
npm install --no-save --no-package-lock --no-audit --no-fund \
  playwright-core @sparticuz/chromium
npm run test:ui
# Optional alternate preview URL:
# npm run test:ui -- http://127.0.0.1:3001
```

The runner refuses interactive checks unless the read-only preview marker is
present. It checks 25 pages at **1440, 768, 390 and 320 px**, including login,
landing, bot chooser, all five sections and the owner key manager. It also tests:

- search/no-result state; action menu visibility, Escape and expanded state;
- existing No Obfuscate edit state; modal focus trap and focus restoration;
- `.lua` file import without overwriting a manually entered release name;
- explicit readable publish payload and recovery from a rejected save;
- the unchanged short copied loader, without copied bootstrap parameters;
- public phone menu, the five-button phone dock, skip links and unique DOM IDs.

The 3.6.24 run covers **100 page/viewport combinations** and the interactions
above, with **no document horizontal overflow or uncaught client
JavaScript errors**. Desktop/mobile screenshots and `smoke-report.json` are in
`.ui-preview/`. These are synthetic Chromium checks, not a claim about every
browser, screen reader or real Discord login.

`tools/ui-studio-smoke.js` adds complete 1440/390 px browser flows: all eight
themes, twelve locales, RTL, real rendered custom glyphs in headings and mono
labels, preference-save rollback, transfer warning/five-second wait/retry, vault
PIN setup/wrong PIN/unlock, manual source backup, exact fixture download,
memory-only tickets, PIN change/reset and lock on tab entry. A deliberately late
initial list response must not hide a newly saved backup. The fixtures intercept
only browser requests on the local preview origin; they never enable preview
mutations or call real accounts/Discord.

Independent PostgreSQL tests can be enabled separately, against a disposable
local Unix-socket PostgreSQL 16 cluster on port 5434, using
`KINGMOR_TEST_PG_SOCKET=/absolute/socket/directory node --test tests/workspace-studio.test.js`.
The test creates/drops its own schema in the `postgres` database using the local
user. Never point it at production. Without that variable the normal suite uses
PGlite and does not pretend its single connection proves replica races.

Default `npm test` also checks grouped navigation, mode controls, valid inline
scripts, correct skip targets on custom mount IDs, HTML escaping and explicit
root-asset allowlisting. It does not require a downloaded browser.

## Changelog and Admin publisher (3.6.20)

`/changelog` is a public, permanent release-note tab (also in Account). Admin →
Changelog (`/admin/changelog`) has a message editor, live text-only card preview,
version/title fields and an explicit **Publish update** button. Typing alone
never broadcasts a half-written message. Each successful publish creates one
new revision and preserves the last 50 entries.

The compact, dismissible card uses the original repo-local **Kingmor Spark**
SVG emoji. It has no page-sized overlay, scroll lock, autofocus or focus trap;
X, Got it and Escape close it. Phone cards sit above the app dock. Refresh,
page navigation and normal login handoff do not reannounce the same revision.
Signed-in deduplication is a durable per-account DB claim; guests use browser
storage (with session/in-memory fallback). Clearing/denying guest storage or
using another browser/site can show it again. Real-time tabs poll every 30
seconds while visible; Admin and login/onboarding screens do not auto-popup.

The live preview still **rejects all mutations**. The browser smoke tool mocks
only fictional changelog endpoints in isolated contexts to test publishing,
error/draft recovery, first-view/once-per-update behavior and safe history at
all four widths. It never publishes to production. The regular page matrix is
now **88 page/viewport checks**, plus 12 login-error checks and four dedicated
changelog interaction runs. The permanent history, Admin editor and emoji are
also visible without those test-only mocks.

## Discord bot profiles and installed-bot handoff (3.6.21)

The picker and Dashboard use read-only Discord user/member profile data from
matching bot heartbeats, not manual website names or placeholder bot avatars.
With a selected server, its bot nickname/avatar takes precedence. Missing or
failed images stay neutral. Preview profiles are explicitly fictional Discord
fixtures, not actual production bot identities.

An installed bot can continue automatically on `/select-bot`; installed rows
show **Use bot**, not another Invite prompt. **Switch bot** and Dashboard's
**Check / change bot** use `/select-bot?switch=1` to keep intentional selection
open. A newly invited bot completes the handoff once detected in the selected
server. Command/data readiness is not confused with installation, and an
unsuccessful save stays on the picker. Selecting a bot never binds a script.

The preview still rejects all mutation requests. Four extra browser flows mock
only fictional presence/selection responses to check actual Discord-shaped
profile URLs, server-specific appearance, hidden redundant invites, wrong-server
joins, save failures, automatic navigation, deliberate switching and keyboard
selection at 1440/768/390/320px. These are not a real Discord invite or production
session/deployment test. The existing changelog and other browser checks remain.

## Static landing / deployment

`index.html` is generated from the same public landing template, without
fictional or stale platform totals. It uses relative local assets and
`web-theme.css`; application links point to the official Railway app.

```sh
npm run build:landing
```

Regenerate it after changing the public template or shared JavaScript. Deploy
`index.html` **and** `web-theme.css` to a static/Pages host. The dynamic server
inlines the same stylesheet and explicitly serves the allowlisted root media,
favicon and caption files even when there is no `public/` directory. It does
not expose the repository root as a static directory.


## 3.5.1 deterministic text fonts

The layout/groups are unchanged. Body/code text now uses self-hosted pinned
WOFF2 fonts under private `Kingmor UI` / `Kingmor Code` aliases, never a locally
installed `Inter`. Font downloads are same-origin and `font-display:swap` keeps
ordinary text fallbacks readable when blocked. File provenance, licenses and
checksums are in [fonts/README.md](fonts/README.md).

The 3.5.1 Chromium run again passed **64 route/viewport combinations** and all
existing interactions. Every page loaded the bundled UI face. DevTools reported
26 heading glyphs from the downloaded Inter binary despite a simulated colliding
`Inter` face; a separate context blocked both fonts and still rendered the normal
heading with text fallback. Nested key routes and static Pages-relative font
URLs are covered by unit tests. This models the reported Windows font collision;
it is **not** a test on the user's Windows installation or proof of its exact
local font state. No production login or mutations are involved.

## 3.6.2 Team regression coverage

The preview serves the real `/team.js` controller and a fictional existing team,
so existing-team rendering is checked rather than only the empty state. The
current Chromium run passed **80 page/viewport combinations** and desktop/mobile
Team creation, list reload, literal-text names and failed-create draft/control
recovery, in addition to the admin editors and existing interactions. Successful
creation is supplied by browser-only transport fixtures: the preview server
itself remains read-only and never enables real mutations. Real Team APIs and
committed persistence are tested separately against PGlite in `npm test`.

## 3.6.3 Team names and deletion

The fictional existing team now has Discord display names/usernames, and a
shared-script byline uses the same identity labels. The browser asserts that
personal numeric IDs are not rendered. Its desktop/mobile transport fixtures
also exercise native delete confirmation/cancellation, a failed DELETE that
preserves the card/invitation draft and restores its button, and successful
confirmed deletion followed by list reload. The preview server itself still
rejects every mutation; no production Team data is touched.

The final 3.6.3 run passes **80 page/viewport combinations**, all previous
interactions and the new scenarios above, with zero uncaught JavaScript or
horizontal document overflow. Screenshots include `team-1440.png`,
`team-390.png` and `team-deleted-{1440,390}.png` in `.ui-preview/screenshots/`.
`npm test` separately validates actual owner-only APIs, atomic two-store
rollback/cache publication, stale snapshots and Discord identity resolution.
These are simulated/PGlite checks, not live Discord or production-login proof.

## 3.6.4 Discord script-link status

The fictional Dashboard now includes a linked script and two unassigned uploads.
The browser checks both statuses at every viewport and expands the instructions
at desktop/mobile sizes. **Copy script ID** and **Copy link command** must copy
the exact ID/explicit command, not a loader URL. A bound script shows its linked
server ID without a cross-guild move control. Expanded instructions must fit the
viewport; opening/copying them never calls a binding endpoint. Screenshots are
`script-links-{1440,390}.png` in `.ui-preview/screenshots/`.

The final 3.6.4 browser run passes **80 page/viewport combinations** at 1440,
768, 390 and 320 px plus all desktop/mobile interactions, with zero uncaught
JavaScript or document overflow. The actual Discord form, link/refresh/selection,
pagination/search, authorization and persistence are exercised separately through real bot/API handlers with
PGlite and injected Discord/HTTP. The preview is still read-only and fictional;
it does not establish NAVY_SNIPER's production association or live Discord
command/1 MB-avatar rollout.

`tools/ui-maintenance-smoke.js` adds four 1440/768/390/320 px flows: draft-only
safe preview, cancelled activation, failed-save recovery, stale-tab conflict,
committed ON/OFF, reload persistence and the public maintenance/sign-in/legal
surface. Its fixtures cannot change production or enable preview mutations.
`tests/maintenance.test.js`, `maintenance-ui.test.js` and
`maintenance-http.test.js` cover the real authority/persistence/gate protocols,
not only a cosmetic tab. Use the same disposable PostgreSQL socket environment
to add independent settings-writer and activation-vs-redemption race tests.
