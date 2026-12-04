# Netlify custom headers (_headers and netlify.toml)

**Source:** Netlify Docs "Custom headers": https://docs.netlify.com/manage/routing/headers/

## Two ways (quoted)
- "Save a plain text file called `_headers` to the publish directory of your site."
- "Add one or more `headers` tables to your Netlify configuration file." TOML uses `[[headers]]` with `for` ("the path or URL
  where the headers will be added") and `values` ("a map of values to add to the response headers").
- **Pick one place.** Team choice: `_headers` (plain text, easy to diff, and security-privacy-reviewer owns the CSP values in it).

## _headers syntax (quoted)
- "you can specify one or several URL paths with their additional headers indented below them"
- "Any line beginning with `#` will be ignored as a comment." "Header field names are case insensitive."
- Wildcards: "Wildcards (`*`) can be used at any place inside of a path segment to match any character." Placeholders
  (`:name`) "can only be used at the start of a path segment". "Wildcards and placeholders cannot be within the same path
  segment."
- Multi-value: list the same field name several times. "Netlify will concatenate the values of those headers into a single
  header", e.g. `cache-control: max-age=0,no-cache,no-store,must-revalidate`.

## Limitations (quoted)
- "Custom headers apply only to files Netlify serves from our own backing store" (not to proxies or functions; we have neither).
- Headers "are global for all builds and cannot be scoped for specific branches or deploy contexts" unless you copy a different
  `_headers` file in each context's build command.
- Ignored header names include **`Content-Encoding`**, `Content-Length`, `Content-Range`, `Date`, `Location`, `Server`,
  `Set-Cookie` (may be overridden), `Transfer-Encoding`, `Upgrade`, `Accept-Ranges`, `Age`, `Allow`, `Alt-Svc`, `Connection`,
  `Trailer`. **We cannot force or pre-compress opencv.js**; Netlify chooses the compression.
