/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { getFullVersion } from '#utils/runtime'
import Browser from 'webextension-polyfill'

const getStoreLink = () => {
  switch (__BROWSER__) {
    case 'firefox':
      return 'https://addons.mozilla.org/firefox/addon/media-harvest/'

    case 'edge':
      return 'https://microsoftedge.microsoft.com/addons/detail/mmijhjnobkeodfgoobnlmnpjllmlibkb'

    default:
      return 'https://chrome.google.com/webstore/detail/hpcgabhdlnapolkkjpejieegfpehfdok'
  }
}

const getAria2ExplorerLink = () => {
  switch (__BROWSER__) {
    case 'edge':
      return 'https://microsoftedge.microsoft.com/addons/detail/jjfgljkjddpcpfapejfkelkbjbehagbh'

    default:
      return 'https://chrome.google.com/webstore/detail/mpkodccbngfoacfalldjimigbofkhgjn'
  }
}

export const enum UtmSource {
  Popup = 'popup',
  Options = 'options',
  /** For third-party destinations: tells them the traffic came from us. */
  MediaHarvest = 'media-harvest',
}

export const enum UtmMedium {
  Extension = 'extension',
}

export const enum UtmContent {
  RateButton = 'rate-btn',
  SupportButton = 'support-btn',
  IntegrationLink = 'integration-link',
}

export interface UtmParams {
  source: UtmSource
  /** @default UtmMedium.Extension */
  medium?: UtmMedium
  content: UtmContent
}

/** Tag owned destinations (store, Ko-fi) for GA attribution; extension pages send no useful referrer. */
export const withUtm = (
  url: string,
  { source, medium = UtmMedium.Extension, content }: UtmParams
) => {
  const u = new URL(url)
  u.searchParams.set('utm_source', source)
  u.searchParams.set('utm_medium', medium)
  u.searchParams.set('utm_content', content)
  return u.href
}

/** Field ids of `.github/ISSUE_TEMPLATE/bug_report.yml`. */
export const enum IssueField {
  ExtensionVersion = 'extension-version',
  Browser = 'browser',
  Os = 'os',
}

export interface IssueEnv {
  extensionVersion: string
  browser?: string
  os?: string
}

/** Prefill the bug report issue form; GitHub fills a field from the query param named by its id. */
export const makeIssueReportUrl = ({
  extensionVersion,
  browser,
  os,
}: IssueEnv) => {
  const u = new URL(
    'https://github.com/EltonChou/TwitterMediaHarvest/issues/new'
  )
  u.searchParams.set('template', 'bug_report.yml')
  for (const [field, value] of [
    [IssueField.ExtensionVersion, extensionVersion],
    [IssueField.Browser, browser],
    [IssueField.Os, os],
  ] as const) {
    if (value) u.searchParams.set(field, value)
  }
  return u.href
}

export const parseChromiumBrowser = (userAgent: string) => {
  const edge = /Edg\/([\d.]+)/.exec(userAgent)
  if (edge) return `Edge ${edge[1]}`
  const chrome = /Chrome\/([\d.]+)/.exec(userAgent)
  if (chrome) return `Chrome ${chrome[1]}`
}

export const collectIssueEnv = async (): Promise<IssueEnv> => {
  const [platform, browser] = await Promise.all([
    Browser.runtime.getPlatformInfo(),
    __BROWSER__ === 'firefox'
      ? Browser.runtime
          .getBrowserInfo()
          .then(({ name, version }) => `${name} ${version}`)
      : parseChromiumBrowser(navigator.userAgent),
  ])

  return {
    extensionVersion: getFullVersion(),
    browser,
    os: `${platform.os} ${platform.arch}`,
  }
}

const Links = {
  github: 'https://github.com/EltonChou/TwitterMediaHarvest',
  koFi: 'https://ko-fi.com/eltonhy',
  knownIssues:
    'https://github.com/EltonChou/TwitterMediaHarvest/issues?q=is%3Aissue+is%3Aopen+label%3Abug',
  issues: makeIssueReportUrl({ extensionVersion: getFullVersion() }),
  store: getStoreLink(),
  aria2Explorer: getAria2ExplorerLink(),
  changelog:
    'https://github.com/EltonChou/TwitterMediaHarvest/blob/main/CHANGELOG.md#' +
    Browser.runtime.getManifest().version,
  privacy:
    'https://github.com/EltonChou/TwitterMediaHarvest/blob/main/PRIVACY_POLICY.md',
  website: 'https://github.com/EltonChou/TwitterMediaHarvest',
}

export default Links
