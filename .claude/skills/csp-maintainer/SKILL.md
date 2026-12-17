---
name: csp-maintainer
description: Audits and updates the Content Security Policy in the Media Harvest extension manifests by checking what the extension really loads and connects to. Use this skill whenever the user mentions CSP, content_security_policy, connect-src, img-src, "Refused to load" or "violates the following Content Security Policy" errors. Also use it when a change adds, removes or moves a remote host, API endpoint, image, font, stylesheet, iframe, worker, WebAssembly module or telemetry service in extension pages or the service worker, and before a store release, even if the user does not mention CSP.
---

# CSP maintainer

Every source in the policy needs a reason in the code, and everything the
extension pages and service worker load needs a source.

## Project facts

- `webpack.service.config.mjs` decides which manifests ship. Change only those,
  and keep their policies the same.
- The Manifest V3 key is `extension_pages`. We once shipped `extension_page`:
  browsers ignored the policy, and `web-ext lint` did not report it.
- `placehold.co` in `img-src` is the history thumbnail fallback. The user chose
  to keep it, so do not raise it again.
- Production hosts come from the CI `ENV_FILE` secret, which can differ from the
  local env files. Never print env values other than hosts.

## Workflow

1. Collect leads:

   ```bash
   node .claude/skills/csp-maintainer/scripts/inventory.mjs
   ```

   It cannot see hosts that a library builds (AWS Cognito), that come from data
   (history thumbnails) or that a response refers to (Google Fonts files). Read
   the code for those.

2. Decide. Use the narrowest source that covers the usage. Remove a source only
   when you can say why nothing uses it; if not sure, keep it and ask. Report a
   `host_permissions` mismatch, but do not change permissions: a new one can
   disable the extension until the user accepts it.

3. Edit only the policy text, then test it:

   ```bash
   yarn build:chrome:all:dev
   node .claude/skills/csp-maintainer/scripts/probe.mjs \
     allow:connect:https://x.com/i/api \
     block:img:https://example.com/a.png
   ```

   Types are `img`, `connect`, `style`, `font` and `media`. Give an `allow:`
   check for each source you keep or add, and a `block:` check for each one you
   remove. Always include one `block:` check, because an ignored policy passes
   every `allow:` check.

   The probe blocks DNS, so it sends no telemetry and registers no test client.
   It covers Chromium only, and Chromium loads the extension's own files even
   without `'self'`. Say that Firefox was not tested.

4. Report, and do not commit unless the user asks:

   ```markdown
   | Directive | Source | Used by (file:line) | Action |
   | --------- | ------ | ------------------- | ------ |

   **Verified:** probe result, and what was not tested
   **Questions:** sources kept because the evidence is not clear
   ```

   Actions are `keep`, `add`, `remove` and `question`.
