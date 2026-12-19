# locales

Translation files for Media Harvest, using the [gettext](https://www.gnu.org/software/gettext/) `.po` format.

## Files

| File                  | Description                                                        |
| --------------------- | ------------------------------------------------------------------ |
| `template.pot`        | Master template — generated from source code, do not edit manually |
| `template.pot.digest` | SHA-256 digest of the template content, used to detect changes     |
| `<locale>.po`         | Translation file for a specific locale (e.g. `zh_TW.po`, `ja.po`)  |

## Workflow

### 1. Extract strings from source

Scans source files for i18n call expressions and updates `template.pot` if the content has changed (compared against `template.pot.digest`).

```sh
yarn locale:extract
```

Use `--check` to verify without writing (exits with code `1` if the template is out of date):

```sh
yarn locale:extract --check
```

### 2. Sync `.po` files with the template

Merges the updated template into all `.po` files — adding new keys, removing obsolete ones, and preserving existing translations.

```sh
yarn locale:update-translations
```

### 3. Check locale completeness

Updates the template if needed, then diffs each `.po` file against it and reports missing or extra contexts/msgIds.

```sh
yarn locale:check
```

### 4. Check for empty translations

Reports every entry with an empty `msgstr`. It does not detect text left in English.

```sh
yarn check:translations
```

### Sync version + update in one step

```sh
yarn locale:sync-version
```

## How the digest works

`template.pot.digest` stores the SHA-256 hash of the generated template content. On the next `locale:extract` run, the new hash is compared against the stored one:

- **Same** — template is up to date, no file is written.
- **Different** — `template.pot` and `template.pot.digest` are both updated.

This avoids unnecessary file changes (e.g. timestamp-only diffs) on every run.

## Adding a new locale

1. Pick a locale code that Chrome supports for `_locales` (e.g. `pt_BR`, not `pt-BR`).
2. Copy `en.po` to `<locale>.po` and update its headers, `Language` in particular.
3. Run `yarn locale:extract`, then `yarn locale:update-translations`.
4. Translate every `msgstr`, keeping `{{placeholder}}` tokens verbatim.
5. Choose a donate drink and add it to [docs/drink.md](docs/drink.md). Update `useLocaleVariables.ts` and `useDrinkIcon.ts` in `src/pages/hooks/` if the locale needs its own icon.
6. Run `yarn locale:check` and `yarn check:translations`.

## Previewing a locale

Opens the built Chrome extension (options page + popup) in the given UI language, without changing the browser or system language.

```sh
yarn build:chrome:all:dev
yarn preview:locale ja   # any folder name in build/chrome/_locales, e.g. zh_TW, pt_BR
```
