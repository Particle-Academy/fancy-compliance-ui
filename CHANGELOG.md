# Changelog

Notable changes to `@particle-academy/fancy-compliance-ui`.

**Pre-1.0: breaking changes land in MINOR releases.** Read those entries before upgrading.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

---

## [Unreleased]

## [0.5.0] - 2026-12-25

Council change **CC-fancy-0038**, phases 1, 3 and 4 (consent history, data export, account
deletion), approved by the owner. A
history shows what was recorded; it promises no compliance with any law. Have it reviewed by
a lawyer before relying on it.

### Added

- **`ConsentHistory`**: a person's consent ledger rows, newest first, as
  `particle-academy/fancy-compliance` 0.2's `GET /fancy-compliance/history` serves them.
  Controlled and read-only: it renders `entries`, calls `onLoadMore` when `hasMore`, and
  never fetches. `loading` disables load-more and sets `aria-busy`; `error` shows an alert.
  Labels come from `categories`, then the English defaults, then the key. Times default to
  `en` / `UTC` so server and client render the same text; `locale`, `timeZone` and
  `formatDate` change that. Built from react-fancy `Heading`, `Text` and `Button`, with the
  AAA text classes, `dir`, and `className` / `classNames` merged last.
  Handles: `data-fancy-compliance="history"`, `data-consent-history-entry="<id>"` with
  `-action`, `-policy` and `-linked`, `data-consent-category`, and
  `data-fancy-compliance-action="history-load-more"`.
  **Not inside the consent fence on purpose:** agents may read history; it records nothing.
- Types `ConsentHistoryEntry`, `ConsentHistoryPage`, `ConsentHistoryAction`.
- Message keys `fancy-compliance.history.*`, with English defaults.
- **`DataExportPanel`** (phase 3): a person's data exports as fancy-compliance's
  `GET /fancy-compliance/exports` serves them (`docs/data-rights-protocol.md`, version 1).
  Controlled: one request button per allowed `format` calling `onRequest(format)`, disabled
  while `requesting`, while an export is `pending` and when `limits.remainingToday` is 0; each
  export's status, request time, failure reason, and for a `ready` export only, its size,
  expiry and a download link (react-fancy `Button` with `href` + `download`). A followed link
  works once, so the panel takes it away and calls `onDownload(id)`; the next read of the list
  brings a link back, the same one when the server had refused the download (`revision` marks a
  read, for a cache that returns the same objects and for a list built again in every render). With `now`, a copy past its expiry is not
  offered. `error` takes the server's code (`reauth_required`,
  `rate_limited`, `export_in_progress`, `erasure_in_progress`, ...). Handles:
  `data-fancy-compliance="data-export"`, rows `data-data-export="<id>"` with `-status` and
  `-format`, actions `export-request-<format>` and `export-download`.
- **`AccountDeletionPanel`** (phase 4): a person's erasure request. A staged write by default
  (`pendingMode`): the first click shows a confirm step, only confirm calls `onRequest`;
  `confirming` / `onConfirmingChange` control the step. Focus moves to the step and back, state
  changes are announced, and the button that deletes is red. Pending shows the due date, the days
  left from the `now` prop, and cancel (`onCancel(id)`); a grace period of 0 says deletion is
  immediate; after execution what each part deleted, made anonymous and kept, and every table
  kept with its rows and reason (`rekeyed` or unchanged). The completion date
  shows only for `executed`. After `executed`, or `closed` (the site ended a request that could
  not finish; the parts that were not removed are named), a new request is offered. **The texts speak of data, not of the account**; pass `accountRegistrant` (the key of
  your own registrant that deletes it) to add "Your account was deleted." when it did.
  `blockedReason` shows the host's text for `erasure_blocked`.
  Handles: `data-fancy-compliance="account-deletion"` with `data-erasure-status` (`none`
  without a request) and `data-erasure-id`, actions `erasure-request|confirm|keep|cancel`,
  `data-erasure-registrant` (+ `-status`), `data-erasure-retained="<table>"`.
- **`createDataRightsClient({ routes?, fetch? })`**: `listExports`, `requestExport(format)`,
  `getExport(id)`, `getErasure()`, `requestErasure()`, `getErasureRequest(id)`,
  `cancelErasure(id)`, each with an optional target for a staff path the host authorises.
  Same CSRF headers as `createConsentClient`. There is no download call on purpose: a
  download is a link the signed-in person follows.
- **`DATA_RIGHTS_OFF_LIMITS`** (`data-agent-off-limits="legal"`). Every data-rights control
  (export request, download, erasure request, confirm, keep, cancel) sits inside it; export
  rows and erasure status stay outside, so agents may read status and never act on a
  person's data rights.
- `ConsentRequestError.detail`: the rest of an error body (`reason`, `retryAfter`, the
  `export` or `erasure` of a 409). An optional third constructor argument.
- Types `DataExportView`, `DataExportStatus`, `DataExportFormat`, `DataExportLimits`,
  `DataExportList`, `DataErasureView`, `DataErasureStatus`, `DataErasureRegistrantView`,
  `DataErasureRetained`, `DataErasureState`, `DataSubjectRef`; message keys
  `fancy-compliance.export.*` and `fancy-compliance.erasure.*`.

These panels promise no compliance with any law either. Have it reviewed by a lawyer before
relying on it.

**Consumer action:** none to upgrade. Nothing existing changed; the peer range is unchanged. To
use the two data-rights panels you need `particle-academy/fancy-compliance` 0.2 on the server,
with `fancy-compliance:erasure-due --retry` scheduled; pass `now`, `onDownload` and, if your site
deletes accounts, `accountRegistrant`. With TanStack Query, also pass `revision={dataUpdatedAt}`.

### Changed

- **Palette colour classes read `--fancy-*` tokens.** Each class became the react-fancy semantic role whose default it already was (`--fancy-text-muted`, `--fancy-surface-dark`, ...) or the tier-1 primitive for its step (`--fancy-p-neutral-200`, added in react-fancy). The fallback is the exact colour the class painted. **Nothing to do:** with no token set, nothing changes. Set the tokens to retheme this package along with the rest of the kit.
- **CI: the lab-certificate gate verifies against the lab's rotated key list.**
  The lab's first signing key is retired: certificates it already issued still
  verify, and nothing new it signs ever can. Consumers do nothing.

- **Docs:** `AGENTS.md` is now the guide to using this package (install, its entries on the Fancy MCP catalog server, API essentials, traps), and it ships in the package. The contributor notes it held moved to `CONTRIBUTING.md`, and `CLAUDE.md` is now a symlink to it. The README points to the MCP server and to `AGENTS.md`. No code changed; nothing to do.
- CI: re-pin org third-party allowlist to 2614224

### Security

- Patch the cross-spawn development dependency tree for GHSA-ghv9-86vm-4v8m on Windows; the published package is unchanged.
- Patch the Vite development dependency tree for GHSA-p4f5-76q4-ffq7; dev-server only; the published package is unchanged.

## [0.4.0] - 2026-11-12

### Added

- **`ConsentBanner skipLink`**: a `ReactNode` slot rendered before the banner in document
  order, so a page's "Skip to content" link stays the first tab stop instead of Accept all
  (WCAG 2.4.1). It renders whether or not the banner shows, so it can be the page's one skip
  link, and it sits outside the banner's agent fence. Any link works; react-fancy's
  `SkipLink` (6.22.0 and later) is made for it, and this package's react-fancy range is
  unchanged because the slot does not import it. Without the prop the banner renders exactly
  as before.

### Changed

- **Releases need a lab-run certificate.** `publish.yml` gains a read-only
  `lab-certificate` job that every publishing job needs: a tag is published only
  when the fancy-labs lab has certified that exact version and commit. Consumers
  do nothing; this changes how releases are cut, not what the package does.

## [0.3.0] - 2026-11-08

Council change **CC-fancy-0016**, approved by the owner.

### Fixed

- **The bar banner covered most of a small phone.** A consumer measured it at 53% of a
  375x667 screen and 67% of a 320x568 one: the body wrapped to 6 or 7 lines and the three
  actions stacked full width. Measured again in headless Chromium 151 with the default bar:
  **375x667: 355px (53%) to 199px (30%); 320x568: 379px (67%) to 197px (35%).** From 640px
  up nothing changed (215px at 640, 153px at 1280, both before and after).

### Changed

- **Below `sm` (640px) every variant shows a short body**, the new message key
  `fancy-compliance.banner.body-short` (English default: "We use necessary cookies, and
  others only if you allow them. You can change your mind at any time."). Both texts are
  rendered, on the server too, and a media query shows one: no width sniffing, so SSR and
  hydration are unchanged. The banner's `aria-describedby` still points at
  `banner-body`, and the hidden text is `display: none`, so it is not read out.
  New handles: `banner-body-short` and `banner-body-full` inside `banner-body`.
  **Consumer action:** if you translate the banner, add `fancy-compliance.banner.body-short`
  to your `messages`; until you do, a phone shows the English short text.
- **The preferences dialog now shows the banner's full text** above its introduction
  (`data-fancy-compliance="preferences-summary"`, styled by the existing
  `classNames.body`), so nothing the short text leaves out is lost. **Consumer action:**
  none.
- **The bar's three actions sit in one row on a phone.** They go three across wherever
  their row is at least 17rem (272px) wide, a container query on `banner-layout`, so at a
  320px viewport each is about 91px wide and 44px tall; they stack only below that. On a
  phone all three take tighter side padding (`max-sm:px-2`), and where the row is under
  20rem the md button text size, so "Accept all" stays on one line. All three still share
  one set of classes. `card` and `corner` keep their action layouts. **Consumer action:**
  none, unless you styled `banner-actions` assuming a stacked phone layout.
- Every action carries `break-words`, so a long translated label wraps inside its button.

### Added

- README: pairing `scroll-padding-bottom: var(--fancy-consent-banner-h, 0px)` with the
  banner-height variable, so keyboard focus is not scrolled behind the banner, with what
  was measured: in Chromium 151, tabbing 24 links on a long page left 11 (375x667) and 16
  (320x568) of them behind the banner without it, and 0 with it. Firefox and WebKit were
  not measured: the installed Playwright browser builds did not match the available
  Playwright, and both failed at page creation.

Unchanged: the `data-agent-off-limits="consent"` markers, `reserveSpace`,
`--fancy-consent-banner-h` / `--fancy-consent-banner-top-h`, the theme tokens and RTL.

## [0.2.1] - 2026-11-07

### Fixed

- **An agent could use the consent controls.** The README promised that an agent may read
  consent and never grant, record or withdraw it, but nothing in the markup said so, and
  agent-integrations' DOM navigation let an agent click "Accept all", flip a category switch
  or save the dialog. A `pendingMode` confirm did not fix it: a person approving an agent's
  click is still the agent's act. The banner (every variant), the preferences dialog and the
  preferences trigger now carry `data-agent-off-limits="consent"`, which
  `@particle-academy/agent-integrations` 0.58.0 refuses on every action path, before
  staging, and describes only as "consent region" / "consent dialog". This package still
  imports nothing from agent-integrations; the attribute is the contract. Found by PS Mapper.
  The `data-fancy-compliance*` handles are unchanged. **Consumer action:** update both
  packages. Hosts that wrote their own guard for these controls can drop it.
- **The fixed banner covered the page's last content.** On a short page the banner sat over
  the footer, where this README said to put `ConsentPreferencesTrigger`: a pointer could not
  reach it, and with keyboard focus it was hidden behind the banner (WCAG 2.4.11, Focus Not
  Obscured). In a full-height app shell it covered the bottom of the shell. While it shows,
  the banner now publishes the space it covers (see **Added**), and the README's placement
  advice says to reserve it. **Consumer action:** add `reserveSpace`, or use the variable in
  your layout. Without either, nothing moves.
- **`useConsentController` threw when its props were missing.** Given `undefined` or `null`
  (the `fancyCompliance` Inertia prop absent, as under Octane or Pest's in-process browser
  server with fancy-compliance before 0.1.2),
  it threw "Cannot read properties of undefined (reading 'routes')" and took the page down.
  It now holds a snapshot with no categories and `needsConsent: false`, so no banner shows
  and nothing optional is allowed, and logs one development-mode `console.warn` naming the
  missing prop and pointing to the README. Its parameter type is now
  `ConsentSnapshot | null | undefined`. **Consumer action:** none; fix the missing prop if
  you see the warning (fancy-compliance 0.1.2 fixes the Octane and browser-test cases).

### Added

- `AGENT_OFF_LIMITS` (`{ "data-agent-off-limits": "consent" }`), to spread onto a consent
  control you build yourself from `useConsent()` or put in a `ConsentGate` `fallback`.
- **The banner publishes the space it covers** as CSS custom properties on `<html>`:
  `--fancy-consent-banner-h` for a banner anchored to the bottom, and
  `--fancy-consent-banner-top-h` for one anchored to the top, in whole pixels, measured
  with a `ResizeObserver` (a card's inset included). Removed when the banner hides or
  unmounts; read them with a fallback, `var(--fancy-consent-banner-h, 0px)`. Set in effects
  only, so server rendering is unchanged. The names are exported as
  `CONSENT_BANNER_SPACE_VARS`.
- **`ConsentBanner` `reserveSpace`** (default `false`): pads `<body>` by that height while
  the banner shows, on top of the body's own padding, and restores it afterwards.

## [0.2.0] - 2026-11-06

A styling pass. **With no new props, the banner and dialog look the same as 0.1.0 in light
mode and keep their layout in both modes.** The markup is not byte-identical: see
**Changed** for exactly what differs. Nothing was renamed or removed.

### Added

- **`ConsentBanner` `variant`**: `"bar"` (the default, the 0.1.0 full-width bar), `"card"`
  (a floating react-fancy `Card`, up to 28rem wide, inset from the edges) and `"corner"` (a
  compact `Card`, up to 20rem, with the three actions always stacked). On a phone both
  floating variants span the width less a 1rem margin, with the actions stacked.
  **Consumer action:** none. Pass `variant="card"` or `variant="corner"` to opt in.
- **`ConsentBanner` `position`**: `"top"` / `"bottom"` for a bar (default `"bottom"`);
  `"bottom-start"` / `"bottom-end"` / `"top-start"` / `"top-end"` for a card or corner
  (default `"bottom-start"`, clear of react-fancy's toast stack at `bottom-end`). `start` and
  `end` are logical, so they mirror under `dir="rtl"`. The props type is a union, so a bar
  position on a card is a type error. **Consumer action:** none.
- **`classNames` on every styled component**, one key per part, merged after the package's
  own classes with react-fancy's `cn` (tailwind-merge), so a conflicting app class replaces
  the default instead of fighting it in the cascade:
  - `ConsentBanner`: `surface`, `layout`, `content`, `title`, `body`, `actions`, `action`, `error`.
  - `ConsentPreferences`: `surface`, `header`, `title`, `content`, `body`, `categories`,
    `category`, `categoryLabel`, `categoryDescription`, `categoryPurposes`, `alwaysOn`,
    `switch`, `actions`, `action`, `error`.
  - `ConsentPreferencesTrigger`: `trigger`. `ConsentReloadNotice`: `surface`, `body`, `action`.

  There is **one `action` key** for accept, reject and customise (and reject, accept and save
  in the dialog), and no per-button key: a per-button class would let a page make accepting
  easier than refusing. A type test fails if one is added. **Consumer action:** none.
- **Handles for the new parts**: `data-fancy-compliance-variant` and
  `data-fancy-compliance-position` on the banner; `banner-layout`, `banner-content`,
  `banner-title`, `banner-body`, `preferences-header`, `preferences-title`,
  `preferences-content`, `preferences-body`, `preferences-categories`, `category-label`,
  `category-description`, `category-purposes`, `always-on` and `reload-body` as values of
  `data-fancy-compliance`. **Consumer action:** none.
- Exported types: `ConsentBannerVariant`, `ConsentBannerPosition`, `ConsentBannerBarPosition`,
  `ConsentBannerFloatingPosition`, `ConsentBannerClassNames`, `ConsentPreferencesClassNames`,
  `ConsentPreferencesTriggerClassNames`, `ConsentReloadNoticeClassNames`,
  `ConsentReloadNoticeProps`. **Consumer action:** none.

### Changed

- **Colours come from react-fancy's theme tokens** (`--fancy-surface`, `--fancy-border-strong`,
  `--fancy-border`, `--fancy-text`, `--fancy-text-soft` and their `-dark` twins), written the
  way react-fancy's own `Card` and `Modal` write them, instead of fixed zinc classes. Set
  those variables and the banner and dialog follow the rest of your react-fancy UI.
  With none set, the fallbacks are react-fancy's defaults, and the rendered colours are:
  - **Light mode: identical** (white surface, zinc-300 border, zinc-900 title, zinc-700 body).
  - **Dark mode: two text colours move one step**, to react-fancy's dark defaults: titles
    zinc-50 to zinc-100, body text zinc-200 to zinc-300. Surface (zinc-900), border
    (zinc-700) and dividers are unchanged. Measured in Chromium: lowest text contrast 10.08:1
    in dark mode, 10.43:1 in light, both above AAA's 7:1.

  **Consumer action:** none. If you want 0.1.0's brighter dark text, set
  `--fancy-text-dark: var(--color-zinc-50)` and `--fancy-text-soft-dark: var(--color-zinc-200)`.
- **The markup differs from 0.1.0 in these ways, and only these**: the colour classes above;
  the new `data-fancy-compliance*` attributes listed under Added; class strings are now
  produced by `cn`, so the trailing space 0.1.0 left on the banner and trigger when no
  `className` was passed is gone. **Consumer action:** only if a snapshot test of yours
  stores this markup: update the snapshot.
- **`className` now merges instead of appending**, on every component. A `className` that
  conflicts with a default (say `z-50` on the banner, or `no-underline` on the trigger) now
  replaces it; in 0.1.0 both classes were present and whichever Tailwind emitted later won.
  **Consumer action:** none, unless you relied on a conflicting class losing.
- `tsc` now typechecks `tests/` too (except `packaging.test.ts`, which needs Node types this
  repo does not carry), so type-level guards in tests are enforced. **Consumer action:** none.

## [0.1.0] - 2026-11-05

### Added

- **`ConsentProvider`**: controlled consent state (`value`, `onDecide`, `onWithdraw`),
  translations by key with English defaults, `dir`, observable `onActivity` events
  (always `actor: "human"`), and an optionally controlled preferences dialog.
- **`ConsentBanner`**: a labelled, non-modal region for the first visit and after a policy
  change. Accept all, Reject all and Customise are the same component, size and classes.
- **`ConsentPreferences`**: a modal dialog with a switch per category, its description and
  purposes. Nothing optional is pre-ticked; necessary is always on. Switching categories off
  after consenting is sent as a withdrawal. It manages its own focus (in, trapped, restored),
  because react-fancy 6.9.0's `Modal` does not when opened after mount.
- **`ConsentPreferencesTrigger`**: opens the dialog at any time, for withdrawal.
- **`ConsentGate`**: renders children only while a category is allowed.
- **`useConsentScript` / `ConsentScript`**: loads a script once allowed; on withdrawal
  removes it and runs your cleanup, or reports that a reload is needed.
  **`ConsentReloadNotice`** offers that reload.
- **`useConsentController`**, **`createConsentClient`** and **`readConsentProps`** for
  `particle-academy/fancy-compliance`'s routes, Inertia prop and Blade directive.
- Stable `data-fancy-compliance-*` handles throughout.

**Consumer action:** new package. Add both `@source` lines for Tailwind, and render
`ConsentReloadNotice` somewhere on the page if you use `useConsentScript` without cleanups.
