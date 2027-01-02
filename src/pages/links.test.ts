/**
 * @jest-environment jsdom
 */
// SPDX-License-Identifier: MPL-2.0
import {
  UtmContent,
  UtmMedium,
  UtmSource,
  collectIssueEnv,
  makeIssueReportUrl,
  parseChromiumBrowser,
  withUtm,
} from './links'
import Browser from 'webextension-polyfill'

describe('withUtm', () => {
  it.each([
    {
      name: 'url without query',
      url: 'https://ko-fi.com/eltonhy',
      medium: UtmMedium.Extension,
      expected:
        'https://ko-fi.com/eltonhy?utm_source=popup&utm_medium=extension&utm_content=support-btn',
    },
    {
      name: 'url with existing query',
      url: 'https://foo.bar/a?x=1',
      medium: UtmMedium.Extension,
      expected:
        'https://foo.bar/a?x=1&utm_source=popup&utm_medium=extension&utm_content=support-btn',
    },
    {
      name: 'url with hash',
      url: 'https://foo.bar/a#v1',
      medium: UtmMedium.Extension,
      expected:
        'https://foo.bar/a?utm_source=popup&utm_medium=extension&utm_content=support-btn#v1',
    },
    {
      name: 'omitted medium (defaults to extension)',
      url: 'https://ko-fi.com/eltonhy',
      medium: undefined,
      expected:
        'https://ko-fi.com/eltonhy?utm_source=popup&utm_medium=extension&utm_content=support-btn',
    },
  ])('appends utm params to $name', ({ url, medium, expected }) => {
    expect(
      withUtm(url, {
        source: UtmSource.Popup,
        medium,
        content: UtmContent.SupportButton,
      })
    ).toBe(expected)
  })
})

describe('makeIssueReportUrl', () => {
  it.each([
    {
      name: 'missing version',
      env: { extensionVersion: '' },
      expected:
        'https://github.com/EltonChou/TwitterMediaHarvest/issues/new?template=bug_report.yml',
    },
    {
      name: 'version only',
      env: { extensionVersion: '4.5.15' },
      expected:
        'https://github.com/EltonChou/TwitterMediaHarvest/issues/new?template=bug_report.yml&extension-version=4.5.15',
    },
    {
      name: 'full environment',
      env: {
        extensionVersion: '4.5.15',
        browser: 'Chrome 131.0.0.0',
        os: 'win x86-64',
      },
      expected:
        'https://github.com/EltonChou/TwitterMediaHarvest/issues/new?template=bug_report.yml&extension-version=4.5.15&browser=Chrome+131.0.0.0&os=win+x86-64',
    },
  ])('builds issue form url with $name', ({ env, expected }) => {
    expect(makeIssueReportUrl(env)).toBe(expected)
  })
})

describe('parseChromiumBrowser', () => {
  it.each([
    {
      name: 'chrome',
      ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      expected: 'Chrome 131.0.0.0',
    },
    {
      name: 'edge',
      ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.86',
      expected: 'Edge 131.0.2903.86',
    },
    {
      name: 'unknown',
      ua: 'curl/8.0',
      expected: undefined,
    },
  ])('detects $name', ({ ua, expected }) => {
    expect(parseChromiumBrowser(ua)).toBe(expected)
  })
})

describe('collectIssueEnv', () => {
  beforeEach(() => {
    Object.assign(Browser.runtime, {
      getPlatformInfo: jest
        .fn()
        .mockResolvedValue({ os: 'win', arch: 'x86-64' }),
      getBrowserInfo: jest
        .fn()
        .mockResolvedValue({ name: 'Firefox', version: '133.0' }),
    })
    jest.spyOn(Browser.runtime, 'getManifest').mockReturnValue({
      version: '4.5.15',
    } as Browser.Manifest.WebExtensionManifest)
  })

  afterAll(() => Object.assign(global, { __BROWSER__: 'chrome' }))

  it.each([
    {
      target: 'chrome',
      ua: 'Mozilla/5.0 AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
      browser: 'Chrome 131.0.0.0',
    },
    {
      target: 'edge',
      ua: 'Mozilla/5.0 AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.86',
      browser: 'Edge 131.0.2903.86',
    },
    {
      target: 'firefox',
      ua: 'Mozilla/5.0 (Windows NT 10.0; rv:133.0) Gecko/20100101 Firefox/133.0',
      browser: 'Firefox 133.0',
    },
  ])('collects environment on $target', async ({ target, ua, browser }) => {
    Object.assign(global, { __BROWSER__: target })
    jest.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua)

    await expect(collectIssueEnv()).resolves.toEqual({
      extensionVersion: '4.5.15',
      browser,
      os: 'win x86-64',
    })
  })
})
