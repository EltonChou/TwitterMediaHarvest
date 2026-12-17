![TwitterMediaHarvest](./assets/open-graph.png)

[![Media Harvest : Twitter Media Downloader](https://img.shields.io/chrome-web-store/v/hpcgabhdlnapolkkjpejieegfpehfdok?color=00acee&style=for-the-badge)](https://chrome.google.com/webstore/detail/media-harvest-twitter-med/hpcgabhdlnapolkkjpejieegfpehfdok?utm_source=readme&utm_medium=docs&utm_content=badge)
[![Media Harvest : Twitter Media Downloader](https://img.shields.io/chrome-web-store/users/hpcgabhdlnapolkkjpejieegfpehfdok?style=for-the-badge&color=007bc2)](https://chrome.google.com/webstore/detail/media-harvest-twitter-med/hpcgabhdlnapolkkjpejieegfpehfdok?utm_source=readme&utm_medium=docs&utm_content=badge)
[![Chrome web store rating](https://img.shields.io/chrome-web-store/stars/hpcgabhdlnapolkkjpejieegfpehfdok?style=for-the-badge)](https://chrome.google.com/webstore/detail/media-harvest-twitter-med/hpcgabhdlnapolkkjpejieegfpehfdok?utm_source=readme&utm_medium=docs&utm_content=badge)

[![Edge add-on version](https://img.shields.io/badge/dynamic/json?label=edge%20add-on&prefix=v&query=%24.version&url=https%3A%2F%2Fmicrosoftedge.microsoft.com%2Faddons%2Fgetproductdetailsbycrxid%2Fmmijhjnobkeodfgoobnlmnpjllmlibkb&style=for-the-badge&color=00acee)](https://microsoftedge.microsoft.com/addons/detail/media-harvest-twitter-m/mmijhjnobkeodfgoobnlmnpjllmlibkb)
[![Edge add-on users](https://img.shields.io/badge/dynamic/json?label=users&query=%24.activeInstallCount&url=https%3A%2F%2Fmicrosoftedge.microsoft.com%2Faddons%2Fgetproductdetailsbycrxid%2Fmmijhjnobkeodfgoobnlmnpjllmlibkb&style=for-the-badge&color=007bc2)](https://microsoftedge.microsoft.com/addons/detail/media-harvest-twitter-m/mmijhjnobkeodfgoobnlmnpjllmlibkb)
[![Edge add-on rating](https://img.shields.io/badge/dynamic/json?label=rating&suffix=/5&query=%24.averageRating&url=https%3A%2F%2Fmicrosoftedge.microsoft.com%2Faddons%2Fgetproductdetailsbycrxid%2Fmmijhjnobkeodfgoobnlmnpjllmlibkb&style=for-the-badge&color=00ce36)](https://microsoftedge.microsoft.com/addons/detail/media-harvest-twitter-m/mmijhjnobkeodfgoobnlmnpjllmlibkb)

![GitHub Workflow Status](https://img.shields.io/github/actions/workflow/status/EltonChou/TwitterMediaHarvest/test.yml?branch=main&style=flat-square)

# Media Harvest

**Download images and videos from X (Twitter) with one click.**

No sign-in required. No third-party services. Works directly in your browser.

## Features

- One-click download of original-size images and videos
- Customize filename format for downloaded files
- Download history to track what you've saved
- Auto-reveal sensitive content (optional)
- Integrates with [Aria2 Explorer](https://chrome.google.com/webstore/detail/aria2-for-chrome/mpkodccbngfoacfalldjimigbofkhgjn?utm_source=media-harvest&utm_medium=docs&utm_content=integration-link) for advanced download management
- Does not rely on any third-party services

## Install

[![Chrome web store](assets/chrome-badge.jpg)](https://chrome.google.com/webstore/detail/media-harvest-twitter-med/hpcgabhdlnapolkkjpejieegfpehfdok?utm_source=readme&utm_medium=docs&utm_content=install-btn)

[![Microsoft store](assets/microsoft-badge.png)](https://microsoftedge.microsoft.com/addons/detail/media-harvest-twitter-m/mmijhjnobkeodfgoobnlmnpjllmlibkb)

[![Firefox self-signed addon](assets/firefox-badge.png)](https://github.com/EltonChou/TwitterMediaHarvest/releases/latest)

## Support the project

[![Support me on ko-fi](assets/ko-fi-badge.png)](https://ko-fi.com/eltonhy?utm_source=readme&utm_medium=docs&utm_content=support)

## Build from source

These steps build the signed Firefox version on Linux, macOS or Windows. They need Node.js 26 and Corepack (`npm install -g corepack`). Corepack provides the Yarn version set in `package.json`.

1. Get the `.env` file. The source archive sent to Mozilla already has it. In a clone of this repository, run `cp sample.env .env` instead. The output then has placeholder values.

2. Build the extension:

   ```sh
   corepack enable
   yarn install --immutable
   yarn build:tools
   yarn build:firefox:all:self-sign
   ```

The output is in `build/firefox-signed/`. The source maps (`*.map`) are not part of the published extension.

## Contributing

See [CONTRIBUTING.md](.github/CONTRIBUTING.md).

## License

- [LICENSE](LICENSE)

## Privacy Policy

- [PRIVACY POLICY](PRIVACY_POLICY.md)
