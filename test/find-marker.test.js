// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

// chrome.scripting.executeScript's `func` argument must be a fully
// self-contained function (no closures, no imports) -- it's serialized and
// run inside the page. So this is a deliberate copy of popup.js's
// findUnhidMarker, not an import. Keep the two in sync; this test exists
// to pin the detection contract (the exact meta tag name/shape) even
// though the real function can't be shared directly.
function findUnhidMarker(doc) {
  const meta = doc.querySelector('meta[name="unhid-viewer-url"]');
  return meta ? meta.getAttribute('content') : null;
}

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

function docFromHtml(html) {
  return new JSDOM(html).window.document;
}

describe('findUnhidMarker', () => {
  it('finds the marker and returns its content', () => {
    const doc = docFromHtml(
      '<html><head><meta name="unhid-viewer-url" content="/acme/receipts/u1?token=abc"></head></html>'
    );
    assert.equal(findUnhidMarker(doc), '/acme/receipts/u1?token=abc');
  });

  it('returns null when the marker is absent', () => {
    const doc = docFromHtml('<html><head><title>No marker here</title></head></html>');
    assert.equal(findUnhidMarker(doc), null);
  });

  it('ignores a meta tag with a different name', () => {
    const doc = docFromHtml('<html><head><meta name="description" content="not it"></head></html>');
    assert.equal(findUnhidMarker(doc), null);
  });

  it('returns an empty string (not null) when content is empty', () => {
    const doc = docFromHtml('<html><head><meta name="unhid-viewer-url" content=""></head></html>');
    // The element exists, so findUnhidMarker returns "" rather than null --
    // but popup.js's `if (result)` check treats "" as falsy too, so this
    // still correctly falls through to the not-found state. Pinning this
    // so a future refactor of that truthiness check doesn't silently break it.
    assert.equal(findUnhidMarker(doc), '');
  });

  it('handles a page with no head gracefully', () => {
    const doc = docFromHtml('<html></html>');
    assert.equal(findUnhidMarker(doc), null);
  });
});
