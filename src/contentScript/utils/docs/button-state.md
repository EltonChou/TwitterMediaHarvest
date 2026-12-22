# Download button states

State changes of the download button in [`button.ts`](../button.ts).
The status is a CSS class on the button; _Idle_ means none of the
`ButtonStatus` classes is set.

Buttons are registered by tweet ID (by `checkButtonStatus` and on click).
Port messages are turned into `contentScriptBus` events by
[`downloadStatus.ts`](../../downloadStatus.ts), and each event updates every
registered button of that tweet, in every tab.

```mermaid
stateDiagram-v2
    direction LR

    state "Idle<br/>(no status class)" as Idle

    [*] --> Idle: makeHarvestButton()<br/>(makeButtonListener + checkButtonStatus)

    Idle --> Downloading: click
    Success --> Downloading: click
    Error --> Downloading: click
    Downloaded --> Downloading: click
    Timeout --> Downloading: click (retry)
    Downloading --> Downloading: click (ignored)
    Downloading --> Error: tweet info error / port post error
    Downloading --> Timeout: no result within 30s

    Downloading --> Success: is-completed
    Timeout --> Success: is-completed (late)
    Idle --> Downloaded: is-completed (other tab)

    Downloading --> Error: is-failed
    Timeout --> Error: is-failed (late)
    Success --> Error: is-failed (after dispatch)

    Idle --> Downloaded: has-downloaded

    note right of Downloaded
        Anything not drawn is ignored. In particular
        has-downloaded never ends a pending download,
        because history is saved before downloading.
    end note
```

## Rules

| Event \ state                | Idle       | Downloading | Timeout | Success | Error | Downloaded |
| ---------------------------- | ---------- | ----------- | ------- | ------- | ----- | ---------- |
| `mh:download:has-downloaded` | Downloaded | —           | —       | —       | —     | —          |
| `mh:download:is-completed`   | Downloaded | Success     | Success | —       | —     | —          |
| `mh:download:is-failed`      | —          | Error       | Error   | Error   | —     | —          |

— = unchanged.

- **A pending download is never interrupted.** While the button is
  `downloading`, clicks and history replies are ignored until the download
  completes, fails, or 30s pass without a result (then `timeout`).
- **A timeout is not a result.** The service worker keeps going, so a late
  completion or failure still resolves a `timeout` button. Clicking it retries,
  which downloads the files again if the first download was only slow.
- **A result is never overwritten**, except that a failure turns `success`
  into `error`: browser downloads can fail after the request was answered.
- **A button belongs to one tweet.** Registering it under another tweet (photo
  mode reuses buttons) moves it, so the old tweet's events no longer reach it.
- **Removed buttons are dropped** from the registry when their tweet gets an
  event.
