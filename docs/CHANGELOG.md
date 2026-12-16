# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed: stream listener gives each browser the right next step
- A client already in Chrome was told to "open it in Chrome". `assets/stream-env.js` (new) detects the OS, iOS version, browser and in-app browser (Instagram, Facebook, Messenger, LinkedIn, Gmail, Google app, LINE, WhatsApp, TikTok, Snapchat, Android WebView) and picks the advice: iPhone/iPad before iOS 26 is told to update iOS or use a computer (no Chrome button, Chrome on iOS can't help); in-app browsers get that app's route to Safari or Chrome; Chrome/Edge that can't decode AAC get "update Chrome", the Windows N Media Feature Pack note, or "install Google Chrome, not Chromium"; Chrome older than 94 gets "update Chrome"; Firefox and older Safari still go to Chrome. Pages served over http get a secure-link button.
- Every unsupported screen shows a small "Details for Matthew" code (e.g. `ios18-crios-no-audiodecoder`) and a Copy details button (UA, platform, failed check, page URL without the room id).
- New `/listen/check/` (noindex): the same local checks with no room id and no relay connection, showing "You're all set" or the fix, so Matt can send it before a session.
- Unit tests: `node tests/stream-env.test.js`. The playback path is unchanged.

### Added: text-ahead note on the in-studio Creative Date checklist
- `src/docs/creative-date-checklist-in-studio.html`: a blue "Important: Text Me First" callout above Session Logistics, with the key details in bold, asks clients to text at least a full day ahead with their full name and that it's for the Creative Date, so the number is saved and day-of texts get through filters.

### Changed: install notes in the TRYBA Strip and Transpose All downloads
- Both zips were re-uploaded under the same names with a `How to install.txt` that walks through adding the devices to Live's User Library (Transpose All's replaces the 1.0 PDF manual). The devices are unchanged. The links in `assets/page-configs.js` carry a new `?v=` so Cloudflare serves the new files.

### Changed: TRYBA Strip 1.2 download
- The download page links `downloads/TRYBA Strip 1.2.zip` on R2 (1.1 stays in the bucket): Stay in front brings the window back on every clip or track selected in Live, and Min. silence defaults to 1200 ms.

### Fixed: TRYBA Strip screenshot button labels
- `images/tools/tryba-strip-window.svg` re-rendered with real Arial text widths, so "All clips on track" and the other button labels sit centred, and with Min. silence at 1200 ms (the new default).

### Changed: TRYBA Strip 1.1 download
- The download page links `downloads/TRYBA Strip 1.1.zip` on R2 (1.0 stays in the bucket): Enter-only "Strip and next track", track selection with All clips on track, Open / close that brings a hidden window back, hover help, Grid adds 1/16 and 1/32, Preview and Save as default removed. The tools page screenshot shows the 1.1 window.

### Changed: one requirement line for every Max for Live device
- TRYBA Strip and Transpose All on the tools and download pages read "Requires Ableton Live 12 or higher, with Live Suite or the Max for Live add-on". Transpose All's heading drops "Suite" now that the line covers it.

### Added: TRYBA Strip on the tools and download pages
- **`src/tools.html`**: TRYBA Strip (strip silence in Ableton Live, Max for Live, Live 12) listed first, with a new logo (`images/tools/tryba-strip-logo.svg`) and a screenshot of the device window (`images/tools/tryba-strip-window.svg`, rendered from the device's drawing code in the `max4live` repo).
- **Download page**: a TRYBA Strip download (`downloads/TRYBA Strip 1.0.zip` on R2, the frozen device plus an install note) with its own donate widget (`tool: tryba-strip`).

### Changed: Transpose All 1.1 download
- The download page links `downloads/Transpose All 1.1.zip` on R2 (1.0 is still in the bucket): both devices in the TRYBA MUSIC look, a Donate button on the Send device, and the Outfit font as an optional extra. Built in the `max4live` repo (`devices/transpose-all`).

### Added: trace donations from inside the devices
- `/donate?tool=<id>&from=device` (the Donate buttons in TRYBA Strip and Transpose All 1.1) records `metadata.source = device` in Stripe, so device donations are told apart from the donate page and the download page. `functions/api/donate.js` accepts `device` as a source.

### Fixed: stale cached scripts after a deploy
- Browsers keep `/assets` files for up to 4 hours, so right after the /donate deploy a cached `page-configs.js` (with no `donate` entry) left the page without its donate widget. `.eleventy.js` now sets an `assetVersion` (the Cloudflare commit SHA, or the build time locally) and `base.njk` plus the donate widget links add `?v=` with it, so every deploy fetches fresh scripts and styles.
- `/donate` also falls back to the `tools-download` config if `donate` is missing.

### Added: /donate page for tools outside the download page
- **`src/donate.html`** (new, noindex) at `/donate/`: one inline Stripe donate widget with $5 (selected), $10, $20 and Other. `?tool=tryba-strip` (or `transpose-all`, `stem-logic`) names the tool in the heading and copy and tags the payment with it; without it, the donation counts as `general`. The TRYBA Strip Max for Live device's Donate button links here.
- **`assets/donate-widget.js` / `.css`** (new): the download page's widget code and styles moved out of the page so both pages share one implementation. `initDonateWidgets(pageConfig, { amounts, defaultAmount, source, paymentLinkFor })`; the download page keeps $5 / $10 / $25.
- **`functions/api/donate.js`** accepts `tryba-strip` and an optional `source` (`download-page` or `donate-page`), recorded as `metadata.source`.
- Every widget prompt and the Stripe checkout item now read "Donate to Matthew Tryba" / "Donation to Matthew Tryba" instead of naming the tool. The tool still tags each payment (`client_reference_id`, `metadata.tool`) for per-tool totals.
- **`assets/page-configs.js`**: the Stripe publishable key and Payment Link are shared constants, used by both `tools-download` and the new `donate` entry.

### Changed: Creative Date Checklist, Zoom to Remote
- New **`src/docs/creative-date-checklist-remote.html`** (renamed from the Zoom page) says "Remote" instead of Zoom and drops the "Zoom Desktop installed" requirement, since calls now run on Google Meet. The docs index links to it.
- **`src/docs/creative-date-checklist-zoom.html`** is now a noindex redirect stub (meta refresh, relative URL so the secret `DOCS_BASE` stays out of the repo), so links already sent to clients keep working.

### Changed — Inline Stripe donations on the tools download page
- **Why:** donations stopped after switching to a Stripe Payment Link button that opened checkout in a new tab. Each tool now has an inline widget: pick $5 / $10 / $25 or type an amount, press Donate, and Stripe's Embedded Checkout mounts right under the tool. On success the widget swaps to a thank-you message; the visitor never leaves the page.
- **`functions/api/donate.js`** (new) creates the embedded Checkout Session (`ui_mode: embedded`, `redirect_on_completion: never`, `submit_type: donate`) for $1 to $1,000, tagging `client_reference_id` and `metadata.tool` with the tool id so per-tool attribution matches the old Payment Link setup. Stripe API version is pinned in the function.
- **Setup:** `STRIPE_SECRET_KEY` in Cloudflare Pages env vars, and `stripePublishableKey` in `assets/page-configs.js`. Until both are set, the Donate buttons open the Payment Link as before; if checkout fails to load, the widget offers the Payment Link.
- Removed the "Enjoying These Tools?" section (tier list, general donate widget, and recurring-donation link); each tool's widget now reads "Donate to {tool}." with "Secure checkout by Stripe." on the next line.

## [2.3.0] - 2026-08-27

### Added — Client documents moved to an unguessable, environment-controlled base path
- **Why:** `/docs/` was a guessable, literal path — anyone who tried it would find the whole client-documents section. `src/docs/docs.11tydata.js` now builds the base segment from the `DOCS_BASE` environment variable instead of the literal string `"docs"`.
- **This repo is public on GitHub**, which rules out hardcoding the random segment anywhere in tracked files — a value committed to a public repo isn't a secret. `DOCS_BASE` is set only in the Cloudflare Pages dashboard (Production and Preview), never in source. `npm run serve` has no such variable and falls back to `docs` for local development; a Cloudflare Pages build (detected via the `CF_PAGES` variable Cloudflare injects on every build) throws instead of silently falling back if `DOCS_BASE` is missing, so a forgotten variable can never ship the guessable default to production.
- **`src/docs/index.html`** re-enables Nunjucks (`templateEngineOverride: njk` in its own front matter, overriding the directory's `false`) so its links build from the `docsBase` data value instead of a literal path — it's the one file in the directory fully authored here, so no client-text-collision risk.
- Fixed a bug caught while building this: `data.page.fileSlug` for an `index.html` resolves to the *parent directory's name* ("docs"), not `"index"` — an Eleventy quirk to keep sibling index files from colliding. The permalink function now checks `data.page.inputPath.endsWith("/index.html")` instead.
- Every document's own slug (`services-and-pricing`, `studio-rates`, etc.) stays a plain, readable filename — only the shared base segment is the secret, so `src/docs/` itself is still pleasant to work in.

### Added — Zoom Creative Date Checklist
- The Release Order always called for a Zoom version alongside the In-Studio one; only the PDF (`uploads/Creative Date Checklist - Zoom - TRYBA MUSIC.pdf`) existed. `src/docs/creative-date-checklist-zoom.html` is hand-authored from that PDF's content, matching the In-Studio page's structure and design-system markup — same "What to Bring" numbered items, with a "Tech Setup" callout (stable connection, be ready to sing) in place of the In-Studio "Session Logistics" (address/parking/arrival) box. No Claude Design `.dc.html` source exists for it, so `scripts/import-design-doc.py` does not touch this file — noted in a comment at the top.
- `src/docs/index.html` and `docs/CLIENT-DOCUMENT-RELEASE-ORDER.md` present Zoom and In-Studio as two links under one "Creative Date Checklist" entry, matching how they're actually chosen (by session type, not by sequence).

## [2.2.0] - 2026-08-26

### Added — Client documents as unlisted pages under `/docs/`
- **Why:** the client-facing documents (rate cards, service menus, prep checklists, FAQs) were authored in Claude Design and sent as PDF attachments. Every edit meant re-export, re-download, re-send — and superseded PDFs live in clients' inboxes forever, so there was no single source of truth. They are now unlisted pages: send the link once, and it always shows the current version. **The repo is now the source of truth**; Claude Design is a drafting tool you pull redesigns from.
- **Ten documents** at `/docs/<slug>/` — Services & Pricing, Studio Rates, Production Pathway, Creative Date Checklist (In Studio), Remote Vocal Recording, Remote Vocal Tech Setup, and four FAQs (PROs/copyrights/splits, distribution, promotion, sync). `/docs/` is an unlisted index of all of them, ordered to match `docs/CLIENT-DOCUMENT-RELEASE-ORDER.md`.
- **Unlisted, not private.** `src/docs/docs.11tydata.js` sets `noindex: true` for the whole directory, so these stay out of search engines and out of `sitemap.xml` — but a link can still be forwarded. The Profit & Loss statement was deliberately **not** migrated for this reason.
- **`assets/doc.css`** consolidates the near-identical `<style>` block each Design export carried inline: the paper column, the print running header/footer scaffold, the FAQ card components, and IBM Plex Mono (Outfit already came from `shared-styles.css`). Scoped under `.doc`, and loaded only when a page sets `docPage: true`. The print block hides site chrome so Cmd+P → Save as PDF still produces the original document — one source, both outputs.
- **`base.njk`** gained a `docPage` conditional: the stylesheet link, a screen-only "Save as PDF" + last-updated bar, a `doc-page` body class, and a guard that skips the persistent now-playing audio bar on documents.
- **`scripts/import-design-doc.py`** re-imports a redesign from a Claude Design export — strips the `<x-dc>`/`<helmet>` wrapper, converts `<image-slot>` custom elements to plain `<img>`, drops the pixel width/height the canvas editor stamps on resized elements (one had a paragraph pinned to 589px, which broke mobile layout), and rewrites asset paths to `/images/docs/`.
- **`templateEngineOverride: false`** on the directory so a literal `{{` in future document text can't break the build; the permalink is a function and the last-updated date renders in the layout as a result.
- Document images added under `images/docs/` (~684KB).
- **Production Pathway reflows to cards on phones.** The roadmap's 8x4 grid cells are now grouped into row wrappers carrying `display: contents`, which removes them from layout entirely — so the desktop grid and the printed landscape sheet are untouched. Below 720px the wrappers become one card per phase: phase name as the heading, then each populated column beneath it with a small label, empty cells hidden, and the deepening blue kept (each cell already carries its row's background). Considered rendering it as an image instead and rejected it: the table carries three live links including the DistroKid referral, and an image would also reintroduce the export-and-sync loop this whole change removes.
- **Narrow-screen fixes.** These layouts were built for 8.5in paper, and two patterns don't survive a phone column: a label-and-price row (the label is elastic, the price is `white-space:nowrap`, so the price paints out through the card's right edge), and the Production Pathway's four-column roadmap grid (which sets `overflow:hidden`, so squeezing it silently clips text). Rows now wrap — unscoped, since flex only breaks a line when content genuinely doesn't fit — and the roadmap scrolls inside its own container below 720px instead of being crushed. `.doc-frame` also switched to `table-layout: fixed` on screen so the single-column print scaffold obeys its container instead of growing to its widest child. Print output verified unchanged throughout: PDFs for five documents are identical in size before and after, differing only in their embedded `CreationDate`.

## [2.1.0] - 2026-07-15

### Changed — Formbold retired; forms now log to Google Sheets + email via Resend
- **Why:** Formbold's free plan locks notification-email subject editing (and offers no `_subject`-style hidden-field override), and at 1–2 submissions/week a third-party form backend wasn't earning its keep.
- **Contact forms** (home, `/welcome-2`) now post to a new Pages Function `/api/contact` (`functions/api/contact.js`) selected by `?page=` query param. Each submission is appended to the **"Website Form Submissions" Google Sheet** and emailed to `matthew@matthewtryba.com` via Resend with a per-page subject (`New lead from home page — <name>`, etc.). Reply-to is the lead's address. The `_redirect` hidden field is validated same-origin so it can't be abused as an open redirect.
- **Tools signups** (`/api/tools-signup`) log to the same sheet and send a signup notification alongside the existing download email. Sheet write, download email, and notification run concurrently; each is best-effort — no failure blocks the visitor's redirect, and the notification email is the fallback copy if a sheet write fails.
- **Google Sheets integration** (`lib/google-sheets.js`): service-account auth (JWT/RS256 via Web Crypto, zero dependencies), module-scope token cache, rows appended `RAW` (defends against spreadsheet formula injection from form input). Requires `GOOGLE_SA_EMAIL`, `GOOGLE_SA_PRIVATE_KEY`, `SHEETS_ID` env vars (Production + Preview). `scripts/setup-submissions-sheet.mjs` creates the tab/headers and smoke-tests the auth chain.
- **History consolidated:** all legacy submissions (old Squarespace tools contacts + the three Formbold exports — 344 rows) imported into the sheet, sorted chronologically, with legacy Budget answers preserved in the Message column.
- **Health check** (`GET /api/tools-signup`) now also reports `sheetsConfigured` (booleans only, never values).
- **Removed:** all Formbold forwarding, and the dead `main-landing` config entry in `assets/page-configs.js` (no live page used it). The Formbold subscription simply lapses 2026-09-02; its email notifications are already off.

## [2.0.1] - 2026-07-10

### Changed
- **Tighter header chrome** (`site-chrome.css`) — vertical padding 14px → 10px and logo 44px → 38px site-wide. Under 600px the sticky header now uses a compact two-row layout (26px logo, 16px logo text, smaller nav font and gaps), cutting mobile header height from ~115px to ~71px so it eats far less above-the-fold space on phones.

### Fixed
- **Footer no longer covered by the audio player.** The fixed now-playing bar painted over the footer at the bottom of the page. When the bar activates, `audio-player.js` now measures its rendered height and sets a `--np-bar-height` custom property plus an `np-bar-active` class on `<body>`; `audio-player.css` uses these to reserve matching bottom padding so the footer ends above the bar. The height is re-measured on resize/orientation change since the bar is taller at small breakpoints.

## [2.0.0] - 2026-07-10

### Changed — Migrated off Squarespace to Eleventy + Cloudflare Pages
- **Hosting:** the whole site is now a static Eleventy build (`src/` + `_includes/base.njk`), deployed automatically by Cloudflare Pages on push to `main`. The jsDelivr version-tag + Squarespace Code Injection workflow is retired — version tags and `CDN_VERSION` are no longer used. DNS is on Cloudflare; apex redirects to `www` via a Bulk Redirect rule.
- **Pages:** ported home, about, work, `/welcome-2` landing, and both thank-you pages from the old Code Block snippets (URLs unchanged, so Google Ads final URLs and the obfuscated thank-you links keep working). Rebuilt the Squarespace-only pages — `/faq`, `/tools`, and the download page — in the site's own design system. New `/thank-you-tools` page.
- **Tools delivery:** the `/tools` signup posts to a Cloudflare Pages Function (`functions/api/tools-signup.js`) that records the submission in Formbold, emails the download link via Resend (verified domain, `RESEND_API_KEY` secret in Production + Preview), and always lands on `/thank-you-tools` — the download page is never reachable directly from the form. Consent checkbox removed; copy makes email delivery explicit.
- **Downloads:** Stem Logic 0.1.1 and Transpose All 1.0 now served from the Cloudflare R2 bucket (`downloads/`) instead of Google Drive.
- **Donations:** Squarespace Donation Block replaced with a Stripe Payment Link; per-tool Donate buttons tag the link with `client_reference_id` (`stem-logic` / `transpose-all` / `general`) for attribution.
- **Ads tracking preserved:** site-wide gtag moved into the layout; the per-page Google Ads conversion event Squarespace injected on the thank-you pages is now baked into them.
- **Misc:** new header/nav/footer chrome (`assets/site-chrome.css`) using the SVG Tryba mark as logo + favicon; `_redirects` (`/home`, `/cart`), 404 page, sitemap.xml, robots.txt, LocalBusiness structured data; `squarespace-overrides.css` deleted; old Squarespace custom CSS/Code Injection archived in `migration-reference/`; docs rewritten for the new workflow.

## [1.0.30] - 2026-06-30

### Added
- **GCLID / Google Ads click attribution on form submissions** (`shared-scripts.js`). Every lead can now be tied back to the Google Ads campaign / keyword that produced it.
  - New `initializeAdsAttribution()` reads `gclid` (plus the iOS-era `gbraid` / `wbraid`) from the landing URL and persists each to a first-party cookie (`SameSite=Lax`, 90-day window — matches Google Ads' default click-to-conversion window). A fresh ad click overwrites a stale stored id.
  - On every page it injects the stored click id(s) into **every** `<form>` as hidden inputs (`gclid`, `gbraid`, `wbraid`), so the id is submitted to Formbold alongside name/email/message. Ids with no value are skipped to keep submissions clean.
  - The cookie means attribution survives cross-page navigation and repeat visits — the id only appears in the URL on the first ad-click landing, but the form may be submitted on a different page or in a later session.
  - Added `setCookie()` / `getCookie()` first-party cookie helpers. Wired into both auto-init branches; no per-page HTML changes required (works on the landing and home forms today and any form added later).
  - **Fail-safe:** the entire attribution routine is wrapped in `try/catch` (with per-write and per-form guards) and never touches the form's submit handler. A blank/missing gclid, disabled cookies, or any runtime error can't block the contact submission — worst case the lead simply arrives without a click id.

## [1.0.29] - 2026-06-20

### Changed
- Switched the site's brand typeface from **Manrope** to **Outfit** (Google Fonts, OFL — free for commercial use).
  - Updated the `@import` (weights 400/500/600/700) and the `font-family` declarations on `body`, `.form-control`, and `.form-group` inputs in `shared-styles.css` to `"Outfit", system-ui, sans-serif`.
  - Updated the `:root` font-variable override in `squarespace-overrides.css` (`--heading-font-font-family`, `--body-font-font-family`, `--meta-font-font-family`) to `"Outfit", system-ui, sans-serif !important`, so Outfit wins over Squarespace's Adobe Fonts (Futura PT).

## [1.0.28] - 2026-06-20

### Fixed
- Manrope typeface was not taking effect on the live site. Squarespace's Design panel applies **Futura PT** (Adobe Fonts) site-wide via three `:root` custom properties (`--heading-font-font-family`, `--body-font-font-family`, `--meta-font-font-family`) that all component fonts inherit from, which out-ranked the `font-family` edits in `shared-styles.css`.
  - Added a brand-typeface override to `squarespace-overrides.css` that redefines those three `:root` variables to `"Manrope", system-ui, sans-serif !important`. This file loads after Squarespace's `site.css`, so the whole site now renders in Manrope without touching individual selectors.

## [1.0.27] - 2026-06-20

### Changed
- Switched the site's brand typeface from **Futura PT** to **Manrope** (Google Fonts, OFL — free for commercial use) in `shared-styles.css`.
  - Added `@import` for Manrope (weights 400/500/600/700) at the top of the stylesheet so the font loads without relying on Squarespace/Adobe Fonts.
  - Updated `font-family` on `body`, `.form-control`, and `.form-group` inputs to `"Manrope", system-ui, sans-serif`.

## [1.0.26] - 2026-05-09

### Changed
- Refined contact form double-submission prevention logic in `shared-scripts.js`.
- Improved button "Sending..." animation with a heartbeat check to ensure the status interval clears correctly if the button state changes or is removed.

## [1.0.25] - 2026-05-09

### Changed
- Added `scroll-animate-golden` animation class to testimonial cards on the national landing page.
- Refined formatting of the divider in the contact section for consistency.
- Added links field in forms
- Refined copy on landing page

## [1.0.24] - 2026-05-07

### Changed
- Updated buttons to use animations only on CTA buttons.
- Updated hero background to have subtle grdient from light top to blue background.
- Refactored css styles out of home page and into shared-styles.css for better maintainability and consistency across pages.
- Simplified form labels to "Name" and "Email"

## [1.0.23] - 2026-05-07

### Changed
- Refined button animations: Moved idle breathing and hover aura effects to pseudo-elements (`::before`, `::after`) for better performance and reliability.
- Updated various comments and formatting across CSS and JS files for better readability.
- Standardized comment blocks in `shared-styles.css` and `audio-player-tracks.js`.

## [1.0.22] - 2026-05-06

### Changed
- Submit button cycling dots now driven by JS `setInterval` instead of CSS keyframes — more reliable across all browsers
- Removed unused `dot-fade` keyframe and `.sending-dots` CSS

## [1.0.21] - 2026-05-06

### Added
- Idle breathing animation (`btn-idle-breathe`) on all `.btn` elements — subtle glow pulse at rest
- Sending state animation on submit button — animated dots (`Sending...`) while form submits
- `.btn--sending` class disables idle breathe and sets `cursor: not-allowed` during submission

### Changed
- Removed scroll-triggered button pop effect (unreliable on mobile) — buttons now simply breathe
- Removed `heroTextReveal` animation — hero section is now fully static for reliability on mobile
- Removed `box-shadow` from `.btn` transition to prevent it from fighting keyframe animations
- Local asset loader now checks `!== production domain` instead of `=== localhost`, enabling mobile network preview
- Scroll animate trigger moved to 90% from top (10% bottom margin) so cards animate sooner
- Stripped `scroll-animate` from all `<p>` elements — only headings and cards animate in

### Fixed
- Hero headline invisible on mobile due to CSS animation timing race on slow networks
- `rootMargin` had invalid `%px` units in IntersectionObserver — corrected to valid `%` values
- Invalid RGB value `rgba(26, 115, 256, 0)` corrected to `rgba(26, 115, 232, 0)`
- Stray orphan `}` in `shared-styles.css` that was breaking CSS parsing

## [1.0.20] - 2026-05-06

### Changed
- fixed padding on hero section to be symmetrical.

## [1.0.19] - 2026-05-06

### Changed
- Reduced hero section top padding

### Fixed
- Fixed syntax error in `assets/shared-styles.css`

## [1.0.18] - 2026-04-29

### Added
- Hero section animated gradient background with subtle `heroGradientShift` keyframe animation
- Hero CTA button gradient background with glow effect and `btn-aura-pulse` animation
- Hero text reveal animation (`heroTextReveal`) — h1 and subheadline fade in with slide-up effect
- Scroll-triggered animations via `initializeScrollAnimations()` using Intersection Observer
- Form invite animation — pulsing border on first input field (`initializeFormInviteAnimation()`)
- Contact form entrance animation — triggers when form scrolls into view (`initializeContactFormAnimation()`)
- Shared footer component — `renderSharedFooter()` renders consistent footer across all pages
- Golden shadow pulse animation for service cards and testimonial cards (`.scroll-animate-golden`)
- Scroll indicator SVG in landing page hero section
- `vscode-file:` protocol check for local preview asset loading
- New CSS variables: `--accent-secondary`, `--gradient-primary`

### Changed
- Increased h2 font size from 2.2rem to 3.5rem
- Enhanced `.btn` hover states with gradient background, glow, and transform effects
- Added `scroll-animate` and `scroll-animate-golden` classes to sections, cards, and headings across pages
- Hero content wrapped in `.container` with `z-index: 1` for proper layering over gradient overlay
- Various formatting and indentation cleanup across all edited files

### Fixed
- Form control invite animation now stops on focus to prevent distraction

## [1.0.17] - 2026-04-18

### Fixed
- `audio-player.js`: mobile playback state now restores correctly after page navigation
  - `saveState()` accepts an optional `currentTimeOverride` to preserve position when audio metadata hasn't loaded yet (avoids saving `0:00` when autoplay is blocked)
  - Card mode: play button only switches to pause icon after `play()` resolves successfully; `.catch()` now saves paused state with the original position
  - Ghost mode: `.catch()` passes the saved `currentTime` instead of `audio.currentTime` (which is `0` before metadata loads), preserving seek position on mobile

## [1.0.16] - 2026-04-17

### Added
- `audio-player.js`: persistent now-playing bar across page navigations via `localStorage`
  - Saves `{ trackIndex, currentTime, isPlaying }` on every page; restores bar automatically on load
  - "Ghost mode" plays audio without a visible card grid (for home, about pages)
  - Prev/Next skip buttons now work on all pages, not just the work/landing page
  - Double-init guard (`window._audioPlayerInitialized`) prevents duplicate initialization
- `about.html`: added `initAudioPlayer` call for local preview (was missing)

### Fixed
- `audio-player-tracks.js`: corrected missing `/` in artwork path for "Down With Me" track

## [1.0.15] - 2026-04-16

### Fixed
- `home-page.html`: changed form initialization from `DOMContentLoaded` to `window.onCDNReady` — `DOMContentLoaded` fires before CDN scripts load on Squarespace, leaving form `action` empty and causing 403 on submit

## [1.0.14] - 2026-04-16

### Fixed
- `shared-scripts.js`: disabled submit button and changed text to "Sending..." on form submit to prevent double-submission

## [1.0.13] - 2026-04-16

### Added
- `shared-scripts.js`: `hydrateCdnImages()` function — resolves `img[data-cdn]` attributes to full R2 CDN URLs on `DOMContentLoaded`, replacing scattered hardcoded CDN `src` values across all pages
- `shared-scripts.js`: `CDN_BASE` constant (`https://pub-869789a451fa44dbadf9e27cd445afa0.r2.dev/`) as single source of truth for R2 base URL

### Changed
- All pages: hardcoded R2 CDN `src` attributes on `<img>` tags replaced with `data-cdn` relative paths — hydrated at runtime by `hydrateCdnImages()`
  - Affected: `about.html`, `home-page.html`, `work.html`, `landing-page-national.html`
- `shared-styles.css`: moved page-specific styles into shared CSS — `.sync-success`, `.thank-you-header`, `.video-wrapper`, `#sync .logos img` poster overrides
- `about.html`, `work.html`, `thank-you-home.html`, `thank-you.html`: removed large inline CSS blocks now covered by `shared-styles.css`
- `about.html`: replaced inline global CSS block with conditional local-preview asset loader script
- `audio-player-tracks.js`: hardcoded full R2 URLs replaced with `CDN_BASE + "..."` references
- `home-page.html`, `work.html`, `landing-page-national.html`: minor copy edits (grammar, phrasing, removed unnecessary hyphens)

### Removed
- `pages-thank-you/thank-you-studio-denver.html`: deleted (page no longer in use)

## [1.0.12] - 2026-04-16

### Changed
- `audio-player.js` / `audio-player.css`: now-playing bar content wrapped in `.np-inner` div
  - Bar background/border still spans full viewport width
  - Inner content capped at `max-width: 1100px` and centered with `margin: 0 auto` — prevents stretching on wide screens
- `audio-player.css`: responsive breakpoint rules updated to target `.np-inner` instead of `.now-playing-bar` for padding/gap adjustments
- `audio-player.css`: `#player-root` player grid capped at `max-width: 800px` and centered

## [1.0.11] - 2026-04-16

### Added
- `home-page.html`: album art in social proof section now clickable to play corresponding track via `data-play-title` attributes
- `home-page.html`: hidden `#player-root` mount point so `initAudioPlayer` initialises fully and wires play triggers
- `home-page.html`: audio player (`initAudioPlayer`) now called on page load for local preview
- `landing-page-national.html`: `initAudioPlayer` call added for local preview (was silently skipped)

### Changed
- All pages: local preview asset loading replaced with a JS `if` block checking `location.hostname` / `location.protocol` — no more manual commenting before deployment
- `audio-player.js` / `audio-player.css`: volume control converted from an inline horizontal slider to a popup panel
  - Volume icon is now a toggle button; clicking opens a vertical slider above the now-playing bar
  - Dismisses on outside click; `aria-pressed` reflects open/closed state
- `audio-player.css`: now-playing bar is now fully responsive
  - `.np-track` changed from fixed `width: 180px` to `flex: 0 1 180px` (can shrink)
  - At ≤600px: reduced padding/gap, track area shrinks to 130px
  - At ≤420px: further reduced padding/gap, track area shrinks to 100px, artist name hidden
- All pages: all images (album art, profile photos, testimonial headshots) migrated from GitHub raw and Squarespace CDN to Cloudflare R2 (`pub-869789a451fa44dbadf9e27cd445afa0.r2.dev`)
  - Album art: `images/album-art/`
  - Profile photos: `images/profile-photos/`
  - Review headshots: `images/client-review-profile-photos/`
- `landing-page-national.html`: album art R2 paths updated to `images/album-art/` subfolder (previously bare `images/`)

## [1.0.10] - 2026-04-15

### Added
- Prev/next skip buttons to now-playing bar (wraps around; navigates visible tracks only)

### Changed
- `work.html`: replaced Disco embed iframes with custom audio player (`<div id="player-root">`)
  - Removed inline `.audio-grid` / `.disco-embed` CSS (now owned by `audio-player.css`)
  - Added local preview asset block and `onCDNReady`-compatible init
- `landing-page-national.html`: Squarespace Code Injection footer loader now handles `initAudioPlayer` call; removed inline init script from page
- `landing-page-national.html`: page init uses `window.onCDNReady` instead of `DOMContentLoaded` to ensure `page-configs.js` is loaded before use

## [1.0.9] - 2026-04-15

### Added
- Custom modular audio player replacing Disco playlist embeds on `landing-page-national.html`
  - `assets/audio-player.css` — all player component styles (cards, now-playing bar, play triggers)
  - `assets/audio-player.js` — `initAudioPlayer(config)` function; renders cards, now-playing bar, wires album art triggers
  - `assets/audio-player-tracks.js` — single source of truth for all tracks (edit once, updates all pages)
- Spotify-style now-playing bar: fixed bottom bar that slides up on first play with track info, progress/seek, play/pause, and volume control (hidden on touch devices)
- Social proof click-to-play: clicking any album art image in the social proof section plays the corresponding track and opens the now-playing bar
- Audio files and artwork served from Cloudflare R2 bucket (`pub-869789a451fa44dbadf9e27cd445afa0.r2.dev`)
- Hidden group pattern for tracks: tracks with `group: "hidden"` render into an invisible DOM container (available for album art click-to-play without appearing in the player grid)
- Track list: 4 major label engineering tracks (Counting Stars, I Know Places, Why Try, Remedy), 2 hidden tracks (Maps, Burn), 2 independent artist tracks (Down With Me, Fearless)

### Changed
- Landing page audio section: replaced Disco embed iframes with `<div id="player-root"></div>` + player scripts
- Audio player accent color set to `#6196f8` (blue) throughout player UI
- Player cards redesigned as compact single-row layout (artwork + title/artist + play button)
  - Tightened card padding, artwork size, and gaps to reduce dead space
  - 2-column grid now holds down to 360px (collapses to 1-column only below that)
- All audio player assets (`audio-player.css`, `audio-player.js`, `audio-player-tracks.js`) served via jsDelivr CDN alongside all other site assets — no Squarespace file uploads needed
- Landing page `<head>` contains only local preview paths (commented out); all CDN URLs managed exclusively in Squarespace Code Injection

## [1.0.8] - 2026-04-02

### Fixed
- Re-tagged assets to fix broken CSS (force jsDelivr CDN cache refresh)

## [1.0.7] - 2026-04-02

### Changed
- Added `?source=home-page` query param to home page redirect URL in `page-configs.js`

## [1.0.6] - 2026-04-02

### Changed
- Disabled reCAPTCHA on home page
  - Commented out reCAPTCHA script, widget div, and JS initializer in `home-page.html`
- Added `home` page config to `page-configs.js`
  - New redirect URL: `https://www.matthewtryba.com/thank-you-home-98jkxco9012`
- Wired `home-page.html` to use `getPageConfig('home')`

## [1.0.5] - 2026-02-27

### Changed
- Copy edits across landing page and main pages
  - Updated hero subheadline, bullet points, and CTA button text in `landing-page-national.html`
  - Revised dream outcome and about section body copy in `landing-page-national.html`
  - Updated CTA section headline and copy in `landing-page-national.html` and `about.html`
  - Updated page heading and body copy in `about.html`
  - Simplified contact form subtitle in `landing-page-national.html`
- Disabled reCAPTCHA on national landing page
  - Commented out reCAPTCHA script, widget div, and JS initializer in `landing-page-national.html`
- Added `.social-proof p` note styling in `shared-styles.css`
  - Smaller font size (0.75rem), italic, muted opacity — styled as a contextual note below the section heading

## [1.0.4] - 2026-02-13

### Changed
- Removed budget dropdown from contact forms
  - Commented out budget field in `home-page.html` and `landing-page-national.html`
  - Reduces friction for potential leads
- Updated service cards grid layout in `home-page.html`
  - Changed from 4-column to 3-column layout after removing sync licensing service
- Improved testimonial quotation mark styling in `shared-styles.css`
  - Reduced quotation mark size from 3rem to 1.9rem for better proportions
  - Added closing quotation marks after quote-body text
  - Ensured consistent styling between opening and closing quotes
  - Refactored CSS to eliminate duplication

## [1.0.3] - 2026-01-02

### Added
- Light/dark mode toggle in `shared-styles.css`
  - Light mode active by default
  - Dark mode available via commenting/uncommenting `:root` color variables
  - Supports quick theme switching for testing and deployment

### Changed
- Updated documentation suite:
  - Created `docs/README.md` as navigation hub
  - Created `docs/OVERVIEW.md` with system architecture
  - Created `docs/CREATING-PAGES.md` with step-by-step page creation guide
  - Created `docs/DEPLOYMENT.md` with Git workflow and Squarespace deployment
  - Removed outdated documentation files (CSS-ORGANIZATION.md, SQUARESPACE-DEPLOYMENT.md, LOCAL-PREVIEW.md)

## [1.0.2] - 2026-01-02

### Changed
- Converted `home-page.html` to use centralized asset system
  - Reduced inline CSS from ~200 lines to ~75 lines
  - Now uses `shared-styles.css` with page-specific overrides
  - Improved maintainability and consistency across site

## [1.0.1] - 2026-01-02

### Changed
- Reorganized asset loading in HTML pages
  - Moved `<link>` and `<script>` tags from bottom of `<body>` to `<head>` section
  - Improved deployment management with centralized asset references
  - Added clear comment instructions for local vs production paths

### Fixed
- Hero image loading issue on landing pages
  - Added local script paths (`../assets/`) alongside Squarespace paths
  - Properly loads `page-configs.js` and `shared-scripts.js` for both local preview and production

## [1.0.0] - 2026-01-01

### Added
- Initial versioned release
- Centralized asset system with jsDelivr CDN
- `shared-styles.css` for consistent styling across all pages
- `shared-scripts.js` for form validation and spam detection
- `page-configs.js` for page-specific configuration management
- Google reCAPTCHA integration (site key: 6LehErsrAAAAANJRw4ksp2u26JgHkqQZ6yCoW24a)
- Google Analytics/Ads tracking (AW-17389653886)
- Formbold form submission integration

### Technical
- Squarespace deployment via Code Injection with jsDelivr CDN
- Git version tags for controlled deployments and cache management
- DOMContentLoaded event pattern for reliable JavaScript initialization

---

## Version Tag Format

This project uses [Semantic Versioning](https://semver.org/):
- **MAJOR.MINOR.PATCH** (e.g., v1.0.3)
- **MAJOR**: Breaking changes or major redesigns
- **MINOR**: New features, non-breaking changes
- **PATCH**: Bug fixes, documentation updates, minor tweaks

## Deployment Reference

Each version tag corresponds to a specific jsDelivr CDN URL:
```
https://cdn.jsdelivr.net/gh/awkwardarm/website-matthewtryba@v1.0.3/assets/
```

Update the version in Squarespace Code Injection to deploy changes.
