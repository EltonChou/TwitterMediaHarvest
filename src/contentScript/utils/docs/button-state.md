# Download button states

State changes of the download button in [`button.ts`](../button.ts).
The status is a CSS class on the button; _Idle_ means none of the
`ButtonStatus` classes is set.

Buttons are registered by tweet ID (by `checkButtonStatus` and on click): the ID
is stored on the button as `data-harvest-tweet-id`.
Port messages are turned into `contentScriptBus` events by
[`downloadStatus.ts`](../../downloadStatus.ts), and each event updates every
button of that tweet on the page, in every tab.

```mermaid
stateDiagram-v2
    direction LR

    state "Idle<br/>(no status class)" as Idle

    [*] --> Idle: makeHarvestButton()<br/>(makeButtonListener + checkButtonStatus)

    Idle --> Downloading: click
    Accepted --> Downloading: click (retry)
    Timeout --> Downloading: click (retry)
    Success --> Downloading: click
    Error --> Downloading: click
    Downloaded --> Downloading: click
    Downloading --> Downloading: click (ignored)
    Downloading --> Error: tweet info error / port post error
    Downloading --> Timeout: no reply within 30s

    Downloading --> Accepted: is-accepted
    Timeout --> Accepted: is-accepted (late)

    Downloading --> Success: is-succeeded
    Timeout --> Success: is-succeeded
    Accepted --> Success: is-succeeded

    Downloading --> Error: is-failed
    Timeout --> Error: is-failed
    Accepted --> Error: is-failed

    Idle --> Downloaded: has-downloaded / is-accepted / is-succeeded

    note right of Downloaded
        Anything not drawn is ignored. In particular
        has-downloaded never ends a pending download,
        because history is saved before downloading.
    end note
```

## Rules

| Event \ state                | Idle       | Downloading | Timeout  | Accepted | Success | Error | Downloaded |
| ---------------------------- | ---------- | ----------- | -------- | -------- | ------- | ----- | ---------- |
| `mh:download:has-downloaded` | Downloaded | —           | —        | —        | —       | —     | —          |
| `mh:download:is-accepted`    | Downloaded | Accepted    | Accepted | —        | —       | —     | —          |
| `mh:download:is-succeeded`   | Downloaded | Success     | Success  | Success  | —       | —     | —          |
| `mh:download:is-failed`      | —          | Error       | Error    | Error    | —       | —     | —          |

— = unchanged.

Where the events come from ([`downloadStatus.ts`](../../downloadStatus.ts)):

- `has-downloaded`: a history check reply with `isExist`.
- `is-accepted`: the download reply `ok`. The files were dispatched, not saved.
- `is-succeeded`: the service worker's tweet-download-succeeded notice, sent
  when every browser download of the tweet is complete. aria2 reports no
  completion, so aria2 downloads rest on `accepted`.
- `is-failed`: the download reply `error`, or a file that failed after
  dispatch.

- **A pending download is never interrupted.** While the button is
  `downloading`, clicks and history replies are ignored until the download
  reply arrives, or 30s pass without one (then `timeout`).
- **`timeout` and `accepted` are still waiting, not results.** A later reply,
  success or failure resolves them. The 30s timeout only covers the reply, so
  a long download is never timed out once accepted. Clicking either retries,
  which downloads the files again if the first download was only slow.
- **A result is never overwritten by an event.** `success`, `error` and
  `downloaded` only change on a new click, or when the button moves to another
  tweet.
- **A button belongs to one tweet.** Registering it under another tweet (photo
  mode reuses buttons) moves it, so the old tweet's events no longer reach it.
  `checkButtonStatus` also resets a moved button to Idle, then the history check
  marks it `downloaded` if needed. Moving between photos of one tweet keeps the
  status.
- **Removed buttons are never held.** Events look buttons up in the page, so
  tweets that X removes while scrolling can be garbage collected.
