/**
 * @jest-environment jsdom
 */
// SPDX-License-Identifier: MPL-2.0
import useIssueReportUrl from './useIssueReportUrl'
import { renderHook, waitFor } from '@testing-library/react'
import { runtime } from 'webextension-polyfill'

describe('useIssueReportUrl', () => {
  it.each([
    {
      name: 'prefilled url when environment is collected',
      getPlatformInfo: jest
        .fn()
        .mockResolvedValue({ os: 'linux', arch: 'x86-64' }),
      expected: new RegExp('&browser=.+&os=linux\\+x86-64$'),
    },
    {
      name: 'fallback url when platform info fails',
      getPlatformInfo: jest.fn().mockRejectedValue(new Error('nope')),
      expected: /\?template=bug_report\.yml$/,
    },
  ])('returns $name', async ({ getPlatformInfo, expected }) => {
    jest
      .spyOn(navigator, 'userAgent', 'get')
      .mockReturnValue('Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36')
    Object.assign(runtime, { getPlatformInfo })

    const { result } = renderHook(() => useIssueReportUrl())

    await waitFor(() => expect(getPlatformInfo).toHaveBeenCalled())
    await waitFor(() => expect(result.current).toMatch(expected))
  })
})
