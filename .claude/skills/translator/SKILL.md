---
name: translator
description: Adds new locales and updates translations in the Media Harvest `locales/*.po` files. Use this skill whenever the user asks to translate the extension, add a language, sync or fix translations, or fill empty `msgstr` entries, and when `yarn locale:check` or `yarn check:translations` fails. Accepts an optional locale, such as `ja` or `pt_BR`, to limit the work to that locale.
argument-hint: '[locale]'
---

# Translator

Requested locale: `$ARGUMENTS`

Read `locales/README.md` first for the scripts and file structure.

## Pick the workflow

Normalize the requested locale to the file naming style: `pt-BR` and `pt_br`
become `pt_BR`, and "French" becomes `fr`. If the name is ambiguous, such as
"Chinese" or "Portuguese", ask which variant.

| Requested locale            | Workflow                     |
| --------------------------- | ---------------------------- |
| None, here or in the prompt | Update every existing locale |
| `locales/<locale>.po` found | Update that locale only      |
| No such file                | Add it as a new locale       |

## Update translations

1. Run `yarn locale:extract`, then `yarn locale:update-translations`. The
   second command always rewrites every `.po` file, even for one locale.
2. Translate the empty `msgstr` entries in the target locales. Also fix any
   existing entries the user pointed out.
3. [Validate](#validate), then [report](#report).

## Add a new locale

1. Use a locale code that Chrome supports for `_locales`. Chrome ignores other
   codes, and it does not map one region to another (`pt_PT` never falls back
   to `pt_BR`).
2. Copy `locales/en.po` to `locales/<locale>.po`. Set `Language`,
   `PO-Revision-Date`, `Last-Translator` and `Language-Team` in its headers.
3. Run `yarn locale:extract`, then `yarn locale:update-translations`.
4. Read the [reference locale](#reference-locales), then translate every
   `msgstr`. They still hold the English text from `en.po`, and no check
   reports English left behind.
5. Choose the donate drink by following `locales/docs/drink.md` and add a row
   there. Update `SupportLocale` in `src/pages/hooks/useLocaleVariables.ts` and
   `src/pages/hooks/useDrinkIcon.ts` with its test if the locale needs them.
6. [Validate](#validate), then [report](#report).

## Validate

```sh
yarn locale:check
yarn check:translations
```

Both commands cover every locale. All target locales must pass. If
`yarn locale:check` reports diffs, investigate before proceeding.

When one locale was requested, do not translate the others. Report which of
them still have empty entries.

The checks do not compare placeholders, so confirm that each `msgstr` you wrote
has the same `{{placeholder}}` tokens as its `msgid`.

## Report

Do not commit. Committing is up to the caller: the user or the orchestrating
agent. List the changed files, grouped by target locale, with the commit
subject each one should use, one commit per locale:

- `i18n(<locale>): update translation` for an updated locale
- `i18n(<locale>): add translation` for a new locale

List other changed files, such as `template.pot`, other `.po` files and the
drink files, separately.

## PO file format

```po
msgctxt "context"
msgid "Source string"
msgstr "Translated string"
```

- Edit only `msgstr`. Never change `msgctxt` or `msgid`.
- `msgid` is normally the English source. Where it is a key, such as `appName`,
  take the source text from `locales/en.po`.
- Keep `{{placeholder}}` tokens verbatim, including their casing. Their position
  may change to suit the grammar, also in right-to-left languages.
- Never edit `template.pot` or `template.pot.digest` by hand.

## Style

- Keep translations simple, clear and short. Write for regular users and avoid
  overly polite or bureaucratic phrasing.
- Prefer tech vocabulary that is widely used in the locale, such as "下載" or
  "ダウンロード", over archaic or rare native terms.
- Match the terms and tone already used in the locale's file.

### Reference locales

Use a related locale as a guide to tone, formality and phrasing. The English
source stays the authority on meaning.

| Target        | Reference | Notes                                               |
| ------------- | --------- | --------------------------------------------------- |
| `ko`          | `ja`      | Similar UI formality conventions                    |
| `zh_CN`       | `zh_TW`   | Adapt regional vocabulary as well as the characters |
| `zh_TW`       | `zh_CN`   | Adapt regional vocabulary as well as the characters |
| `pt_BR`       | `pt_PT`   | Adjust for Brazilian vocabulary and idioms          |
| `pt_PT`       | `pt_BR`   | Adjust for European vocabulary and idioms           |
| `it`, `fr`    | `es`      | Romance languages; adapt to local formality norms   |
| `pl`          | `ru`      | Slavic languages; use for tone and formality        |
| `tr`, `th`    | `ja`      | Use for formality level only                        |
| Right-to-left | `ar`      | Text must read naturally from right to left         |

For any other target, pick the closest existing locale by language family,
script and formality. If none is close, rely on the source text alone.
