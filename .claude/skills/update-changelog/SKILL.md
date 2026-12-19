---
name: update-changelog
description: Records user-facing changes under [Unreleased] in the Media Harvest CHANGELOG.md. Use this skill whenever the user mentions the changelog, release notes or the Unreleased section, asks what changed since the last release, or is preparing a release or version bump. Also use it after finishing a feature or fix that users can notice, even if the user does not mention the changelog.
---

# Update changelog

The changelog is for end users, not developers. Record only what a user can
notice in the product, and only under `## [Unreleased]`.

## Project facts

- The Bump Version workflow cuts releases with `yarn changelog --release`. It
  dates `[Unreleased]` and adds the compare link, so never do either by hand.
- That workflow also strips the blank lines around headings, and Prettier adds
  them back on the next commit. A whitespace diff across released sections is
  expected. Never change their wording.
- `yarn check:changelog` accepts only the six categories in step 3.

## Workflow

1. Collect candidates. If the user listed the changes, use that list. Otherwise
   read `CHANGELOG.md`, take the version from the newest `## [x.y.z]` heading
   and run:

   ```bash
   git log v<version>..HEAD
   git diff HEAD
   ```

   Do not take the version from the highest tag: `v99.99.99` is a stray tag.
   Include uncommitted work only if it is finished. If it is not clear, ask.

2. Filter. Judge by user impact, not by commit prefix: a `feat(idb)` can be
   internal and a `build` can change browser support. Read the diff when the
   message does not settle it. Drop:
   - refactors, tests, docs, CI, build, telemetry and dependency changes that
     users cannot notice
   - changes that an `[Unreleased]` entry already covers
   - fixes for bugs that never shipped. Update the entry of the unreleased
     change they repair instead, if its wording is now wrong.

3. Write. Create `## [Unreleased]` below the intro and above the newest version
   if it is missing. Use these categories, in this order: `Added`, `Changed`,
   `Deprecated`, `Removed`, `Fixed`, `Security`.
   - Write one `-` bullet per change. Say what the user sees, and add the
     condition or the result when it helps. Leave out code names.
   - Put UI labels in backticks, spelled as in the product.
   - End with the PR or issue link when there is one:
     `[#404](https://github.com/EltonChou/TwitterMediaHarvest/pull/404)`.
   - In `Fixed`, add `(introduced in vX.Y.Z)` before the period. Find the commit
     that caused the bug, or that added the feature without handling the case,
     then run:

     ```bash
     git tag --merged HEAD --contains <sha> --sort=v:refname |
       grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | head -1
     ```

     No output means that the bug never shipped. Leave the note out if you
     cannot trace the cause, or if a change on X or in a browser caused it.

   ```markdown
   ### Added

   - Cache tweets from the profile Photos timeline, so downloads from that page use the cached tweet data.

   ### Fixed

   - Fix download button getting stuck loading when the extension fails to respond, so the download can be retried (introduced in v4.3.0). [#404](https://github.com/EltonChou/TwitterMediaHarvest/pull/404)
   ```

4. Validate. Both must pass:

   ```bash
   yarn prettier --write CHANGELOG.md
   yarn check:changelog
   ```

5. Report the entries by category, then the candidates you skipped with a short
   reason, so the user can overrule you. Do not commit unless the user asks.
