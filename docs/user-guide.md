# User guide

The Smart Document Scanner turns a photo of a receipt or page into a flat, clean scan. Everything happens in your
browser: your photos are never uploaded.

## Make your first scan

1. Open the app. Wait until the status pill says **Scanner ready**. The first visit downloads the scanner engine
   (about 11 MB); later visits load it from your browser's cache.
2. Choose a photo:
   - **Upload Photo** picks an image file.
   - **Take Photo** opens the camera on phones and tablets. On a computer it opens a file picker.
   - **Receipt** or **Printed page** loads a built-in sample.
3. The **Adjust Corners** screen shows your photo with the page outlined in green.
   - If the outline is right, go on to step 4.
   - If a corner is off, drag it to the page corner. With a keyboard, press Tab to reach a corner, then use the arrow
     keys. Hold Shift for bigger steps.
   - If the app says "No page edges found", drag all four corners to the page corners.
4. Pick a cleanup mode: **Black & White** (crisp text, smallest file), **Grayscale**, or **Color**.
5. Click **Save Scan**. "Scan saved" appears and the scan is first in your library.

Tips for good photos: put the page on a darker, plain surface, include all four corners, and avoid strong glare.

## Use your library

- Click a scan to open it.
- **Show original photo** switches between the scan and the photo you took.
- **Download** saves the scan as a PNG (Black & White, Grayscale) or JPEG (Color).
- To rename a scan, edit **Name** and click **Rename**.
- **Delete** removes the scan after you confirm. This can't be undone.

Your library is stored in this browser on this device (IndexedDB). It is still there after you refresh or restart
the browser. It is **not** shared with other browsers, other devices, private windows, or other web addresses of the
app: each Netlify Deploy Preview URL has its own, separate library.

## Fix problems

| What you see | What to do |
|---|---|
| "The scanner couldn't start or stopped responding." | Click **Try Again**. If it keeps happening, reload the page and check your connection (the first load downloads about 11 MB). |
| "Close other Scanner tabs to finish." | Another tab of the app is using the library. Close the other Scanner tabs; the action finishes on its own. |
| "The scan library was updated or reset in another tab. Reload to continue." | Click **Reload**. |
| "Not enough storage to save this scan." | Delete old scans, or free up space on your device. |
| The app seems stuck, or the library won't open | Under **Settings**, click **Reset App Data**, then confirm. This deletes all scans and settings in this browser. |

If even **Reset App Data** doesn't help, clear the site's data in your browser. In Chrome, open DevTools and choose
**Application** → **Storage** → **Clear site data**. Close other tabs of the app first. More detail is in
[troubleshooting](troubleshooting.md).

## Privacy

The app makes no requests to other websites and has no analytics. Your photos and scans stay in your browser until you
delete them. See [privacy notes](privacy.md).
