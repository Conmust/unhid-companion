// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

/**
 * The whole detection mechanism: look for a meta tag the integrating
 * company's backend embeds on a page where it already knows who's logged
 * in. This function runs INSIDE the page (via chrome.scripting.executeScript),
 * not in the extension's own context, so it can only return plain data --
 * no closures, no access to anything outside the page.
 */
function findUnhidMarker() {
  const meta = document.querySelector('meta[name="unhid-viewer-url"]');
  return meta ? meta.getAttribute('content') : null;
}

function showState(id) {
  for (const el of document.querySelectorAll('.state')) {
    el.classList.toggle('visible', el.id === id);
  }
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  // Only http(s) pages can be scripted -- chrome://, the extension store,
  // and similar pages reject executeScript outright.
  if (!tab?.id || !tab.url || !/^https?:/.test(tab.url)) {
    showState('restricted');
    return;
  }

  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: findUnhidMarker,
    });

    if (result) {
      document.getElementById('viewer-link').href = result;
      showState('found');
    } else {
      showState('not-found');
    }
  } catch {
    // Some pages (webstore, PDF viewer, etc.) refuse script injection even
    // though they pass the http(s) check above.
    showState('restricted');
  }
}

document.addEventListener('DOMContentLoaded', init);
