# netlify.toml, atomic deploys, deploy contexts and caching

**Sources:**
- Netlify "File-based configuration": https://docs.netlify.com/build/configure-builds/file-based-configuration/
- Netlify "Deploy overview": https://docs.netlify.com/deploy/deploy-overview/
- Netlify "Caching overview": https://docs.netlify.com/build/caching/caching-overview/
- Netlify Support Forum, files > 10 MB: https://answers.netlify.com/t/deploy-stage-takes-a-long-time-throws-an-error-but-then-works-anyway/84372

## netlify.toml
- `[build]` keys include `publish` ("to specify the publish directory") and `command`. With no build step, use
  `publish = "."` (or a `site/` folder) and no command.
- `[context.<name>]` overrides apply to "context-aware" keys such as `[build]`, "but not `[[redirects]]` or `[[headers]]`".
- Netlify publishes a JSON schema for `netlify.toml`, so editors can validate it.

## Atomic deploys (quoted)
- "Instead of pushing individual files to Netlify, you always create a new deploy." "No changes go live on your site's public
  URL before all changes have been uploaded. Once all the changes are ready, the new version of the site immediately goes live".
- "we do have a limit of 54,000 files per directory."
- Contexts: **Production** (from the production branch, `main` for us), **Branch deploy** (`branch--site.netlify.app`),
  **Deploy Preview** (from a pull request: `deploy-preview-<n>--site.netlify.app`). Each is a **different origin**, so
  IndexedDB libraries are not shared between them.

## Caching (quoted)
- "Static asset responses on Netlify are cached on Netlify's global edge nodes and automatically invalidated whenever a deploy
  changes the content."
- Defaults for static assets:
  ```
  Netlify-CDN-Cache-Control: public, s-maxage=31536000, must-revalidate
  Cache-Control: public, max-age=0, must-revalidate
  ```
  So **browsers revalidate every file on every visit** by default (a 304 round trip for the 11 MB opencv.js).
- Team rule: opencv.js lives at a **versioned path** (`/vendor/opencv-4.12.0/opencv.js`) that never changes content, so it gets
  `Cache-Control: public, max-age=31536000, immutable`. Upgrading means a new folder name, never editing the file.
  HTML, `app.js` and `scanner.worker.js` keep the default revalidation, so a deploy is picked up on the next load.

## The 10 MB file risk
- Netlify support (forum thread above): files over 10 MB "are not well-supported by our CDN and may fail to upload". opencv.js
  4.12 is 10.87 MB raw. Do an early test deploy (M0), and keep the custom-build fallback (core + imgproc only) ready
  (wasm-expert, skill opencv-js-builds). `examples/03-deploy-size-check` fails the check before you deploy.
