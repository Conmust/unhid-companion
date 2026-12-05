# Unhid Companion

A thin browser extension companion to [Unhid](https://github.com/Conmust/Unhid) --
**deliberately kept as its own repo and its own product**, not a core part
of the platform. Unhid's actual product is the SDK + API companies
integrate; this is an optional convenience on top, for end users, with its
own install funnel, its own permissions footprint, and its own trust bar to
clear. Bundling it into the core product's branding would conflate two very
different audiences (engineering teams deciding whether to add a
dependency, vs. consumers deciding whether to install a browser extension)
before there's any adoption to justify the attention split. See it as a
distribution lever to pull later, not a flagship second product today.

## What it does

Nothing more than: notice when the page you're on has told Unhid what it
collects about you, and give you one click to see it.

1. Click the toolbar icon on any page.
2. The extension looks for one specific marker on that page (see below).
3. If it's there, you get a "View your receipts" link -- which opens the
   exact same viewer page Unhid already serves. No new backend, no new
   auth model; this is a front end for data a company has already chosen
   to disclose.
4. If it's not there, you're told so. This extension can't detect data
   collection on its own -- it can only surface what a company has
   explicitly disclosed through Unhid.

## Why `activeTab`, not a content script on every page

A "privacy-first" extension asking to read every page you visit is a bad
look, independent of what it actually does with that access. So this
extension deliberately does the opposite of the obvious implementation:

- No persistent background script, no `host_permissions`, no scanning
  pages you haven't asked it to look at.
- It only inspects the current page at the moment you click the toolbar
  icon, via Chrome's `activeTab` + `scripting` permissions -- the
  narrowest permission model Chrome offers for this kind of feature.
- The cost: no proactive badge telling you a site supports Unhid before
  you click. That's an intentional trade against asking for broad access.

## Integration contract (what a company needs to add)

A company that's already integrated the Unhid SDK needs exactly one more
thing for this extension to notice their site: on any page where they
already know who's logged in, render

```html
<meta name="unhid-viewer-url" content="/some-company/receipts/some-user?token=...">
```

The `content` value is just the `url` field already returned by the
existing `POST /v0/viewer-links` call -- the company's backend was going
to mint this anyway to put a "view my data" link somewhere in account
settings. This is the same URL, just also exposed as a meta tag so the
extension (and nothing else) can find it. A relative or absolute URL both
work; the extension opens it as-is in a new tab.

Example (Node/Express-ish pseudocode, assuming the account page is
already rendered only for a logged-in user):

```js
const { url } = await fetch('https://your-unhid-api/v0/viewer-links', {
  method: 'POST',
  headers: { authorization: `Bearer ${UNHID_API_KEY}`, 'content-type': 'application/json' },
  body: JSON.stringify({ user_id: currentUser.id }),
}).then((r) => r.json());

res.render('account', { unhidViewerUrl: url /* -> rendered into the meta tag above */ });
```

Nothing server-side changes on the Unhid API itself for this to work --
the marker is a convention this extension looks for, not a new endpoint.

## Loading it locally (unpacked)

1. `chrome://extensions` -> enable Developer mode.
2. "Load unpacked" -> select this folder.
3. Visit any page with the `unhid-viewer-url` meta tag (or just open
   `test-page.html` in this repo locally) and click the toolbar icon.

## Status

Untested against the Chrome Web Store review process; built and manually
verified against a local test page only (see "Loading it locally" above).
No company exposes the marker yet, so there is nothing live for it to
detect in the wild until a design partner adopts it.
