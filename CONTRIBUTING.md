# Contributing to @particle-academy/fancy-compliance-ui

Notes for anyone, human or agent, working ON this package's code. How to USE the
package is in [AGENTS.md](./AGENTS.md); what it is, is in [README.md](./README.md).
`CLAUDE.md` is a symlink to this file, so Claude Code reads these notes when it
works in this repo.

## Code map

React 19 consent UI built only from `@particle-academy/react-fancy` (peer, `>=6.9.0 <7.0.0`).
The data contract is `ConsentSnapshot` in `src/types.ts`, which mirrors
`particle-academy/fancy-compliance`'s `ConsentManager::props()`.

## Where things are

- `src/context.tsx`: `ConsentProvider` (controlled) and `useConsent`. `allows()` is the one
  rule: required is always true, unknown is false, otherwise a CURRENT decision granting it.
- `src/ConsentBanner.tsx`: non-modal region. The three actions share `ACTION_CLASS` and
  `ACTION_SIZE` from `src/styles.ts`.
- `src/bannerSpace.ts`: `useConsentBannerSpace`, which the banner calls with its element.
  Sets `--fancy-consent-banner-h` (bottom) / `--fancy-consent-banner-top-h` (top) on `<html>`
  from a `ResizeObserver`, and pads `<body>` when `reserveSpace`. Effects only, never at
  render (SSR); removes the variable and restores the body on hide and unmount.
- `src/ConsentPreferences.tsx`: `Modal` plus its own focus management (react-fancy 6.9.0's
  `Modal` runs `useFocusTrap` before `useAnimation` mounts the panel, so a Modal that starts
  closed never moves, traps or restores focus). Saving only removals sends a withdrawal.
- `src/ConsentGate.tsx`, `src/script.tsx` (`useConsentScript`), `src/ConsentReloadNotice.tsx`.
- `src/client.ts`: fetch client for the Laravel routes, `useConsentController`, `readConsentProps`.
  `useConsentController` fails soft on a missing `initial` (no banner, one dev warning).
- `src/messages.ts`: `DEFAULT_MESSAGES` and the lookup order.
- `src/ConsentHistory.tsx`: controlled, read-only list of `ConsentHistoryEntry` (mirrors
  fancy-compliance's `ConsentHistoryEntry::toArray()`). Needs no provider, never fetches.
  Deliberately OUTSIDE `AGENT_OFF_LIMITS`: agents may read history, and it records nothing.
  Default time format is `en` / `UTC` so SSR and hydration agree. `tests/history.test.tsx`.
- Data rights (CC-fancy-0038 phases 3 and 4). The contract is fancy-compliance's
  `docs/data-rights-protocol.md` (version 1); `src/types.ts` mirrors it (`DataExportView`,
  `DataExportList`, `DataErasureView`, ...).
  - `src/DataExportPanel.tsx`: controlled list of exports + one request button per format.
    `tests/data-export.test.tsx`.
  - `src/AccountDeletionPanel.tsx`: controlled erasure view, staged request (`pendingMode`),
    countdown from the `now` prop, retained-with-reason list after execution.
    `tests/account-deletion.test.tsx`.
  - `src/client.ts`: `createDataRightsClient` (shares `requestJson` with `createConsentClient`;
    `ConsentRequestError.detail` carries the rest of an error body). No download call.
  - `DATA_RIGHTS_OFF_LIMITS` in `src/agents.ts` (`data-agent-off-limits="legal"`).
  - `fill()` / `codeKey()` in `src/messages.ts`: `{name}` placeholders and code-to-key lookup.

## Invariants a change must keep

- **Accept, reject and customise are equally prominent**: same component, `size`, classes and
  container. `tests/banner.test.tsx` compares them.
- **No optional category is pre-ticked** before a decision.
- **`ConsentGate` never renders children before consent**, under a stale policy, or for an
  unknown category.
- **Script withdrawal is honest**: without a cleanup it reports `reload-required`, including for
  a script still loading. Never claim a removed tag stopped anything.
- **Agents read, never grant.** No export may record consent without the person acting, and any
  future bridge is read-only. Activity events say `actor: "human"`.
- **Every consent control's root spreads `AGENT_OFF_LIMITS`** (`src/agents.ts`,
  `data-agent-off-limits="consent"`): the banner in every variant, the preferences dialog, the
  trigger. agent-integrations' DOM navigation fences it; this package never imports that.
  A new consent control gets it too. `tests/agent-off-limits.test.tsx` checks that no control
  rendered by any component sits outside the fence.
- **Every visible string goes through `t()`** or the category text lookup. No literals in JSX.
- **One `action` class key, never a per-button key.** `classNames.action` reaches all three
  choices; `tests/styling.test.tsx` has a `@ts-expect-error` that fails `tsc` if an `accept` /
  `reject` key appears.
- **Colours are react-fancy theme tokens, written literally** in `src/styles.ts` (Tailwind finds
  classes by scanning `dist/`, so no runtime-built class names). Their fallbacks must equal
  `THEME_TOKENS`, and the defaults must stay AAA: `tests/styling.test.tsx` checks both.
- **App classes merge last** through `merge` (react-fancy's `cn`, tailwind-merge): ours first,
  then `className`, then `classNames.<part>`.
- `variant="bar"` with no new props keeps the 0.1.0 layout from `sm` up (0.3.0 changed the
  phone layout only) and the `<section>` root; `card` and
  `corner` are a react-fancy `Card`. Positions use logical `start-*` / `end-*`, never `left` /
  `right`.
- Targets `min-h-11`; `dir` on the banner and the dialog.
- **`skipLink` renders before the banner region, as a sibling, always** (also when the banner
  is hidden), and outside `AGENT_OFF_LIMITS`. It is a `ReactNode`, so the package never imports
  react-fancy's `SkipLink`. With no `skipLink` the output is the region alone, unchanged.
  `tests/skip-link.test.tsx` checks it is the first focusable element in every variant.
- **The banner body is two texts, picked by CSS** (`sm:hidden` / `hidden sm:inline`), never by
  JS width: `banner.body-short` below 640px, `banner.body` above it and always in the dialog
  (`preferences-summary`). The bar's actions go three across by a container query on
  `banner-layout` (`@min-[17rem]`). `tests/narrow.test.tsx` pins both (CC-fancy-0016).
- **Data-rights controls are fenced, data-rights status is not.** Every control that requests,
  confirms, cancels or downloads (export request buttons, the download link, erasure
  request / confirm / keep / cancel) sits inside `DATA_RIGHTS_OFF_LIMITS`; the export rows and
  the erasure status sit outside it. `tests/agent-off-limits.test.tsx` checks both.
- **A download link renders only for a `ready` export**, whatever `download` says. Downloads
  are links the signed-in person follows; the client never fetches an export.
- **The erasure request is a staged write by default**: under `pendingMode` only confirm
  calls `onRequest`.
- **Data-rights panels never read the clock**: the countdown and an export's expiry come from
  the `now` prop, so SSR and hydration agree.
- **Erasure texts say what was done, never "your account was deleted"**, except the one line
  `accountRegistrant` turns on when that registrant reports deleted rows.
- **Focus never falls to the page**: the confirm step takes it, Keep returns it, and a pressed
  button that disappears hands it to the panel's root. Nothing takes focus on first render. The
  erasure state sits in a `role="status"` element that is always rendered.
- **A followed download link is removed after the click, not during it** (a timeout), so the
  browser still follows it. Used links are remembered by URL, because a new token is a new URL.
- **The button that deletes uses `DANGER_ACTION_CLASS`**, AAA in both modes; react-fancy's own
  red is not. `tests/styling.test.tsx` computes it.
- **No default text promises compliance** with any law (`tests/data-export.test.tsx` scans the
  export and erasure messages).

## Tests

vitest + jsdom with `createRoot`/`act` (`tests/helpers.tsx`). `npm run lint` is `tsc` + the
rules-of-hooks ESLint.
