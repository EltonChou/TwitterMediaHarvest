# Download button states

State changes of the download button in [`button.ts`](../button.ts).
The status is a CSS class on the button; _Idle_ means none of the
`ButtonStatus` classes is set.

```mermaid
stateDiagram-v2
    direction LR

    state "Idle<br/>(no status class)" as Idle

    [*] --> Idle: makeHarvestButton()<br/>(makeButtonListener + checkButtonStatus)

    %% click → download flow (buttonClickHandler)
    Idle --> Downloading: click
    Success --> Downloading: click
    Error --> Downloading: click
    Downloaded --> Downloading: click
    Downloading --> Downloading: click / checkButtonStatus / recheckButtonStatus<br/>(ignored, awaiting result)

    state race <<choice>>
    Downloading --> Error: getTweetInfo error
    Downloading --> race: sendMessage vs 30s timeout
    race --> Success: response 'ok'
    race --> Error: error response / timeout (makeErrorResponse) / rejected

    %% history check — only Idle is checked (hasDownloadResult guard)
    state check <<choice>>
    Idle --> check: checkButtonStatus
    check --> Downloaded: resp ok & isExist
    check --> Idle: resp ok & !isExist
    check --> Idle: getTweetInfo error / resp 'error' / rejected (swallowed)

    %% photo mode: button reused across tweets
    Success --> Idle: recheckButtonStatus (clean)
    Error --> Idle: recheckButtonStatus (clean)
    Downloaded --> Idle: recheckButtonStatus (clean)

    note right of Downloaded
        checkButtonStatus is a no-op on
        Downloading / Success / Error / Downloaded,
        and drops a reply if a click lands while
        the history request is in flight
    end note
```

## Rules

- **A pending download is never interrupted.** While the button is
  `downloading`, clicks and history checks are ignored until the download
  request answers or times out (30s).
- **A result is never overwritten by the history check.** `checkButtonStatus`
  only changes an idle button: `downloaded` if the history has the tweet,
  otherwise it stays idle.
- **Photo mode reuses one button across tweets.** `recheckButtonStatus` clears
  the previous tweet's result before checking, but never a pending download.
- **History check failures are silent.** Missing tweet info, an error response
  or a rejected request leave the status unchanged.
