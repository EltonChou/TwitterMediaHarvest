/**
 * @jest-environment jsdom
 */
// SPDX-License-Identifier: MPL-2.0
import { MockFeatureSettingsRepository } from '#mocks/repositories/fetureSettings'
import { MockUsageStatisticsRepository } from '#mocks/repositories/usageStatistics'
import Links, { UtmContent, UtmSource, withUtm } from '#pages/links'
import { CHANGE_CRITERIAS } from '#pages/stores/StatsStore'
import Popup from './Popup'
import { faker } from '@faker-js/faker'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import 'core-js/stable/structured-clone'
import React from 'react'
import { runtime, storage, tabs } from 'webextension-polyfill'

describe('unit test for Popup app component', () => {
  const mockFeatureSettingsRepo = new MockFeatureSettingsRepository()
  const mockUsageStatsRepo = new MockUsageStatisticsRepository()

  const storageChangeListeners: CallableFunction[] = []
  jest.spyOn(storage.onChanged, 'addListener').mockImplementation(listener => {
    storageChangeListeners.push(listener)
  })

  afterAll(() => {
    jest.resetAllMocks()
    jest.restoreAllMocks()
  })

  it('can render properly', async () => {
    const { container, unmount } = render(
      <Popup
        featureSettingsRepo={mockFeatureSettingsRepo}
        usageStatisticsRepo={mockUsageStatsRepo}
      />
    )

    expect(container).toMatchSnapshot()

    // Check navbar
    const user = userEvent.setup({ delay: null })
    await user.click(screen.getByTestId('navbar-options'))
    expect(runtime.openOptionsPage).toHaveBeenCalled()

    // Check reaction link.
    expect(screen.getByTestId('reaction-rate')).toHaveAttribute(
      'href',
      withUtm(Links.store, {
        source: UtmSource.Popup,
        content: UtmContent.RateButton,
      })
    )
    expect(screen.getByTestId('reaction-report')).toHaveAttribute(
      'href',
      Links.knownIssues
    )

    // Check footbar action
    const footerActionChangelog = screen.getByTestId('footer-action-changelog')
    await act(async () => {
      await user.hover(footerActionChangelog)
      await user.click(footerActionChangelog)
    })
    expect(tabs.create).toHaveBeenLastCalledWith({
      active: true,
      url: Links.changelog,
    })
    expect(screen.getByTestId('footer-info')).toHaveTextContent(
      new RegExp('changelog', 'i')
    )

    const footerActionKofi = screen.getByTestId('footer-action-kofi')
    await act(async () => {
      await user.hover(footerActionKofi)
      await user.click(footerActionKofi)
    })
    expect(tabs.create).toHaveBeenLastCalledWith({
      active: true,
      url: withUtm(Links.koFi, {
        source: UtmSource.Popup,
        content: UtmContent.SupportButton,
      }),
    })
    expect(screen.getByTestId('footer-info')).toHaveTextContent(
      new RegExp('coffee', 'i')
    )

    const footerActionGithub = screen.getByTestId('footer-action-github')
    await act(async () => {
      await user.hover(footerActionGithub)
      await user.click(footerActionGithub)
    })

    expect(tabs.create).toHaveBeenLastCalledWith({
      active: true,
      url: Links.github,
    })
    expect(screen.getByTestId('footer-info')).toHaveTextContent(
      new RegExp('github', 'i')
    )

    await act(async () => {
      storageChangeListeners.forEach(listener =>
        listener(
          {
            [faker.helpers.arrayElement([...CHANGE_CRITERIAS])]: {
              newValue: 1,
              oldValue: 0,
            },
          },
          'local'
        )
      )
    })

    unmount()

    expect(storage.onChanged.removeListener).toHaveBeenCalled()
  })
})
