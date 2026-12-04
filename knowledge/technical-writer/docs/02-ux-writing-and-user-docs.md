# Writing UX copy and user docs (Apple HIG + Chrome DevTools)

**Sources:**
- Apple HIG "Writing": https://developer.apple.com/design/human-interface-guidelines/writing
- Apple HIG "Alerts": https://developer.apple.com/design/human-interface-guidelines/alerts
- Chrome DevTools "View and change IndexedDB data": https://developer.chrome.com/docs/devtools/storage/indexeddb

## HIG Writing (quoted)
- "Be clear. Choose words that are easily understood and convey the right thing. ... If you can use fewer words, do so. When in
  doubt, read your writing out loud."
- "Write for everyone. ... Choose simple, plain language and write with accessibility and localization in mind, avoiding jargon".
- "Be action oriented. ... When labeling buttons and links, it's almost always best to use a verb."
- "Provide clear next steps on any blank screens."
- "Write clear error messages. ... display it as close to the problem as possible, avoid blame, and be clear about what someone
  can do to fix it."

## User docs must match the UI exactly
- Use the exact button titles from Wren's copy table (`knowledge/ux-designer-apple-hig/examples/03-states-and-copy.md`),
  in bold.
- DevTools steps quoted from Chrome's page (as of its 2019-03-18 update): **Application** → **IndexedDB** → database → **Delete
  database**. To remove everything: the **Clear storage** pane (called **Storage** in newer Chrome) → **Clear site data**.
  Chrome notes that "IndexedDB values in the **Application** panel do not update in real-time", so tell readers to click
  **Refresh**.
