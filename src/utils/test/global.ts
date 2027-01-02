// SPDX-License-Identifier: MPL-2.0
export function setFirefox() {
  Object.assign(global, {
    __BROWSER__: 'firefox',
    __RELEASE_NAME__: 'test',
    __DEV__: false,
    __TEST__: true,
    __PROD__: false,
    __CHROME__: false,
    __FIREFOX__: true,
    __GECKO__: true,
    __EDGE__: false,
    __CHROMIUM__: false,
    __SAFARI__: false,
    __LOGGING__: false,
    __METRICS__: false,
  })
}

export function setChromium() {
  Object.assign(global, {
    __BROWSER__: 'chrome',
    __RELEASE_NAME__: 'test',
    __DEV__: false,
    __TEST__: true,
    __PROD__: false,
    __CHROME__: true,
    __FIREFOX__: false,
    __GECKO__: false,
    __EDGE__: false,
    __CHROMIUM__: true,
    __SAFARI__: false,
    __LOGGING__: false,
    __METRICS__: false,
  })
}
