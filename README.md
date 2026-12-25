# @particle-academy/fancy-compliance-ui

A consent banner, a preferences dialog and script gating for React, built from
[react-fancy](https://github.com/Particle-Academy/react-fancy). It pairs with the
Laravel package [`particle-academy/fancy-compliance`](https://github.com/Particle-Academy/fancy-compliance),
and works with any backend that serves the same JSON.

- **Reject is as easy as accept.** Accept all, Reject all and Customise are the same
  component, size and classes, side by side. A test fails if one becomes more prominent.
- **Nothing is pre-ticked.** Before a decision every optional category is off.
- **Withdrawal at any time** from an exported trigger, recorded as a withdrawal.
- **Script blocking that tells the truth** about what it can and cannot stop.
- **AAA:** a non-modal banner that never traps or takes focus, a modal dialog that does,
  keyboard throughout, 44px targets, text contrast above 7:1, and RTL.
- **Every string is a translation key** with English defaults; you supply the rest.

Peers: `@particle-academy/react-fancy >=6.9.0 <7.0.0`, React 19. No runtime
dependencies. Inertia is not required.

<!-- fancy-agents-note:start -->
> **For agents.** This package is listed on the Fancy MCP catalog server at
> `https://ui.particle.academy/mcp` (streamable HTTP, no API key; MCP id `fancy-ui`),
> with install commands and docs, alongside the rest of the kit. How an agent
> installs and uses this package is in [AGENTS.md](https://github.com/Particle-Academy/fancy-compliance-ui/blob/main/AGENTS.md).
<!-- fancy-agents-note:end -->

## Install

```bash
npm install @particle-academy/fancy-compliance-ui
```

Tailwind v4 must scan both packages:

```css
@import "tailwindcss";
@import "@particle-academy/react-fancy/styles.css";
@source "../node_modules/@particle-academy/react-fancy/dist/**/*.js";
@source "../node_modules/@particle-academy/fancy-compliance-ui/dist/**/*.js";
```

## Use

With Inertia and the Laravel package, the props are already on every page:

```tsx
import { usePage } from "@inertiajs/react";
import {
  ConsentProvider, ConsentBanner, ConsentPreferences, ConsentPreferencesTrigger,
  ConsentReloadNotice, ConsentGate, ConsentScript, useConsentController,
} from "@particle-academy/fancy-compliance-ui";

export function Layout({ children }) {
  const consent = useConsentController(usePage().props.fancyCompliance);

  return (
    <ConsentProvider {...consent} messages={myMessages} dir={isRtl ? "rtl" : "ltr"}>
      {/* reserveSpace pads the page so the bar never covers the footer below */}
      <ConsentBanner reserveSpace />
      {children}
      <ConsentScript category="analytics" src="https://analytics.example/script.js" />
      <footer>
        <ConsentReloadNotice />
        <ConsentPreferencesTrigger />
      </footer>
      <ConsentPreferences />
    </ConsentProvider>
  );
}
```

On a Blade page, print the props with `@fancyComplianceProps` and read them with
`readConsentProps()`.

`useConsentController` posts to the package's routes with Laravel's `X-XSRF-TOKEN`
(or the `csrf-token` meta tag) and replaces the state with the server's answer. To
own the state yourself, pass `value`, `onDecide` and `onWithdraw` to `ConsentProvider`
directly: it is fully controlled and never invents state.

#### The props never arrive

If `usePage().props.fancyCompliance` is `undefined` (or `null`), `useConsentController`
does not throw: it holds a snapshot with no categories and `needsConsent: false`, so no
banner shows and nothing optional is allowed, and it logs one `console.warn` in development.
The usual cause is the server share not running on that request. With
`particle-academy/fancy-compliance` older than 0.1.2 under Octane, or an in-process browser
test server, the prop went missing after the first request: upgrade it. On 0.1.2 and later,
check the page's route is in the `web` group, or add
`FancyCompliance\Http\ShareInertiaProps` to its group.

### Components

| Export | What it does | Handle |
|---|---|---|
| `ConsentProvider` | Controlled state: `value`, `onDecide`, `onWithdraw`, `messages`, `dir`, `onActivity`, `preferencesOpen` / `onPreferencesOpenChange`, `onReload` | |
| `ConsentBanner` | Shows while `value.needsConsent` (first visit, or a new policy version) | `data-fancy-compliance="banner"` |
| `ConsentPreferences` | The dialog: a switch per category with its description and purposes | `data-fancy-compliance="preferences"`, rows `data-fancy-compliance-category="<key>"` |
| `ConsentPreferencesTrigger` | Opens the dialog at any time. The footer is the usual place; reserve the banner's space so it is never covered (see [Keeping the page clear of the banner](#keeping-the-page-clear-of-the-banner)) | `data-fancy-compliance="trigger"` |
| `ConsentGate` | Renders children only while the category is allowed; optional `fallback` | `data-fancy-compliance-gate="<key>"` + `data-fancy-compliance-state` |
| `ConsentScript` / `useConsentScript` | Loads a script once allowed | `script[data-fancy-compliance-script="<key>"]` |
| `ConsentReloadNotice` | Offers a reload when a withdrawn script could not be stopped | `data-fancy-compliance="reload-notice"` |
| `ConsentHistory` | A person's past decisions, read-only and controlled (see [Consent history](#consent-history)) | `data-fancy-compliance="history"`, rows `data-consent-history-entry="<id>"` |
| `DataExportPanel` | Request a copy of one's data, follow it, download it (see [Data export](#data-export)) | `data-fancy-compliance="data-export"`, rows `data-data-export="<id>"` |
| `AccountDeletionPanel` | Request, cancel and follow an account deletion (see [Account deletion](#account-deletion)) | `data-fancy-compliance="account-deletion"` + `data-erasure-status` |
| `useConsent` | `allows(key)`, `needsConsent`, `openPreferences()`, and more | |

Every action button carries `data-fancy-compliance-action` (`accept-all`, `reject-all`,
`customise`, `save`, `close`, `reload`).

### Banner variants

```tsx
<ConsentBanner />                                         // a full-width bar at the bottom
<ConsentBanner variant="bar" position="top" />            // a bar across the top
<ConsentBanner variant="card" />                          // a floating card, bottom-start
<ConsentBanner variant="card" position="bottom-end" />
<ConsentBanner variant="corner" position="top-end" />     // a compact card in a corner
```

| `variant` | Looks like | `position` (default first) |
|---|---|---|
| `bar` (default) | Full width, rule on the inner edge; actions in one row wherever the row is at least 17rem (272px) wide, so on a 320px phone too | `bottom`, `top` |
| `card` | A react-fancy `Card`, up to 28rem, 1.5rem from the edges; actions in a row from `sm` | `bottom-start`, `bottom-end`, `top-start`, `top-end` |
| `corner` | A compact `Card`, up to 20rem, 1rem from the edges; actions always stacked | the same four |

`start` and `end` are logical: `bottom-end` is the bottom right in a left-to-right page and
the bottom left under `dir="rtl"`. On a phone, `card` and `corner` span the width less a 1rem
margin, with the actions stacked. The banner's handle carries the layout in use:
`data-fancy-compliance-variant` and `data-fancy-compliance-position`.

**On a phone** (below Tailwind's `sm`, 640px) every variant shows a short body,
`fancy-compliance.banner.body-short`, instead of the full `fancy-compliance.banner.body`.
Both are rendered, on the server too, and a media query shows one, so there is no width
sniffing and no hydration mismatch; the hidden one is `display: none` and is not read out.
The full text is always in the preferences dialog, above its introduction. In the `bar`,
the three actions sit in one row at 320px (about 91px each, 44px tall), and stack only
where the row is under 17rem. Measured in headless Chromium, the default bar is 199px tall
at 375x667 (30% of the screen; 355px, 53%, before 0.3.0) and 197px at 320x568 (35%; was
379px, 67%).

### Keeping the page clear of the banner

Every variant is `position: fixed`, so on a short page it sits over the page's last
content: the footer, and the `ConsentPreferencesTrigger` in it. A pointer cannot reach a
covered trigger, and a keyboard user tabbing to it finds it focused behind the banner
(WCAG 2.4.11, Focus Not Obscured). So while it shows, the banner publishes the space it
covers on `<html>`, measured with a `ResizeObserver`:

| Variable | Set by |
|---|---|
| `--fancy-consent-banner-h` | a banner anchored to the bottom (`bar` at `bottom`, `card` / `corner` at `bottom-*`) |
| `--fancy-consent-banner-top-h` | a banner anchored to the top (`bar` at `top`, `card` / `corner` at `top-*`) |

The value is the distance the banner reaches in from that edge, in whole pixels (a card's
height plus its inset). It is **removed** when the banner hides or unmounts, so always read
it with a `0px` fallback. Nothing is set during render, so server rendering is unaffected.

The simple case: `<ConsentBanner reserveSpace />` pads `<body>` by it (bottom padding for a
bottom banner, top for a top one, added to the padding the body already has) and restores
the body when the banner goes. It is off by default, so an existing layout does not move.

If your layout does not scroll the body, use the variable yourself:

```css
/* a page whose own wrapper scrolls */
.page { padding-bottom: var(--fancy-consent-banner-h, 0px); }

/* a full-height app shell, so the banner does not cover a chat composer at the bottom */
.app-shell { height: calc(100dvh - var(--fancy-consent-banner-h, 0px)); }
```

With Tailwind: `pb-[var(--fancy-consent-banner-h,0px)]` or
`h-[calc(100dvh-var(--fancy-consent-banner-h,0px))]`.

#### Keyboard focus behind the banner: `scroll-padding`

Reserving space keeps the page's *end* clear, but a link in the middle of a long page can
still be scrolled into view right behind a bottom banner when someone tabs to it (WCAG
2.4.11). Pair the variable with `scroll-padding`, which tells the browser to keep that
strip clear when it scrolls something into view:

```css
html {
  scroll-padding-bottom: var(--fancy-consent-banner-h, 0px);
  scroll-padding-top: var(--fancy-consent-banner-top-h, 0px); /* for a top banner */
}
```

With Tailwind, on the root element: `scroll-pb-[var(--fancy-consent-banner-h,0px)]`.

What was measured (0.3.0, a page of 30 links 90px apart under the default bottom bar,
pressing Tab 24 times and checking whether the focused link ended up behind the banner):

| Browser | Without `scroll-padding` | With it |
|---|---|---|
| Chromium 151 (headless shell), 375x667 | 11 of 24 focused links behind the banner | 0 of 24 |
| Chromium 151 (headless shell), 320x568 | 16 of 24 | 0 of 24 |
| Firefox | not measured | not measured |
| WebKit / Safari | not measured | not measured |

Firefox and WebKit could not be driven on the machine this was measured on: the installed
Playwright browser builds did not match the Playwright version available, and both failed
at page creation. Test them on your own target browsers before relying on it there.

### Styling parts: `classNames`

Every styled component takes `className` (its root) and `classNames`, one key per part. Your
classes are merged after ours with react-fancy's `cn` (tailwind-merge), so a conflicting class
of yours replaces the default rather than competing with it: `classNames.action =
"justify-start"` removes our `justify-center`.

| Component | Keys |
|---|---|
| `ConsentBanner` | `surface`, `layout`, `content`, `title`, `body`, `actions`, `action`, `error` |
| `ConsentPreferences` | `surface`, `header`, `title`, `content`, `body`, `categories`, `category`, `categoryLabel`, `categoryDescription`, `categoryPurposes`, `alwaysOn`, `switch`, `actions`, `action`, `error` |
| `ConsentPreferencesTrigger` | `trigger` |
| `ConsentReloadNotice` | `surface`, `body`, `action` |

**There is one `action` key, and no key per button.** It applies to Accept all, Reject all
and Customise alike (Reject all, Accept all and Save in the dialog), so whatever you do to one
you do to all three. That is deliberate: refusing must stay exactly as easy as accepting. If
you need the buttons to differ, build your own banner (below) and take on that duty.

`classNames.surface` is merged after `className`. Dark-mode classes are their own utilities:
`title: "text-amber-950"` replaces our light-mode title colour and leaves the dark one, so
add `dark:text-amber-50` as well, or theme with the tokens instead.

### Theming

The banner and dialog use react-fancy's theme tokens, the same CSS variables its `Card`,
`Modal` and `Button` read, so set them once and every surface follows:

```css
:root {
  --fancy-surface: var(--color-stone-50);      --fancy-surface-dark: var(--color-stone-900);
  --fancy-border-strong: var(--color-stone-300); --fancy-border-strong-dark: var(--color-stone-700);
  --fancy-text: var(--color-stone-950);         --fancy-text-dark: var(--color-stone-50);
  --fancy-text-soft: var(--color-stone-700);    --fancy-text-soft-dark: var(--color-stone-300);
}
```

The `card` and `corner` variants ARE a react-fancy `Card` (`variant="outlined"`), and the
dialog is its `Modal`. Unset, every token falls back to react-fancy's default (the
`THEME_TOKENS` table it exports), and those defaults are AAA: body text is above 10:1 in both
light and dark mode. **If you set the tokens, the contrast is yours to check**: keep body
text at 7:1 or more against the surface. Dark mode follows your `dark:` variant; import
`@particle-academy/react-fancy/dark-variant.css` to drive it from a `.dark` class or
`[data-theme="dark"]`.

### Build your own banner on `useConsent()`

If no variant fits, render your own UI on the public hook. Keep `ConsentPreferences` and
`ConsentPreferencesTrigger` for the dialog and withdrawal:

```tsx
import { useConsent } from "@particle-academy/fancy-compliance-ui";
import { Button } from "@particle-academy/react-fancy";

function MyBanner() {
  const consent = useConsent();
  if (!consent.needsConsent) return null;
  const optional = consent.value.categories.filter((c) => !c.required).map((c) => c.key);
  const action = { type: "button", size: "lg", className: "min-h-11", disabled: consent.pending } as const;

  return (
    <section role="region" dir={consent.dir} aria-label={consent.t("fancy-compliance.banner.title")}>
      <p>{consent.t("fancy-compliance.banner.body")}</p>
      <Button {...action} onClick={() => consent.decide(optional, "banner")}>
        {consent.t("fancy-compliance.action.accept-all")}
      </Button>
      <Button {...action} onClick={() => consent.decide([], "banner")}>
        {consent.t("fancy-compliance.action.reject-all")}
      </Button>
      <Button {...action} onClick={consent.openPreferences}>
        {consent.t("fancy-compliance.action.customise")}
      </Button>
    </section>
  );
}
```

**Once you render the buttons, equal prominence is your duty, not this package's.** The
built-in banner guarantees, and tests, that accept, reject and customise are the same
component, size, classes and container. Your banner has no such test unless you write one.
Keep reject as visible and as easy to reach as accept: same style, same size, no extra click,
no colour that makes one the obvious choice. That is what regulators look for, and it is why
`classNames` has no per-button key. The same goes for the rest of what the built-in banner
does for you: a non-modal labelled region, 44px targets, AAA contrast, and `dir`.

### What is blocked, and what is not

- `ConsentGate` renders nothing of its children until consent, never under an outdated
  policy, and never for a category the server did not send. On withdrawal they unmount.
- `useConsentScript` inserts its `<script>` only once the category is allowed. On
  withdrawal it removes the tag, and then:
  - with an `onWithdraw` cleanup (the vendor's opt-out call, clearing its timers), it runs
    it and reports `stopped`;
  - without one, it reports `reload-required` and `ConsentReloadNotice` offers a reload.
    **Removing a script tag does not undo code that already ran**, and an async script
    still downloading runs when it arrives, so it does not pretend otherwise. Render
    `ConsentReloadNotice` somewhere on the page (the dialog closes on save).
- **Scripts you inject anywhere else are not blocked**: a tag in your HTML, a tag manager,
  a third party's loader. Load them through `useConsentScript`, or gate them on the server
  with `@consent` / `Consent::allows()`.

### Translations

Every string is looked up by key. Pass `messages`; anything missing falls back to the
English in `DEFAULT_MESSAGES`, never to the raw key. Category text resolves as: your
`messages[key]`, then the server's `labelText` / `descriptionText`, then the English
defaults for the stock categories, then the key.

The banner has two texts: `fancy-compliance.banner.body` (the full text, shown from `sm` up
and in the preferences dialog) and `fancy-compliance.banner.body-short` (shown on a phone).
Translate both. If you override only the full text, a phone still shows the English short
one.

### Accessibility

- The banner is a labelled `role="region"`, **non-modal**: it never traps or takes focus.
  Put it early in the document so keyboard and screen-reader users reach it first.
- **Keep your skip link first: `skipLink`.** Placed early, the banner's three buttons would
  become the page's first tab stops, ahead of a "Skip to content" link (WCAG 2.4.1). Pass the
  link to the banner and it renders BEFORE the banner in document order, whether or not the
  banner is showing, so it can be the page's one skip link. It is any `ReactNode`, so this
  package does not need a newer react-fancy for it; react-fancy's `SkipLink` (6.22.0 and
  later) is made for it. It sits outside the banner's agent fence: it is page navigation, not
  a consent control.

  ```tsx
  <ConsentBanner skipLink={<SkipLink />} />   {/* or <a href="#main">Skip to content</a> */}
  ```
- The dialog is modal: focus moves in, Tab and Shift+Tab stay inside, Escape closes, and
  focus returns to whatever opened it. After a decision from the banner, focus goes to the
  trigger. (The dialog manages focus itself: react-fancy 6.9.0's `Modal` does not when it
  is opened after mount.)
- Targets are at least 44px. A switch's track is 52x28; its 44px+ target is the label bound
  to it, which covers the whole category row.
- With react-fancy's default tokens, text is zinc-900 / zinc-700 on white, and zinc-100 /
  zinc-300 on zinc-900 in dark mode: above 10:1 either way, past AAA's 7:1.
- `dir` goes on the banner and the portalled dialog; react-fancy 6.9.0 mirrors the rest.

## Consent history

`ConsentHistory` lists every decision, withdrawal and sign-in link the server recorded,
newest first. It is **controlled**: it renders the `entries` you pass and calls
`onLoadMore` when the person asks for older ones. It never fetches. It does not need a
`ConsentProvider`.

The data comes from `particle-academy/fancy-compliance` 0.2 or later,
`GET /fancy-compliance/history`, which answers 404 until the host registers a subject
resolver. The response is a `ConsentHistoryPage`: `{ entries, nextBefore }`.

```tsx
import { ConsentHistory, type ConsentHistoryEntry } from "@particle-academy/fancy-compliance-ui";

const [entries, setEntries] = useState<ConsentHistoryEntry[]>(firstPage.entries);
const [before, setBefore] = useState(firstPage.nextBefore);
const [loading, setLoading] = useState(false);

<ConsentHistory
  entries={entries}
  categories={snapshot.categories}
  hasMore={before !== null}
  loading={loading}
  onLoadMore={async () => {
    setLoading(true);
    const page = await (await fetch(`/fancy-compliance/history?before=${before}`, { headers: { Accept: "application/json" } })).json();
    setEntries((e) => [...e, ...page.entries]);
    setBefore(page.nextBefore);
    setLoading(false);
  }}
/>
```

- Props: `entries`, `categories` (labels; unknown keys fall back to English, then the key),
  `messages`, `hasMore`, `loading` (disables load-more, sets `aria-busy`), `error` (an
  alert), `onLoadMore`, `locale` and `timeZone` for the default time format (`en` and `UTC`
  by default, so server and client render the same text), `formatDate`, `headingLevel`,
  `dir`, `className`, `classNames`.
- Handles: each row is `data-consent-history-entry="<id>"` with
  `data-consent-history-action`, `-policy` and `-linked`; each category is
  `data-consent-category="<key>"` inside `history-granted` / `history-refused`; the button is
  `data-fancy-compliance-action="history-load-more"`.
- New message keys: `fancy-compliance.history.*` (title, empty, actions, sources, granted,
  refused, none, policy, load-more, error).

A history shows what was recorded; it is not, by itself, evidence that any law is met. Have
it reviewed by a lawyer before relying on it.

## Data export

`DataExportPanel` lets a person ask for a copy of the data a site holds about them, follow
it, and download it. It is **controlled**: it renders the `exports` you pass and calls
`onRequest(format)`; it never fetches. The data comes from `particle-academy/fancy-compliance`
0.2 or later (`GET /fancy-compliance/exports`, specified in that package's
`docs/data-rights-protocol.md`), and `createDataRightsClient()` talks to it.

```tsx
import { ConsentRequestError, createDataRightsClient, DataExportPanel, type DataExportList } from "@particle-academy/fancy-compliance-ui";

const client = createDataRightsClient(); // or { routes: { exports, erasure } }
const [list, setList] = useState<DataExportList>(initialList);
const [error, setError] = useState<string | null>(null);

<DataExportPanel
  exports={list.exports}
  formats={list.formats}
  limits={list.limits}
  error={error}
  onRequest={async (format) => {
    try {
      await client.requestExport(format);
      setError(null);
    } catch (e) {
      setError(e instanceof ConsentRequestError ? e.code : "generic");
    }
    setList(await client.listExports());
  }}
  now={serverNow}
  onDownload={() => setTimeout(async () => setList(await client.listExports()), 2000)}
/>
```

- One request button per format in `formats` (JSON only by default). They are disabled
  while `requesting`, while an export is still `pending`, and when `limits.remainingToday`
  is 0.
- A **download is a plain link** to the export's `download.url`, shown only while the
  export is `ready`. The server honours it only for the signed-in person, and its token
  works once; reading the list after a download gives the next one. The panel takes a followed
  link away and calls `onDownload(id)`: read the list again a moment later, as above, or the
  person has to reload the page. When the server refused the download (a `503`, say), the link
  still works, and the panel offers it again after that read. **Keep the list objects stable between
  renders, or pass `revision`.** Without `revision`, a new `download` object is the sign of a new
  read, so a list you build again in every render brings a used link back at once. `revision` is
  something that changes with every read and only then, such as TanStack Query's
  `dataUpdatedAt`; with it, the objects do not matter. TanStack Query needs it for another reason
  too: it returns the same objects for an unchanged answer. There is no link that works without signing in, and the
  client has no download call.
- Pass `now` (an ISO time from the server) and a copy past its `expiresAt` shows as expired
  even when the list is older than that.
- `error` takes the server's code: `reauth_required` (the host wants a fresh sign-in, the
  default), `rate_limited`, `export_in_progress`, `erasure_in_progress` (no copies are made
  while the person's data is being deleted), or `true` for a generic message.
- Handles: rows `data-data-export="<id>"` with `data-data-export-status` and
  `data-data-export-format`; actions `export-request-json`, `export-request-zip` and
  `export-download`; parts `data-export-status`, `-failure`, `-size`, `-remaining`, `-used`,
  `-error`.
- Message keys: `fancy-compliance.export.*`.

## Account deletion

`AccountDeletionPanel` lets a person ask for their data to be deleted, see the grace
period count down, cancel it, and afterwards see what was deleted, made anonymous and kept,
and why. Controlled:
it renders `erasure` (the server's `GET /fancy-compliance/erasure`) and calls `onRequest()`
and `onCancel(id)`.

```tsx
<AccountDeletionPanel
  erasure={state.erasure}
  graceDays={state.graceDays}
  now={serverNow}
  onRequest={async () => setState({ ...state, erasure: await client.requestErasure() })}
  onCancel={async (id) => setState({ ...state, erasure: await client.cancelErasure(id) })}
/>
```

- **A staged write.** With `pendingMode` (on by default) the first click shows a confirm
  step, and only "Yes, delete my data" calls `onRequest`. `pendingMode={false}` makes it
  one click. `confirming` / `onConfirmingChange` control the step if you want to. Focus moves
  to the step, and back to the first button on "Keep my data"; the button that deletes is red,
  from react-fancy's danger tokens.
- **The words are about data, not the account.** The server knows what each registrant did, not
  whether your account is gone. If a registrant of yours deletes it, pass its key as
  `accountRegistrant="app.account"`, and the panel adds "Your account was deleted." once that
  registrant reports deleted rows. To speak of the account before that as well, override
  `fancy-compliance.erasure.*` in `messages`.
- **A person whose account is gone cannot sign in to read the result.** Send it to them from the
  server: fancy-compliance's `ErasureExecuted` event carries it.
- While `pending`: the due date, the days left (pass `now`, an ISO time from the server, so
  server and client render the same text; without it only the date shows) and a cancel.
  A grace period of 0 says deletion is immediate. Once it is `executing` there is no cancel.
- After execution: what each part deleted, made anonymous and kept, and every table kept with
  its row count and reason. After `executed` the person can ask again; while a request is
  `partially_executed` they cannot and no completion date is shown, because the server has yet to finish it (schedule
  `fancy-compliance:erasure-due --retry` there).
  `rekeyed` rows are kept under a pseudonym; the rest are kept unchanged (for example a
  hash-chained audit log). `partially_executed` says part of the data is not removed yet.
  `closed` means the site ended a request that could not finish: the panel says so, names the
  parts that were not removed, and lets the person ask again.
- `error` takes the server's code (`reauth_required`, `rate_limited`, `erasure_pending`,
  `erasure_blocked` with `blockedReason`, `not_cancellable`, `erasure_not_configured`).
- Handles: `data-erasure-status` (`none` without a request) and `data-erasure-id` on the
  root; actions `erasure-request`, `erasure-confirm`, `erasure-keep`, `erasure-cancel`;
  `data-erasure-registrant` (+ `-status`), parts `erasure-registrant-summary` and
  `erasure-account-deleted`, `data-erasure-retained="<table>"` (+
  `data-erasure-rekeyed`).
- Message keys: `fancy-compliance.erasure.*`.

These panels are mechanisms that can support a site's obligations, not a promise that it
meets them: that depends on the jurisdiction, the data and the site's processes. Have it
reviewed by a lawyer before relying on it.

## Agents (Human+)

An agent may read consent state but never grant, record or withdraw consent, and it may
never request, confirm, cancel or download a data-rights action on a person's behalf. The
consent controls carry `data-agent-off-limits="consent"` and the data-rights controls
`data-agent-off-limits="legal"`, which `@particle-academy/agent-integrations` 0.58.0 or
later refuses to act inside. A custom consent control built on `useConsent()` spreads the
exported `AGENT_OFF_LIMITS` onto its root. The details are in [AGENTS.md](./AGENTS.md).

## License

MIT
