# Troubleshooting (worked example of docs/troubleshooting.md)

<!-- Rules applied: symptom-first sentence-case headings, conditions before instructions, numbered steps,
     UI in bold, code in code font, second person, fixes ordered from least to most destructive. -->

## The scanner never finishes loading

If **Getting the scanner ready…** stays on screen for more than a minute:

1. Check that you're online. The first visit downloads the scanning engine (about 3 MB compressed).
2. Reload the page.
3. If you use a content blocker, allow this site. The app makes no requests to other sites.

## Scans disappeared

If your library is empty but you had scans before:

1. Check the address. Each preview link (for example `deploy-preview-12--…netlify.app`) has its own separate library.
2. If you used a private window, the browser deleted its scans when the window closed.
3. If your device was very low on storage, the browser may have cleared site data. In **Settings**, turn on
   **Keep scans on this device** to ask the browser to protect them next time.

## "Close other Scanner tabs to finish updating"

A newer version is waiting to update the library, and another tab still has the old version open.

1. Close the other Scanner tabs, or reload them.
2. The update finishes by itself. You don't need to reload this tab.

## Reset the app (deletes all scans)

Export any scans you want to keep first. Then, in Chrome:

1. Close every other Scanner tab.
2. Press `Ctrl+Shift+I` (Windows, Linux) or `Cmd+Option+I` (macOS) to open DevTools.
3. Click the **Application** tab.
4. Under **Storage**, expand **IndexedDB**, click **docscanner**, and then click **Delete database**.
5. Reload the page.

To remove everything the site stored, click **Storage** (older Chrome: **Clear storage**) and then **Clear site data**.
