---
name: ci-maintainer
description: Keeps the Media Harvest GitHub Actions workflows in step with package.json by finding and fixing drift in script names, Yarn and Node.js versions. Use this skill whenever scripts in package.json are added, renamed or removed, when packageManager or engines.node changes, when files in .github/workflows or .github/actions are edited, or when the user asks to audit CI. Also use it when a CI run fails with "Couldn't find a script named", even if the user does not mention drift.
---

# CI maintainer

`package.json` is the source of truth. Change the workflows to match it, never
the other way round.

## Project facts

- `yarn changelog` is the `keep-a-changelog` binary, not a script.
- `yarn workspace <name> <script>` runs a script from that workspace's own
  `package.json`.
- `ci:all` runs `ci` in every workspace and silently skips a workspace that has
  no `ci` script.
- `test.yml` is both the PR check and the first job of `bump-version.yml`.
  `release.yml` runs its own copy of the checks and builds, so a script change
  often affects several files.
- `bump-version.yml` and `release.yml` publish to users. Never trigger them to
  test a change.
- `release.yml` signs the XPI with `yarn dlx web-ext@<version>`, because that job
  does not install dependencies. Keep the version equal to the one in
  `yarn.lock`.
- `release.yml` also sends Mozilla the source code. Reviewers rebuild it with the
  "Build from source" steps in `README.md`, so keep those steps and the Node.js
  version equal to the Firefox build in `release.yml`.

## Workflow

1. List the `yarn` commands that are not root scripts:

   ```bash
   grep -rnE '\byarn [a-z]' .github/workflows .github/actions/*/action.yml |
     grep -vE '^[^:]+:[0-9]+: *#' |
     node -e '
       const { scripts } = JSON.parse(fs.readFileSync("package.json", "utf8"))
       for (const line of fs.readFileSync(0, "utf8").split("\n"))
         for (const [, name] of line.matchAll(/\byarn ([a-z][\w:-]*)/g))
           if (!Object.hasOwn(scripts, name)) console.log(line)
     '
   ```

   Yarn commands (`install`, `set version`, `version`, `dlx`, `workspaces`) are
   expected here, and so are binaries from dependencies, such as `changelog`:
   `yarn bin <name>` finds them. Check each `yarn workspace` line against that
   workspace's `package.json`. Anything else is a broken reference.

   If a script was renamed or removed, also search for the old name in the other
   `package.json` scripts, `.husky/`, `.claude/` and the docs.

2. Compare the versions:
   - `yarn set version` must match `packageManager`.
   - Every `node-version` must satisfy `engines.node`, and all workflows should
     use the same major version. Step names that contain a version must match it.

3. Fix what has one clear answer: a renamed script, a version or a step name.
   Find renames with `git log -p -- package.json`, not by similar names. If a
   script was removed without a replacement, report it and do not guess.

   Report, but do not change unless the user asks: missing or extra checks, step
   order, triggers, job names, environments, secrets, permissions and action
   versions.

4. Validate. Run step 1 again, then:

   ```bash
   yarn prettier --check .github/workflows
   ```

   This proves the names and the YAML syntax only. Say that the workflows did
   not run.

5. Report each fix as `file:line`, old to new, then the open questions. Do not
   commit unless the user asks.
