# TASKS.md — Execution plan

## Phase 1: Planning artifacts
- [x] T001: Write PROJECT.md, PLANNING.md, TASKS.md, MEMORY.md, AGENTS.md — Done when: files exist and are committed.

## Phase 2: Updater module (server)
- [x] T002: Pure helpers in `src/selfupdate.js` (repository parsing, ahead/behind compare,
      package-file change detection) + `test/selfupdate.test.js` for them — Done when: unit tests pass.
- [x] T003: Git/network layer in `src/selfupdate.js` (`localVersion`, `remoteVersion` with
      GitHub API → `ls-remote` fallback, 60s TTL cache, `applyUpdate` stash+reset+npm,
      `scheduleRestart` detached spawn) — Done when: module loads, smoke checks in manual run.
- [x] T004: Fast version unit tests for injected-runner flows (no real git/network) — Done when: tests pass.

## Phase 3: Server wiring
- [x] T005: `src/server.js` — optional `{selfUpdate}` injection into `createApp`;
      `GET /api/version` (light limiter), `POST /api/update` (`sameOriginOnly` + limiter,
      mutex/conflict math); main block: `LA_UPDATE_CHILD` bind-retry + restart handoff —
      Done when: `npm test` green including route tests with stub updater.

## Phase 4: Frontend
- [x] T006: `public/index.html` header update chip + footer build label;
      `public/styles.css` chip styles following `.key-chip` family; responsive hiding.
- [x] T007: `public/app.js` — `state.update`, version check on boot + 5-min interval
      (suppressed while scan running), chip click → POST → restart-aware polling →
      auto-reload → post-reload toast via `sessionStorage` flag.

## Phase 5: Docs, verify, ship
- [x] T008: README — feature section, env vars, recovery from a stash, troubleshooting,
      structure/Limitations updates.
- [x] T009: Full `npm test`; manual smoke: start server, confirm `/api/version` and footer
      build label; E2E: push a commit, see chip, fire `POST /api/update`, watch restart + new sha.
- [x] T010: Commit + push everything; final planning-file status update; deliver summary.

## Notes
- Tasks ≤ ~100 source lines each; module and its tests are separate tasks (T002/T004).
- The E2E in T009 uses the trick that pushing the *final* commit makes the running
  pre-feature server… run the feature during its own first update flow.

## Follow-up feature: reattach to a running scan (see RESUME-SCAN.md)
- [x] R1: `public/active-run-core.js` — record parsing, brief normalization, freshness
      window + `test/active-run-core.test.js`.
- [x] R2: `public/app.js` — save the active-run pointer on start; clear it on report,
      failure, abort, 404 and stale reads.
- [x] R3: `public/app.js` — `resumeActiveRun()` on boot; reuse the normal poll loop to
      reconcile running/succeeded/failed/gone; beforeunload guard already covers it.
- [x] R4: README — "Scans survive a closed tab", limitations, structure, troubleshooting.
- [x] R5: E2E against a mock Apify: scan → second tab reattaches → report opens → record
      cleared; stale/corrupt/keyless records stay on the brief.

## Notes — resume feature
- These tasks touch only the browser bundle and docs; no server-side changes.
- The record is read with `parseActiveRun`/`isActiveRunFresh` before use; never trust raw
  localStorage.

## Feature: app versioning + footer version label (2026-10-27)
- [x] V1: `src/version.js` — parse/format/bump rules (patch uncapped, minor capped at 9
      with rollover to major, major resets) + `APP_VERSION` read from package.json;
      `scripts/bump-version.js` CLI + `bumpPackageVersion()`; npm run `bump:patch` /
      `bump:minor` / `bump:major` — Done when: `test/version.test.js` green.
- [x] V2: server exposes the version — `/api/health` `version`, `/api/config` and
      `/api/version` `appVersion` (additive fields; version answers even when self-update
      is disabled or the folder is not a clone), startup banner shows `v<version>`;
      route assertions in `test/server.test.js` — Done when: `npm test` green.
- [x] V3: footer version label — `index.html` `#footerVersion`, `.footer-version` styles
      in `styles.css`, `renderFooterVersion()` in `app.js` fed by `/api/config` and
      `/api/version`; README "Versioning" section; app bumped 1.0.0 → 1.1.0 with the new
      tool — Done when: footer renders the version with no git repo required.

## Feature: click-to-sort Rating column (2026-10-31)
- [x] S1: `public/index.html` — Rating `<th>` is now a button with `aria-sort` and a
      chevron; the Sort select gains a "Lowest rated" option (`rating-asc`).
- [x] S2: `public/app.js` — `rating-asc` sorts low→high with unrated leads last;
      `syncRatingSort()` keeps `aria-sort`, the active arrow and the Sort select in sync;
      clicking the header toggles high→low ↔ low→high, starting high→low from any other sort.
- [x] S3: `public/styles.css` — `.sort-toggle` hover, focus-visible, active and rotating
      arrow styles, reusing the mono header type and orange accent.
- [x] S4: `npm test` (155 green) + browser check on an imported 6-lead CSV: 4.9 → 2.7,
      unrated last; second click reverses; choosing another sort clears the header state.

## Feature: cold-call script library + call sheet (2026-11-03)
- [x] C1: `docs/CALL-SCRIPTS.md` — problem, scope, acceptance criteria, data model,
      placeholder list, privacy and verification plan.
- [x] C2: `public/scripts-core.js` — pure script normalization, store operations,
      default selection, placeholder filling, JSON/text import, merge/export helpers;
      `test/scripts-core.test.js` (15 tests). Done when: `npm test` green.
- [x] C3: `public/index.html` — Scripts chip in the header, Call sheet action in the
      report toolbar and lead drawer, library dialog (search, list, editor, import/export)
      and call-sheet dialog, plus new icons.
- [x] C4: `public/app.js` — storage and autosave, create/duplicate/delete with undo,
      explicit default selection, search, import/export, call-sheet placeholder fill,
      script switching without changing the default, copy, mark reached out, and toasts
      that move into the topmost open dialog.
- [x] C5: `public/styles.css` — header chip, drawer action, library workspace/editor,
      call-sheet reading surface, dialog toast safety, tablet/mobile breakpoints, reusing
      the existing paper/ink/orange tokens.
- [x] C6: Verified in Chromium — starter creation, autosave + reload persistence,
      duplicate/delete/undo, search, explicit default, placeholder insertion and fill from
      a lead, copy, mark reached out, JSON/plain-text import, JSON export shape, corrupt
      storage boot, corrupt/oversized imports, and storage-quota failure. Test data cleared
      afterwards.
- [x] C7: README, docs, TASKS and MEMORY updated; app bumped 1.1.0 → 1.2.0; `npm test`
      (170 green) and syntax checks pass.

## Feature: premium landing, Supabase auth, workspace + saved lead library (2026-11-04)
- [x] L1: `src/env.js` — dependency-free `.env` reader; `src/supabase.js` — URL/key
      validation, project-ref extraction, and CSP connect sources; `.env.example`.
- [x] L2: `src/config.js` + `src/server.js` — CSP builder accepts extra connect sources;
      `/api/config` exposes the public Supabase settings; `.env` loaded at startup.
- [x] L3: `supabase/schema.sql` — `profiles`, `lead_reports`, `leads`, indexes, updated-at
      triggers, profile bootstrap trigger, and owner-only RLS policies.
- [x] L4: `public/supabase-client.js` — dependency-free GoTrue + PostgREST client with
      PKCE, session storage/refresh, magic links, recovery, and CRUD helpers.
- [x] L5: `public/index.html` — public landing page, auth view, gated app shell, dashboard,
      lead library, save-report dialog, saved badge, and new icons.
- [x] L6: `public/app.js` — auth boot/redirect/session handling, account menu, sign-out,
      dashboard stats, library search/filter/open/delete/export, save/update report, and
      write-through outreach sync for saved leads.
- [x] L7: `public/workspace.css` — landing, auth, app shell, dashboard, library, save
      dialog, responsive breakpoints, reduced-motion fallbacks; linked after `styles.css`.
- [x] L8: `test/supabase.test.js` + `test/server.test.js` — config validation, project-ref
      extraction, CSP wiring, and public `/api/config` shape; `npm test` 181 green.
- [x] L9: Visual checks in headless Chrome at 1440 px and 390 px for landing, auth,
      dashboard, library, and save dialog; no horizontal overflow or console errors.
- [x] L10: README, `docs/SUPABASE-SETUP.md`, TASKS, MEMORY and AGENTS updated; app bumped
      1.2.0 → 1.3.0.
- [x] L11: Supabase project connected; `/api/config` reports `configured: true`, all three
      tables respond, and an anonymous insert is rejected by RLS. PKCE verifier and auth
      intent moved to `localStorage` so confirmation/recovery links work from a new tab.
- [x] L12: Fixed the dashboard flash/disappear after auth. Session expiry is no longer
      multiplied twice on reload; refresh is single-flight per tab and locked across tabs,
      a losing tab adopts the newer session instead of signing out, transient refresh
      failures keep the session, and a misconfigured tab no longer wipes every tab's
      session. The landing header now shows **Dashboard** instead of Sign in / Start free
      when a session exists. `npm test` 189 green; live two-tab sign-in, reload, sign-out,
      and simultaneous refresh checks pass. First account creation remains for the user.

## Feature: phone responsiveness + touch polish (2026-11-04)
- [x] M1: Reproduced the call-sheet and drawer overflow at 390 px — long unbreakable lead
      names pushed the close buttons past the viewport; the script dialog grid also
      overflowed to 407 px.
- [x] M2: `public/styles.css` — `min-width: 0` on drawer/call-sheet header copies,
      `flex: none` on their close buttons, `overflow-wrap: anywhere` on names/addresses;
      script workspace collapsed to `minmax(0, 1fr)` with `min-width: 0` on sidebar/editor;
      report filters 2-per-row at ≤430 px; larger script-tool, drawer Save note, and script
      footer targets; toasts lifted above the full-screen script/call-sheet action bars.
- [x] M3: `public/workspace.css` — dashboard stats 2×2 at ≤560 px, library CSV/JSON and
      Open report targets ≥32 px, library filters ≥34 px, dashboard greeting word spacing.
- [x] M4: Verified with Playwright at 390, 360 and 320 px across landing, auth, dashboard,
      library, report, drawer, call sheet, script, save-report, key dialogs and the landing
      menu. No horizontal overflow (`scrollWidth === clientWidth`), close buttons visible,
      report filters 2+2+1, dashboard stats 2×2, toasts clear action rows by 10–24 px.
      `node --check` passes; `npm test` 189 green. Temporary fixture report and audit
      artifacts removed.

## Feature: account-bound Apify key (2026-11-05)
- [x] K1: `supabase/schema.sql` — idempotent `profiles.apify_token` column plus a column
      comment; the existing owner-only `profiles` RLS policies already protect it.
- [x] K2: `public/account-core.js` + `test/account-core.test.js` — normalize tokens,
      detect missing-column errors, and decide precedence (account row → migrate legacy
      browser cache once → cached fallback when Supabase is unavailable).
- [x] K3: `public/app.js` — load the account token after sign-in, migrate an existing
      browser key once, write newly validated keys to `profiles`, null the account copy on
      **Forget key**, clear the browser cache on sign-out, and keep the account copy across
      devices.
- [x] K4: `public/index.html` — key dialog, privacy note, dashboard card, FAQ and key note
      now describe account storage instead of browser-only storage.
- [x] K5: README, `docs/SUPABASE-SETUP.md`, AGENTS and MEMORY updated with schema rerun,
      cross-device behavior, privacy trade-off and troubleshooting.
- [x] K6: `npm test` 196 green; `node --check` on `app.js`, `account-core.js` and
      `supabase-client.js`; version bumped 1.3.0 → 1.4.0.
- [ ] K7: Manual: run `supabase/schema.sql` in the SQL Editor, save a key, then sign in on
      another browser/profile and confirm the key loads from `profiles.apify_token`.

## Feature: multipage site + account-only workspace (2026-11-05)
- [x] P1: Split the single document into `index.html` (home), `how-it-works.html`,
      `pricing.html` (+ FAQ), `auth.html` (sign in/create/recovery), and `app.html`
      (account-only workspace). Shared marketing nav/footer plus page-specific titles,
      descriptions and skip links.
- [x] P2: `public/app.js` — signed-out visitors to `app.html` go to
      `auth.html?mode=signin` with the intended workspace URL in `leadAtlas.authNext`;
      sign-in returns to that URL. Owns the `#dashboard`, `#library`, `#setup`, `#report`,
      `#data` and `#progress` hash routes with popstate/hashchange/title sync.
- [x] P3: `public/auth-page.js` — standalone auth controller for password, magic link and
      recovery. It owns all auth UI/logic and clears `leadAtlas.authNext` after use.
- [x] P4: `public/site.js` — marketing mobile menu, reveal motion, active nav link, shared
      version label, and the dismissible sign-out notice on the public home.
- [x] P5: Phone workspace — five-item bottom nav (Overview, Scan, Library, Data, More),
      scrim close, safe-area padding, hidden desktop-only controls; verified at 390, 360
      and 320 px with no horizontal overflow.
- [x] P6: Fixed the stale `#viewAuth hidden` wrapper that blanked `auth.html`, restored the
      `viewDashboard`/`viewLibrary` element-cache entries, and hid
      `#bottomLibraryCount` at zero.
- [x] P7: README, `TASKS.md`, `MEMORY.md` and `docs/SUPABASE-SETUP.md` — page map, auth
      handoff, deep links, phone nav, `/auth.html` redirect URLs and 1.5.0 examples.
- [x] P8: `node --check` on browser scripts; `npm test` green; version bumped
      1.4.0 → 1.5.0.
- [ ] P9: Manual: add `http://127.0.0.1:4317/auth.html` (or the local `/**` wildcard) to
      Supabase redirect URLs, then exercise a real confirmation/magic/recovery email
      round-trip.

## Feature: account-backed call scripts (2026-11-05)
- [x] S1: `supabase/schema.sql` — idempotent `public.script_libraries` table
      (`user_id` primary key, `active_id`, `scripts` JSON array, timestamps), array/length
      checks, `updated_at` trigger, and owner-only select/insert/update/delete RLS.
- [x] S2: `public/scripts-core.js` + `test/scripts-core.test.js` — `scriptStoreFromRow`,
      `scriptLibraryRow`, and `isMissingScriptTableError`; row-shape round-trip and
      missing-table tests.
- [x] S3: `public/app.js` — account-scoped cache key
      `leadAtlas.scripts.v1.<user-id>`, dirty marker, debounced full-library write-through,
      load on `enterApp`, legacy-key migration, flush on close/sign-out, sign-out reset, and
      **Saved to account** / **Local only** save states.
- [x] S4: `public/app.html` — script dialog copy now describes account storage.
- [x] S5: README and `docs/CALL-SCRIPTS.md` — account sync, cross-device behavior,
      privacy boundary, and troubleshooting.
- [x] S6: `docs/SUPABASE-SETUP.md`, TASKS and MEMORY — table list, verification queries,
      failure modes, and the manual schema run.
- [x] S7: Browser harness with a fake Supabase API — verified legacy migration, create/edit/
      default sync, flush on close and sign-out, reload from the account row, a fresh browser
      loading the cloud library, **Saved to account** at 390 px with no dialog overflow, and
      the missing-table fallback to **Local only** with the legacy library intact.
- [x] S8: Live Supabase: ran `supabase/schema.sql` in the SQL Editor, then created a
      temporary script in one browser session, saw it in an independent sign-in, deleted it,
      and saw the deletion in the second session. The temporary script was removed; the test
      account’s library is empty again.
- [ ] S9: Manual (optional): restart the local dev server so it serves 1.6.1, then re-run
      the script flow and the account/local-only badge checks on desktop and 390 px.

## Refinement: inline call script at the bottom of reports and leads (2026-11-07)
- [x] R1: `public/app.html` — added `#reportScriptSection` after the report pager and
      `#drawerScriptSection` after **At a glance**; both are plain reading surfaces with no
      reveal button.
- [x] R2: `public/app.js` — `renderReportScript()` fills the active/default script with the
      report query; `renderDrawerScript(lead)` fills it with the open lead’s details. Both
      refresh from `renderScriptChip()`, `renderReport()`, and `openLead()` so edits, default
      changes, and new scans update live.
- [x] R3: `public/styles.css` — editorial two-column report panel (stacked at ≤820 px) and
      drawer reading card, reusing the serif body, orange rule, and paper/white tokens.
- [x] R4: README, `docs/CALL-SCRIPTS.md`, TASKS and MEMORY updated; `node --check` and
      `npm test` (198/198) green; version bumped 1.6.0 → 1.6.1.

## Deployment: Vercel production (2026-11-05)
- [x] D1: `src/server.js` — default export is a lazy Express request handler built on the
      first request with `canRestart: false`; named `createApp` remains for local use and
      tests. This fixed the 300s function timeouts caused by exporting the factory itself.
- [x] D2: `vercel.json` — `/` → `/index.html` rewrite, security headers, and CSP for static
      HTML and function responses.
- [x] D3: `.vercelignore` excludes `.env*`, `.vercel`, tests, docs and node_modules;
      `.gitignore` ignores `.vercel/`.
- [x] D4: Linked the existing `lead-atlas` project in team `adityatek14-4344`; kept the
      Express preset, root `.`, no build/output, Node 26.x.
- [x] D5: Added `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SELF_UPDATE=off` for Production,
      Preview, and Development. No service-role key.
- [x] D6: Disabled Deployment Protection (Vercel Authentication) so the site is public.
- [x] D7: Preview deployment passed public pages, CSS/JS, `/api/health`, `/api/config`,
      `/api/version`, the `/api/runs` missing-token 401, CSP/security headers, a real
      password sign-in, workspace 1.6.0, **Saved to account**, and a 390 px phone pass with
      no console errors or overflow.
- [x] D8: Promoted the tested deployment to Production; alias
      `https://lead-atlas-ochre.vercel.app` serves the same build.
- [x] D9: Live Supabase `script_libraries` verified and cross-device create/see/delete/see
      passed; temporary script cleaned up. No paid Apify scan was run.
- [x] D10: README, MEMORY, TASKS, AGENTS, and `docs/SUPABASE-SETUP.md` updated with the
      production URL, project settings, env vars, serverless adapter, deployment protection,
      and redirect-url caveat.
- [ ] D11: Manual: add `https://lead-atlas-ochre.vercel.app/auth.html` and
      `https://lead-atlas-ochre.vercel.app/**` to Supabase **Redirect URLs**, set the Site
      URL, then test confirmation, magic-link, and password-recovery emails.
- [ ] D12: Commit and push the working tree. The live deployment came from the local working
      tree; the GitHub-connected project still points at `df898b2`, which has the old server
      default export.

## Feature: call-status marker on phone numbers (2026-11-13)
- [x] C1: `public/outreach-core.js` - pure `CALL_MARK` (`open` / `called` / `blocked`) and
      `callMarkForStatus()` mapping, with unit coverage in `test/outreach-core.test.js`.
- [x] C2: `public/app.js` - green dot on an uncalled phone number and a green tick after the
      phone link is tapped. `markLeadCalled()` upgrades only `To contact` leads, writes the
      outreach ledger synchronously, and defers the visual swap so the `tel:` handoff is not
      interrupted. A DNC lead keeps its stop marker and an existing call date is never
      replaced.
- [x] C3: Report table/cards and the lead drawer contact book both render the marker;
      `renderDrawerContacts()` and the drawer/table phone click handlers keep them in sync.
      `visibilitychange` / `pageshow` refresh covers returning from the dialer.
- [x] C4: `public/styles.css` - compact dot/tick/stop markers, a 32 px phone tap target at
      phone widths, truncating contact text, and a 20 px marker in the drawer.
- [x] C5: `public/app.html` - the report footnote tells the operator that tapping a phone
      number ticks the lead as reached out.
- [x] C6: Verified with Playwright at 390 px and 1280 px against a fake Supabase API:
      dot -> tick on a table tap, drawer tap marks both surfaces, tick survives reload and
      re-import, a second tap keeps the original timestamp, DNC stays blocked, no overflow,
      and no console/page errors. `npm test` 199/199 and `node --check` green.
- [x] C7: Version bumped 1.6.1 -> 1.7.0; README, TASKS and MEMORY updated.

## Feature: outreach dashboard, accurate leads, stable indexes, quality gate and filter repair (2026-11-13)

### Completed work
- [x] A1: `public/lead-identity-core.js` — canonical contact identity shared by the server
      and browser: normalized place ID, phone, email and name+address keys; deterministic
      stable IDs; union-find duplicate grouping with fixed-point passes; stable `index`
      assignment that never depends on table position. Unit tests cover every key, merge
      bridge, ID fallback, index repair and immutability.
- [x] A2: `src/leads.js` — uses A1 for scrape dedupe and merges; fills missing fields
      without mixing two places; recomputes derived fields (id, phone, domain,
      hasWebsite, maps URL) after every merge; preserves a stable lead index; drops leads
      below the requested minimum stars/reviews after normalization and reports why.
- [x] A3: `public/import-core.js` — uses A1 for import dedupe and stable IDs; merges field
      gaps without duplicate contacts; assigns stable indexes. Round-trip, reorder and
      repeat-import tests keep every contact's ID and number.
- [x] A4: `public/report-core.js` — pure report filter/sort/pagination engine. Filters:
      website, contact reachability, outreach mark, minimum rating, minimum reviews,
      search. Sorts: best rated, lowest rated, most reviewed, name, last contacted.
      Deterministic tie-breaks; the lead's own index survives filter/sort/page. Tests
      cover every option, malformed input and page boundary.
- [x] A5: Setup quality gate — Minimum reviews (default 10) sits beside Minimum rating,
      validated on the server, surfaced in the brief, and enforced after the scan because
      Apify has no review-count filter. Validation and lead tests cover 0, empty, `all`,
      `any`, invalid values, the 40-vs-50 example, and merged rows.
- [x] A6: `public/analytics-core.js` — local-day outreach aggregation from saved leads:
      reached today, yesterday comparison, 14-day day-wise series, current-month totals,
      source split (scan/import/unfiled) and reached/to-call counts, account label.
      Fixed-clock tests cover local midnight, invalid dates and status-only rows.
- [x] A7: Dashboard — fetches lead activity in pages, renders today/month cards, a 14-day
      bar chart and a scan/import/contacted breakdown; updates instantly when a saved lead
      is marked or a report is saved/deleted.
- [x] A8: Report UI — wired the pruned filters/sorts, Reviews filter, stable lead numbers,
      removed the duplicate outreach select, resets page on every change, keeps counts and
      header sort in sync, and keeps every control keyboard/phone usable.
- [x] A9: Docs + verification — README/TASKS/MEMORY updated, version 1.7.0 → 1.8.0,
      `npm test` 290/290, `node --check` green on all touched modules, and a static
      iframe smoke at 390 px and 1280 px found no horizontal overflow, the analytics
      section visible, review controls present, and `#filterOutreach` gone.

## Feature: instant workspace boot and signed-in home redirect (2026-11-13)

### Work
- [x] B1: `public/boot-cache-core.js` — validated, user-scoped cache snapshots for the
      dashboard (reports, stats, activity) and server config. Pure parse/serialize helpers
      with versioning, size caps (200 reports / 5,000 activity rows) and corrupt/outdated
      data rejection.
- [x] B2: `public/session-guard.js` — a tiny blocking head script for the marketing home:
      when both stored Supabase tokens exist, replace `/` with `/app.html#dashboard` before
      the page paints. Never runs on other public pages; malformed storage or blocked
      navigation leaves the page usable.
- [x] B3: `public/index.html` — loads the guard in the `<head>` so a signed-in visit never
      flashes the landing page.
- [x] B4: `public/app.js` — boots from the cached config and dashboard snapshot, shows the
      workspace and target view immediately, refreshes profile/scripts/library together,
      fetches reports + counts + activity in one `Promise.allSettled`, keeps cached data on
      a failed refresh, writes the cache after loads and marks, and clears it on sign-out.
- [x] B5: Tests — `test/boot-cache-core.test.js` and `test/session-guard.test.js` cover
      parse/serialize, versioning, caps, corrupt entries, and redirects for stored,
      missing, malformed and blocked sessions. Full suite 310/310.
- [x] B6: Docs + verification — README/TASKS/MEMORY updated, version 1.8.0 → 1.9.0,
      `npm test` 310/310, `node --check` green on all touched modules, and a local browser
      smoke: a stored session on `/` reached `app.html#dashboard` instead of staying on the
      marketing page; the fake token was then rejected, returned to sign-in, and both the
      session and dashboard cache were cleared.
- [x] B7: `feat/instant-dashboard-session` pushed; PR #2 opened against
      `feat/outreach-dashboard-stable-leads` with `PR-1.9.0.md` as the description —
      https://github.com/Adityasharma-in/Lead-Atlas/pull/2.


## UI redesign: Survey Signal + drawer polish (2026-11-14)
- [x] U1: Replace the lavender "Atlas After Dark" skin with the Survey Signal system in
      `public/atlas.css` — chalk/forest ground, hi-vis lime signal, ultramarine links,
      oxide danger, Archivo + Spline Sans Mono, compact field-instrument shapes, and
      reduced-motion-safe entrance motion.
- [x] U2: Recolor every visible map SVG (landing hero, shared final CTA, auth mini-map,
      dashboard quick scan) and rebuild the report table for compact mobile cards.
- [x] U3: Keep the existing no-build JS contracts intact — IDs, `is-*` state classes,
      `hidden`, hash routes, dialogs and data flows. `styles.css` / `workspace.css` remain
      layout scaffolding under the new skin.
- [x] U4: Rebuild the setup result slider as a thin instrument track with a circular lime
      handle; remove the legacy ultramarine 4px track and the rounded-square blob thumb.
- [x] U5: Fix the lead drawer "At a glance" grid — remove the legacy table border/line
      background that showed an olive empty cell and vertical divider; add `<wbr>` break
      points after commas in long lead names so credentials no longer split mid-word.
- [x] U6: QA — desktop and mobile screenshots across all pages and dialogs; computed-color
      audit clean for legacy lavender/orange values; `npm test` 310/310; `node --check`
      green; CSS braces balanced. No commit or deploy yet.
## UI polish: search bars, control heights, dashboard quick card (2026-11-14)
- [x] Report and library search bars are now single clean fields (40px) with transparent
      inner inputs; the script-dialog search is 34px. The global form-control rule no longer
      paints a second bordered input inside the search label.
- [x] App buttons are 42px tall (small buttons 34px), with 22px/18px primary icon tiles.
      The library "New scan" and setup "Run the scan" buttons no longer sit at 52-54px.
- [x] Setup text inputs and rating/review selects are 42px tall with clear right-side
      chevron space; the legacy 50px field height no longer leaks through.
- [x] Dashboard quick-scan card now uses a full-bleed map behind bottom-aligned content,
      with a lime gradient for readability instead of a 130px strip and empty lime block.
- [x] QA on desktop and mobile; `npm test` 310/310; CSS braces 1845/1845; no functional,
      API, schema or dependency changes.

## Feature: Call mode - one lead at a time (2026-11-17)
- [x] C1: Planning - `docs/CALL-MODE.md` records the problem, goals, non-goals (durable
      follow-up task deferred), acceptance criteria, session state, queue rules, data
      writes, keyboard/focus, accessibility, responsive behavior, failure modes and test
      plan before implementation.
- [x] C2: Pure core - `public/call-mode-core.js` with `CALL_ACTIONS`, `CALL_NOTE_PRESETS`,
      `planCallSession`, `stepCallQueue`, `resolveCallShortcut`, `appendCallNote` and
      `callProgress`; no DOM, storage or network access.
- [x] C3: Tests - `test/call-mode-core.test.js` covers report-order planning, duplicate and
      missing ids, blocked filtering, requested/blocked/all-contacted starts, clamping,
      completion, shortcut guards, preset appending (added/duplicate/full/empty) and
      progress. Full suite 333/333.
- [x] C4: Workspace UI - report hero and drawer entry points, `#callModeDialog` with lead
      card, dialable phone (same six-digit rule as the drawer), address, filled script
      picker, outcome group, note presets and footer navigation; `state.callMode` plus
      `renderCallMode`, advance/outcome/note/preset controllers and a document-level
      shortcut map.
- [x] C5: Data path - status changes reuse `setOutreachStatus()`; note-only saves share a
      new `writeOutreachNote()` helper with the drawer, so the ledger, saved-report sync,
      Undo toast and exports stay identical. No schema, API, CSP or dependency changes.
- [x] C6: Styling - Survey Signal CALL MODE section in `public/atlas.css`: signal entry
      buttons, full-height dialog stage, two-column desktop body, thumb-row mobile footer
      above the safe area, 16px mobile inputs, empty/complete panels, and toast offsets.
- [x] C7: Verification - `npm test` 333/333, `node --check` green on `app.js` and
      `call-mode-core.js`, no duplicate HTML ids, every call-mode id referenced by JS
      exists, CSS braces balanced and no undefined color tokens. Account-gated browser
      smoke remains documented in README and `docs/CALL-MODE.md` because the flows need a
      signed-in Supabase session.
- [x] C8: Docs + release - README call-mode section, keyboard table, structure/test
      coverage and deferred follow-up note; TASKS/MEMORY updated; version 1.9.0 to 2.0.0
      under the house minor-cap rule. Shipped on `feat/call-mode` as PR #4, stacked on
      PR #3.


## Feature: report page polish from the call-mode preview (2026-11-17)
- [x] P1: Remove the report hero **Call sheet** button. The drawer **Read call script**
      action is the single call-sheet entry point; the inline script card stays.
- [x] P2: Remove the report hero **Data desk** button. The report nav link and the
      header/hero entries remain, so the desk is still reachable from the report.
- [x] P3: Rebuild the inline script card as one column - compact dark header above a
      full-width paper reading surface, inherited padding/gap/inner border reset, signal
      stripe on the top edge, 72ch measure, header stacked at 980px.
- [x] P4: Docs and version - README and CALL-SCRIPTS wording, version 2.0.0 -> 2.0.1,
      `npm test` 333/333, `node --check`, structural checks.
- [x] P5: Remove the global top-bar **Scripts** chip and its CSS/JS. Sidebar **Call
      scripts** and the dashboard card stay as the library entry points; drop the dead
      cache ids, click binding and count/title logic; rename `renderScriptChip()` to
      `renderScriptSurfaces()`; point empty-state copy at the menu; `npm test` 333/333.

## Feature: scan progress page rebuild (2026-11-19)
- [x] G1: Replace the dark radar progress view with a chalk survey sheet in
      `public/app.html` + `public/atlas.css`: ink header with lime highlighter, live-survey
      chip, bordered map with roads/blocks/park hatch, blueprint route, count plate and
      scale bar, plus a white "Run readout" console with ticked track and numbered steps.
- [x] G2: Motion is event-driven only - removed the radar sweep, pin ping and active-step
      pulse; the route fades in once, pins pop in as leads arrive, the count ticks on
      change, and the progress bar animates width. Reduced motion still disables it.
- [x] G3: Pins are generated from the run's item count (12 fixed spots) by `setPlotCount()`
      in `public/app.js`; reset clears them and the map foot reports "N plotted" or
      "N of M plotted".
- [x] G4: Fixed the single-column map overflow at 390-1080px by pinning its width before
      the aspect ratio (Chrome derived a 453px width from the 340px min-height); removed
      the dead compass "N" label.
- [x] G5: Verified at 1440, 820 and 390px; `npm test` 333/333; no API, schema, CSP or
      dependency changes.

## Feature: Follow up outreach state (2026-11-20)
- [x] F1: `public/outreach-core.js` adds `OUTREACH.FOLLOW_UP` (`follow-up`) to the state set,
      labels, alias matching (`follow up`, `followup`, `callback`), call marker, and counts;
      follow-ups count as reached in the progress rate.
- [x] F2: Reports get a fourth tally/filter, a follow-up progress segment, and a fourth
      mini-button in the outreach column with a clock marker.
- [x] F3: The lead drawer and call mode get a **Follow up** choice; call mode adds the `F`
      shortcut and reports follow-ups in the session summary.
- [x] F4: `supabase/schema.sql` replaces the three-value `outreach_status` check with a
      four-value check idempotently; the dashboard reached count includes follow-ups.
- [x] F5: Tests cover normalization, call markers, counts/rate, filtering, shortcuts and
      analytics; `npm test` 334/334 and `node --check` green.
- [x] F6: README, `docs/CALL-MODE.md` and `docs/SUPABASE-SETUP.md` explain the fourth state
      and the schema re-run; MEMORY updated; patch version bumped to 2.0.2.

## Fix: follow-up persistence and durable outreach sync (2026-11-21)
- [x] P1: `public/outreach-sync-core.js` — pure patch/payload builders, legacy-schema
      downgrade and reconstruction, queue normalization/coalescing, retry backoff, and
      Supabase UUID validation; `test/outreach-sync-core.test.js` covers them.
- [x] P2: `public/app.js` — account-scoped outreach ledger and queue, coalescing that drops
      superseded writes, row-id-first updates, zero-row detection, legacy constraint
      fallback, online/visibility/pagehide `keepalive` flushes, and a sign-out flush.
- [x] P3: `hydrateOutreach` prefers a pending write, then the saved row, then a file mark,
      then the local ledger; a local-newer mark self-heals back into the queue.
- [x] P4: Save-report inserts use returned row ids, dedupe `lead_key` values, normalize
      `contacted_at` and `review_count`, and remove the report row if a lead batch fails.
- [x] P5: `supabase/schema.sql` and
      `supabase/migrations/20261121_follow_up_outreach_status.sql` upgrade the check
      idempotently and promote legacy `contacted` + payload follow-up rows.
- [x] P6: `public/supabase-client.js` accepts `keepalive` and a narrow returning `select`;
      `test/supabase-client.test.js` covers the request shape.
- [x] P7: README and `docs/SUPABASE-SETUP.md` document the queue, account scoping, fallback,
      and migration; `npm test` 353/353 and `node --check` green; version 2.0.2 -> 2.0.3.

## Fix: outreach status integrity audit (2026-11-22)
- [x] A1: `public/outreach-core.js` — `outreachKeyForLead` now shares the canonical
      duplicate identity (place -> phone/email -> name + address -> id); a timestamp-only
      entry is not a mark; `outreachEntryIsNewer`, `outreachEntryStrictlyNewer` and
      `outreachEntryMarkSignature` make equal stamps resolve to the database.
- [x] A2: `public/outreach-sync-core.js` — a native status that disagrees with its payload
      is authoritative, including the row's `updated_at`; a `to-contact` row never keeps a
      stale call date; queued legacy patches promote to the precise state once the schema
      is migrated.
- [x] A3: `public/app.js` — the ledger is report-scoped (`<reportId>::<leadKey>`); scans and
      imports hydrate with `useLedger: false`, so every new lead starts **To contact**
      unless the file itself carries a status, date or note. Queued writes carry
      `baseUpdatedAt`; a zero-row update reads the row and only lets a strictly newer user
      mark land, otherwise the database wins.
- [x] A4: `public/import-core.js` — a contacted flag or call date can never downgrade a
      follow-up or do-not-contact mark; a merged **To contact** row drops an inherited call
      date.
- [x] A5: Tests — outreach, sync and import suites extended; `npm test` 365/365 and
      `node --check` green on all touched browser modules.
- [x] A6: README, TASKS and MEMORY updated; version 2.0.3 -> 2.0.4.
- [x] A7: PR #8 merged to `main` (`2dc50fa`) and deployed to production; the live alias
      reports version 2.0.4 and serves the updated outreach modules.

## Redesign: React workspace and marketing revamp (2026-11-29)
- [x] R1: Added a Vite + React 19 build in `frontend/` with five entries (home, how it
      works, pricing, auth, app) emitting into `public/`; kept the Express/Vercel static
      serving and CSP unchanged.
- [x] R2: Rebuilt the marketing pages and auth screen as React components with the
      Bricolage Grotesque / Manrope / JetBrains Mono type system, near-black forest
      surfaces, signal-lime accents, and the survey-grid motif.
- [x] R3: Rebuilt the workspace shell, all seven views (dashboard, library, scan, progress,
      report, data desk, scripts), and every overlay (lead drawer, call sheet, call mode,
      save dialog, key dialog, account menu) on the shared external store.
- [x] R4: Preserved auth, scans and polling, saved reports, library, imports/exports,
      outreach marks and notes, follow-up, call scripts, call mode, Apify key management,
      self-update, and Supabase persistence; the tested browser-core modules remain in
      `public/` and are still imported directly.
- [x] R5: Fixed the `OutreachPill` label fallback, added the missing `code` icon, and
      renamed the progress view wrapper so it no longer collides with the 6px progress bar
      class.
- [x] R6: Added responsive report lead cards at 680px, two-up filter selects, an aligned
      contact column, and a full-width odd stats cell; verified at 390px.
- [x] R7: Verified desktop and mobile pages with a seeded CDP harness (Supabase REST/auth
      mocks) and a mocked scan lifecycle (brief -> progress -> report -> save); no console
      errors or JS exceptions.
- [x] R8: `npm test` 365/365, `npm run build` green; README, AGENTS, TASKS and MEMORY
      updated for the Vite workflow.
- [x] R9: Restored the blocking signed-in home guard (`public/session-guard.js`) in the
      React home `<head>`; signed-in visits still jump to `app.html#dashboard` before the
      marketing page paints, and signed-out visits render normally.
- [x] R10: Removed the superseded vanilla UI files (`app.js`, `site.js`, `auth-page.js`,
      the old CSS files and the unreferenced dashboard prototype); the tested browser-core
      modules remain, and the app version is bumped to 2.1.0.
