/**
 * @jest-environment jsdom
 */
// SPDX-License-Identifier: MPL-2.0
import { MockDownloadSettingsRepository } from '#mocks/repositories/downloadSettings'
import { MockWarningSettingsRepo } from '#mocks/repositories/warningSettings'
import IntegrationOptions from './IntegrationOptions'
import { queryByTestId, render } from '@testing-library/react'
import 'core-js/stable/structured-clone'
import React from 'react'

describe('unit test for IntegrationOptions component', () => {
  const downloadSettingsRepo = new MockDownloadSettingsRepository()
  const warningSettingsRepo = new MockWarningSettingsRepo()

  afterAll(() => Object.assign(global, { __BROWSER__: 'chrome' }))

  it.each(['chrome', 'edge', 'firefox'])('match %s snapshot', target => {
    Object.assign(global, { __BROWSER__: target })

    const { container, unmount } = render(
      <IntegrationOptions
        downloadSettingsRepo={downloadSettingsRepo}
        warningSettingsRepo={warningSettingsRepo}
      />
    )

    const aria2ExtLink = queryByTestId(container, 'aria2-ext-link')

    expect(container).toMatchSnapshot(target)
    if (target !== 'firefox') {
      expect(aria2ExtLink).toBeInTheDocument()
    } else {
      expect(aria2ExtLink).not.toBeInTheDocument()
    }

    unmount()
  })

  it.each(['chrome', 'edge'])(
    'tags aria2 explorer link as media-harvest traffic on %s',
    target => {
      Object.assign(global, { __BROWSER__: target })

      const { container, unmount } = render(
        <IntegrationOptions
          downloadSettingsRepo={downloadSettingsRepo}
          warningSettingsRepo={warningSettingsRepo}
        />
      )

      const href = queryByTestId(container, 'aria2-ext-link')?.getAttribute(
        'href'
      )
      expect(new URL(href!).search).toBe(
        '?utm_source=media-harvest&utm_medium=extension&utm_content=integration-link'
      )

      unmount()
    }
  )
})
