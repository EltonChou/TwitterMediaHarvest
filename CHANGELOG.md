# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/)
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Add download button to the top-right corner of each image in the profile media grid, so tweets can be downloaded without opening them.
- Update every download button of the same tweet together, including in other tabs, when it is downloaded.

### Changed

- The download button now shows a green arrow once the download starts and the green archive icon only after every file is saved. With aria2 it stays on the green arrow, since aria2 does not report when files are saved.
- The download button now turns red when a file fails partway, instead of still showing success.
- The download button now turns orange when the extension does not respond within 30 seconds. It still updates if the response arrives late, and can be clicked to try again.
- The `Download failed` notification now explains why the download failed, such as not enough disk space, a network problem or media missing from the server.

### Fixed

- Fix missing notifications when a file fails, or is renamed by another extension, before the tweet's other files have started downloading (introduced in v4.3.0).

## [4.5.16] - 2026-12-30

### Added

- Add `Known issues` link to the About page, so known bugs can be checked without a GitHub account.
- Add UTC versions of the date and datetime options to `Filename pattern`, such as `Tweet Date (UTC)` and `Download Datetime (UTC)`, so filenames show the same time regardless of the computer's time zone.

### Changed

- `Report issues` in the popup now opens the list of known bugs, and `Report issues` on the About page opens the bug report form with the extension version, browser and operating system already filled in.
- Group the `Filename pattern` options into `Tweet info`, `Tweet time` and `Download time`, so they are easier to find.

### Fixed

- Fix importing a download history file exported by the extension failing when some entries have no thumbnail (introduced in v4.4.0).

## [4.5.15] - 2026-12-18

### Added

- Add `Account ID` option to `Group Files`, so downloads can be grouped into directories named by the account's user ID, which stays the same when the account changes its username.

### Fixed

- Fix downloads of some tweets that are not cached yet getting stuck without any response (introduced in v4.5.3).
- Fix tweets in the profile Articles tab not being cached after X changed its response format, so downloads from that page use the cached tweet data again.
- Fix tweets on some timelines not being cached after X changed its response format again, so downloads from those pages use the cached tweet data.
- Fix download buttons disappearing or not showing up when more posts load while scrolling, such as in the profile Reposts tab.

## [4.5.14] - 2026-12-10

### Fixed

- Fix downloads of tweets that are not cached yet failing on Firefox when First-Party Isolation is enabled.
- Fix downloads getting stuck without any response when the browser blocks the extension from reading x.com cookies, such as when site access is restricted on Chrome or Edge. The download now fails with a notification instead.
- Fix the tweet data cache not being cleared on extension update once it grew large, so it no longer keeps growing (introduced in v4.4.2).

### Security

- Remove temporary access credentials from error reports before they are sent.

## [4.5.13] - 2026-12-08

### Fixed

- Fix download buttons not appearing and sensitive media not being revealed after X's latest page update.
- Fix download button getting stuck loading when the extension fails to respond, so the download can be retried (introduced in v4.3.0). [#404](https://github.com/EltonChou/TwitterMediaHarvest/pull/404)

## [4.5.12] - 2026-11-29

### Added

- Show a loading spinner on the download history Import button while a history file is being imported, and refresh the history table once the import succeeds.

### Fixed

- Fix extensions disabled during the `Conflict Extensions` diagnostic staying disabled after the scan, and the extension management permission not being released (introduced in v4.5.11).
- Fix tweets in the profile Photos grid not being cached when X sends them in its newer response format, so photo downloads from that page use the cached tweet data (introduced in v4.5.9).

## [4.5.11] - 2026-11-27

### Added

- Arabic translation, with the options page and popup laid out right-to-left.
- Indonesian, Vietnamese and European Portuguese translations. Portugal previously fell back to English.

### Changed

- The "Buy me a coffee" button now offers a drink that fits your language, such as beer in German, matcha in Japanese and bubble tea in Chinese, with a matching icon.
- Require Chrome or Edge 120 or later. Older versions will no longer receive updates.

### Fixed

- Fix download button spacing on the wrong side when X is set to a right-to-left language, such as Arabic or Hebrew.
- Fix the invalid directory name message showing in Japanese for English users.
- Fix mistranslations and leftover English in Traditional Chinese, Simplified Chinese, Japanese, German, Thai, Polish, Italian and Spanish.
- Fix downloads failing for tweets that limit who can reply.
- Fix tweets on a tweet's own page not being cached, so downloads from that page use the cached tweet data again.

## [4.5.10] - 2026-11-25

### Fixed

- Fix download button missing in the media viewer when the opened tweet was not loaded yet.
- Fix download button missing in the media viewer when its side thread is collapsed.
- Fix download button appearing on live broadcast tweets, which cannot be downloaded.
- Fix sensitive photos in the profile media grid not being revealed by auto-reveal, including photos loaded while scrolling.
- Fix links in About page stretching across the page.

## [4.5.9] - 2026-11-20

### Added

- Cache tweets from the profile Photos timeline, so downloads from that page use the cached tweet data.

### Fixed

- Fix `Conflict Extensions` diagnostic stopping with an error when a test download cannot start. The extension is now shown as unknown and the scan completes.
- Fix `Conflict Extensions` diagnostic running forever when the finished test download cannot be checked.
- Show an error message in `Conflict Extensions` diagnostic when installed extensions cannot be listed, and a "permission was not granted" message when the permission request fails.
- Fix Simplified Chinese "Diagnostic is running..." message using Traditional Chinese characters.
- Fix download button sometimes not appearing on X's timelines when the page was detected as guest mode.
- Fix download button missing on the opened tweet in the media viewer's thread on X's legacy frontend.
- Fix download button missing in the media viewer when X is set to a language other than English.
- Fix tweets from profile timelines not being cached when X sends them in its older response format.
- Fix missing space before the result in the "Scan completed." message of `Conflict Extensions` diagnostic in German, Spanish, French and Russian.

## [4.5.8] - 2026-11-08

### Added

- Support downloading media while browsing X without logging in. [#352](https://github.com/EltonChou/TwitterMediaHarvest/pull/352)
- Cache tweets from the profile Originals timeline and the new search results response, so downloads from those pages use the cached tweet data.

### Changed

- Highlight the download button in harvest yellow on hover instead of X's blue.

### Fixed

- Fix download button placement and tweet link detection when browsing X without logging in.
- Fix download button not showing on X's new frontend.
- Fix download button missing in the media viewer, including multi-image tweets, and in the tweets alongside it.
- Fix screen readers announcing the download button as "Share".
- Fix like and repost counts crowding the download button in narrow action bars.
- Fix downloads failing or using extra API requests when a fetched tweet could not be saved to the browser cache.
- Fix download button appearing on link-card videos, such as ad cards, on X's new frontend.
- Fix keyboard download shortcut doing nothing on a focused tweet on X's new frontend.

## [4.5.7] - 2026-06-18

### Changed

- Rename the popup toggle "Auto-reveal sensitive" to "Auto-Reveal NSFW" and widen the popup.

### Fixed

- Fix tweet response cache growing without limit by evicting expired entries.

## [4.5.6] - 2026-06-16

### Fixed

- Fix cache not being fully cleared in some cases when cleaning the cache.
- Fix "Report issues" typo in About page.

## [4.5.5] - 2026-06-14

### Added

- Add notification timeline cache support.
- Add cache cleaning button in About page. [#325](https://github.com/EltonChou/TwitterMediaHarvest/pull/325)

## [4.5.4] - 2026-05-21

### Fixed

- Fix tweet parsing. [#319](https://github.com/EltonChou/TwitterMediaHarvest/pull/319)

## [4.5.3] - 2026-03-18

### Added

- Add `it`, `th`, `pl`, `tr`, `pt_BR` translations.

### Changed

- Refine fonts for some languages.

### Fixed

- Hotfix for breaking X runtime.
- Hide `Conflict Extensions` diagnostic in Firefox, since Firefox does not support disabling other extensions.
- Fix disable button of `Conflict Extensions` when there is no extension to disable.
- Fix width of side-menu in options page when user is in narrow screen.

## [4.5.2] - 2025-12-21

### Changed

- Refine translations.

### Fixed

- Fix omitted translations.

## [4.5.1] - 2025-12-20

### Added

- Add `de`, `es`, `fr`, `ko`, `ru`, `zh_CN` translations.

### Fixed

- Fix permission issue for diagnostic in _firefox_.

## [4.5.0] - 2025-12-16

### Added

- Add `Conflict Extensions` diagnostic. [#269](https://github.com/EltonChou/TwitterMediaHarvest/pull/269)

### Fixed

- Fix history import file picker compatiability issue on Brave. [#255](https://github.com/EltonChou/TwitterMediaHarvest/pull/255)[#260](https://github.com/EltonChou/TwitterMediaHarvest/pull/260)

## [4.4.4] - 2025-09-12

### Fixed

- Fix missing cache support in `SearchTimeline` endpoint. [#250](https://github.com/EltonChou/TwitterMediaHarvest/pull/250)

## [4.4.3] - 2025-06-04

### Fixed

- Fix issue that tweet response is not cached in firefox due to schema changes. [#230](https://github.com/EltonChou/TwitterMediaHarvest/issues/230)
- Fix issue that transaction id cannot be generated in firefox. [#230](https://github.com/EltonChou/TwitterMediaHarvest/issues/230), [#232](https://github.com/EltonChou/TwitterMediaHarvest/issues/232)

## [4.4.2] - 2025-05-14

### Added

- Add cache support for `Following` timeline. [#226](https://github.com/EltonChou/TwitterMediaHarvest/issues/226)

### Fixed

- Fix issue that error response would be cached.
- Fix issue that X api request cannot be generated correctly.

## [4.4.1] - 2025-05-03

### Added

- Add cache support for more endpoints.[#219](https://github.com/EltonChou/TwitterMediaHarvest/issues/219)

### Fixed

- Fix issue that tweet with limited action cannot be cached.[#222](https://github.com/EltonChou/TwitterMediaHarvest/issues/222)

## [4.4.0] - 2025-04-30

### Added

- Capture api's response and cache, this feature can massive increases the avalibility of download. ([#212](https://github.com/EltonChou/TwitterMediaHarvest/issues/212), [#213](https://github.com/EltonChou/TwitterMediaHarvest/issues/213), [#215](https://github.com/EltonChou/TwitterMediaHarvest/issues/215), [#217](https://github.com/EltonChou/TwitterMediaHarvest/issues/217))
- Chromium based browser can request file location prompt when triggers download.

### Fixed

- Old history might be lack of hashtags property, this bug will causes error when map db item to another object. ([#211](https://github.com/EltonChou/TwitterMediaHarvest/issues/211), [#216](https://github.com/EltonChou/TwitterMediaHarvest/issues/216))

## [4.3.0] - 2025-04-26

### Added

- Filename detector for notifing user that filename has been modified by other extensions.
- More filename pattern tokens.
- User will be warned when download quota is low.
- Download history can be imported or exported.

### Removed

- Aggressive mode

### Fixed

- Status of button is unmatched when switching different tweet in photo mode.
- Fix tweet parser for fallback X api endpoint.

## [4.2.9] - 2024-09-14

### Fixed

- Fix issue that download button disappeared in quoted tweet. (#191)

## [4.2.8] - 2024-08-21

### Fixed

- Fix issue about some video media cannot be downloaded. (#182)

## [4.2.7] - 2024-05-26

### Fixed

- Fix video thumbnail download issue.

## [4.2.6] - 2024-05-17

### Fixed

- Fix token error caused by domain force redirecting.

## [4.2.5] - 2024-05-16

### Fixed

- Fix inconsistent download behavior in photo mode.
- Fix content script permission and observer selector issues. (#146)

## [4.2.4] - 2023-12-23

### Fixed

- Fix auto-revealing nsfw in new medias ui.
- Fix download button disappearing issue in modal with video content.

## [4.2.3] - 2023-11-26

### Added

- The filename pattern token can be dragged now. (#117 by @Laurens256)

### Fixed

- Fixed status anchor css selector.
- Fixed button style due to the change of x's layout.

## [4.2.2] - 2023-10-29

### Fixed

- Fixed download button position and gap due to layout change.

## [4.2.1] - 2023-10-01

### Changed

- Lazy load history items when user is typing in search input.

### Fixed

- Fixed issue tracker unexpected behavior.
- Fixed quoted content checker.
- Fixed history table page count.
- Fixed download button style, due to change of the layout.

## [4.2.0] - 2023-09-07

### Added

- Added deeper sub-directory Support.
- Added file aggregation option.
- Added download history.

### Changed

- Improve options page UI.

### Fixed

- Fixed media checker.
- Fixed tweet information parsing.
- Fixed process in guest mode.
- Fixed photo mode download button disappearing issue.

## [4.1.10] - 2023-07-24

### Added

- Added host permission `x.com` for the future.

### Fixed

- Fixed thumbnail download options.

## [4.1.9] - 2023-07-19

### Fixed

- Fixed the link in the embed video would be open by `Auto-Reveal NSFW` feature.
- Fixed that some tweet can't be parsed correctly due to the change of latest graphql api.
- Fixed that undefined action bar cause error in legacy deck.

## [4.1.8] - 2023-07-10

### Fixed

- Fixed twitter api parsing.

## [4.1.7] - 2023-07-09

### Added

- Added legacy TweetDeck support.

## [4.1.6] - 2023-07-09

### Added

- Added fallback api usecase. The extension will try to save api quota if you set `twitterApiVersion` to `v1`.

### Fixed

- Fixed api tweet user parsing.

## [4.1.5] - 2023-07-07

### Added

- Added more filename pattern tokens. (#78)

### Changed

- Changed some i18n.

### Removed

- Removed v2 endpoint support.
- Removed Legacy tweetdeck support

### Fixed

- Fixed bug that ad-tweet would be open when enable auto-revealing nsfw. (#79)

## [4.1.4] - 2023-07-04

### Fixed

- Fix filename pattern `date` incorrect month issue.
- Fix CSP.

## [4.1.3] - 2023-07-02

### Changed

- Change default api version to `gql`. (#73)
- Change notification content.

### Fixed

- Fix modal checking.
- Fix download button bugs.

## [4.1.2] - 2023-07-01

### Fixed

- Fix notification failure.
- Fix the button style cannot be initialized in some situation.

## [4.1.1] - 2023-06-25

### Fixed

- Fix Content Security Policy.

## [4.1.0] - 2023-06-25

### Changed

- Change keyboard shorcut visual in options page.
- Improve issue tracking.
- Improve download record storage with IndexedDB (if supported).

### Fixed

- Improve functional path checking.
- Fix stats refresh issue in popup.
- Fix twitter graphQL api parsing.

## [4.0.1] - 2023-05-04

### Added

- Add `Ask where to save` in firefox version.
- Add TweetDeck (beta) compatiablity.

### Fixed

- Fix TweetDeck (legacy) bugs.
- Fix logic when the tweet is in photo mode.

## [4.0.0] - 2023-04-28

### Added

- Auto-reveal sensitive content feature.
- Add popup to toggle features.

### Changed

- Renew the options page.

### Fixed

- Prevent triggering download when the user is composing tweet.
- Fixed download button color in reply-restricted tweet.
- Fixed media checking in embed tweet.

[4.5.16]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.15...v4.5.16
[4.5.15]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.14...v4.5.15
[4.5.14]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.13...v4.5.14
[4.5.13]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.12...v4.5.13
[4.5.12]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.11...v4.5.12
[4.5.11]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.10...v4.5.11
[4.5.10]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.9...v4.5.10
[4.5.9]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.8...v4.5.9
[4.5.8]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.7...v4.5.8
[4.5.7]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.6...v4.5.7
[4.5.6]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.5...v4.5.6
[4.5.5]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.4...v4.5.5
[4.5.4]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.3...v4.5.4
[4.5.3]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.2...v4.5.3
[4.5.2]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.1...v4.5.2
[4.5.1]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.5.0...v4.5.1
[4.5.0]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.4.4...v4.5.0
[4.4.4]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.4.3...v4.4.4
[4.4.3]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.4.2...v4.4.3
[4.4.2]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.4.1...v4.4.2
[4.4.1]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.4.0...v4.4.1
[4.4.0]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.3.0...v4.4.0
[4.3.0]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.2.9...v4.3.0
[4.2.9]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.2.8...v4.2.9
[4.2.8]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.2.7...v4.2.8
[4.2.7]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.2.6...v4.2.7
[4.2.6]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.2.5...v4.2.6
[4.2.5]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.2.4...v4.2.5
[4.2.4]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.2.3...v4.2.4
[4.2.3]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.2.2...v4.2.3
[4.2.2]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.2.1...v4.2.2
[4.2.1]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.2.0...v4.2.1
[4.2.0]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.1.10...v4.2.0
[4.1.10]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.1.9...v4.1.10
[4.1.9]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.1.8...v4.1.9
[4.1.8]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.1.7...v4.1.8
[4.1.7]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.1.6...v4.1.7
[4.1.6]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.1.5...v4.1.6
[4.1.5]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.1.4...v4.1.5
[4.1.4]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.1.3...v4.1.4
[4.1.3]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.1.2...v4.1.3
[4.1.2]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.1.1...v4.1.2
[4.1.1]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.1.0...v4.1.1
[4.1.0]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.0.1...v4.1.0
[4.0.1]: https://github.com/EltonChou/TwitterMediaHarvest/compare/v4.0.0...v4.0.1
[4.0.0]: https://github.com/EltonChou/TwitterMediaHarvest/releases/tag/v4.0.0
