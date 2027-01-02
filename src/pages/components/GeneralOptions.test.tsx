/**
 * @jest-environment jsdom
 */
// SPDX-License-Identifier: MPL-2.0
import { FilenameSetting } from '#domain/valueObjects/filenameSetting'
import AggregationToken from '#enums/AggregationToken'
import PatternToken from '#enums/patternToken'
import { MockDownloadSettingsRepository } from '#mocks/repositories/downloadSettings'
import { MockFilenameSettingRepository } from '#mocks/repositories/filenameSetting'
import { setChromium, setFirefox } from '#utils/test/global'
import { PatternTokenGroup, TokenPanel } from './GeneralOptions'
import GeneralOptions from './GeneralOptions'
import {
  act,
  fireEvent,
  getByRole,
  getByTestId,
  render,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import 'core-js/stable/structured-clone'
import React from 'react'

describe('unit test for TokenPanel component', () => {
  const mockToggle = jest.fn()
  const mockSort = jest.fn()

  afterEach(() => {
    jest.resetAllMocks()
  })

  it('can drag & drop sortable token', async () => {
    // TODO: Find a proper way to tet drag & drop

    const { container, unmount } = render(
      <TokenPanel
        handleTokenToggle={mockToggle}
        handleTokenSort={mockSort}
        pattern={[
          PatternToken.Account,
          PatternToken.AccountId,
          PatternToken.Hash,
        ]}
        previewFilename={'preview filename'}
        patternRecords={[
          {
            localizedName: 'account',
            testId: 'token-account',
            token: PatternToken.Account,
            group: PatternTokenGroup.TweetInfo,
          },
          {
            localizedName: 'account-id',
            testId: 'token-account-id',
            token: PatternToken.AccountId,
            group: PatternTokenGroup.TweetInfo,
          },
          {
            localizedName: 'hash',
            testId: 'token-hash',
            token: PatternToken.Hash,
            group: PatternTokenGroup.TweetInfo,
          },
        ]}
      />
    )

    expect(container).toMatchSnapshot()

    unmount()
  })

  it('can toggle token', async () => {
    const mockToggle = jest.fn()
    const mockSort = jest.fn()
    const { container, unmount } = render(
      <TokenPanel
        handleTokenToggle={mockToggle}
        handleTokenSort={mockSort}
        pattern={[
          PatternToken.Account,
          PatternToken.AccountId,
          PatternToken.Hash,
        ]}
        previewFilename={'preview filename'}
        patternRecords={[
          {
            localizedName: 'account',
            testId: 'token-account',
            token: PatternToken.Account,
            group: PatternTokenGroup.TweetInfo,
          },
          {
            localizedName: 'account-id',
            testId: 'token-account-id',
            token: PatternToken.AccountId,
            group: PatternTokenGroup.TweetInfo,
          },
          {
            localizedName: 'hash',
            testId: 'token-hash',
            token: PatternToken.Hash,
            group: PatternTokenGroup.TweetInfo,
          },
        ]}
      />
    )

    expect(container).toMatchSnapshot('before-toggle')

    act(() => {
      fireEvent.click(getByTestId(container, 'token-account'))
      fireEvent.click(getByTestId(container, 'token-account-id'))
      fireEvent.click(getByTestId(container, 'token-hash'))
    })

    expect(container).toMatchSnapshot('after-enable')

    act(() => {
      fireEvent.click(getByTestId(container, 'token-account'))
      fireEvent.click(getByTestId(container, 'token-account-id'))
      fireEvent.click(getByTestId(container, 'sortable-token-hash-close'))
    })

    expect(container).toMatchSnapshot('before-toggle')

    unmount()
  })

  it.each([
    {
      name: 'tweet info',
      group: PatternTokenGroup.TweetInfo,
      testId: 'token-account',
    },
    {
      name: 'tweet time',
      group: PatternTokenGroup.TweetTime,
      testId: 'token-tweet-date',
    },
    {
      name: 'download time',
      group: PatternTokenGroup.DownloadTime,
      testId: 'token-date',
    },
  ])('renders only its own tokens in $name group', ({ group, testId }) => {
    const { container, unmount } = render(
      <TokenPanel
        handleTokenToggle={mockToggle}
        handleTokenSort={mockSort}
        pattern={[]}
        previewFilename={'preview filename'}
        patternRecords={[
          {
            localizedName: 'date',
            testId: 'token-date',
            token: PatternToken.Date,
            group: PatternTokenGroup.DownloadTime,
          },
          {
            localizedName: 'tweet-date',
            testId: 'token-tweet-date',
            token: PatternToken.TweetDate,
            group: PatternTokenGroup.TweetTime,
          },
          {
            localizedName: 'account',
            testId: 'token-account',
            token: PatternToken.Account,
            group: PatternTokenGroup.TweetInfo,
          },
        ]}
      />
    )

    const tokens = container.querySelectorAll(
      `[aria-labelledby="pattern-token-group-${group}"] [data-testid]`
    )
    expect(Array.from(tokens, el => el.getAttribute('data-testid'))).toEqual([
      testId,
    ])

    unmount()
  })
})

describe('unit test for GeneralOptions component', () => {
  const mockFilenameSettingsRepo = new MockFilenameSettingRepository()
  const mockDownloadSettingsRepo = new MockDownloadSettingsRepository()

  afterEach(() => {
    jest.resetAllMocks()
    jest.restoreAllMocks()
  })

  it('can render properly', async () => {
    jest.spyOn(mockDownloadSettingsRepo, 'get').mockResolvedValue({
      aggressiveMode: false,
      askWhereToSave: true,
      enableAria2: false,
    })

    const { container, unmount } = render(
      <GeneralOptions
        filenameSettingsRepo={mockFilenameSettingsRepo}
        downloadSettingsRepo={mockDownloadSettingsRepo}
      />
    )

    await waitFor(() => expect(container).toMatchSnapshot())

    unmount()
  })

  describe.each([
    { browser: 'chrome', setBrowser: setChromium },
    { browser: 'firefox', setBrowser: setFirefox },
  ])('test user behavior in $browser', ({ setBrowser }) => {
    beforeEach(() => {
      setBrowser()
      jest.spyOn(mockDownloadSettingsRepo, 'get').mockResolvedValue({
        aggressiveMode: false,
        askWhereToSave: false,
        enableAria2: false,
      })
    })

    // Restore the jest.setup default.
    afterEach(setChromium)

    it('the form can be submitted or reset', async () => {
      const { container, unmount } = render(
        <GeneralOptions
          filenameSettingsRepo={mockFilenameSettingsRepo}
          downloadSettingsRepo={mockDownloadSettingsRepo}
        />
      )

      const mockDownloadSettingsSave = jest.spyOn(
        mockDownloadSettingsRepo,
        'save'
      )

      expect(container).toMatchSnapshot('default-form')

      const user = userEvent.setup({ delay: null })

      await user.clear(getByTestId(container, 'subDirectory-input'))
      await user.type(
        getByTestId(container, 'subDirectory-input'),
        'a-valid-dir'
      )
      await user.click(getByTestId(container, 'form-submit-button'))

      expect(container).toMatchSnapshot('submitted-form')
      await waitFor(() => {
        expect(mockDownloadSettingsSave).toHaveBeenCalledTimes(1)
      })

      await user.click(getByTestId(container, 'form-reset-button'))

      expect(container).toMatchSnapshot('default-form')

      unmount()
    })
  })

  it.each([
    {
      name: 'account to account ID',
      saved: AggregationToken.Account,
      selected: AggregationToken.AccountId,
    },
    {
      name: 'account ID to account',
      saved: AggregationToken.AccountId,
      selected: AggregationToken.Account,
    },
  ])(
    'can change the file group from $name and keep grouping enabled',
    async ({ saved, selected }) => {
      const filenameSettingsRepo = new MockFilenameSettingRepository()
      await filenameSettingsRepo.save(
        new FilenameSetting({
          ...filenameSettingsRepo.getDefault().mapBy(props => props),
          fileAggregation: true,
          groupBy: saved,
        })
      )
      jest.spyOn(mockDownloadSettingsRepo, 'get').mockResolvedValue({
        aggressiveMode: false,
        askWhereToSave: false,
        enableAria2: false,
      })

      const { container, unmount } = render(
        <GeneralOptions
          filenameSettingsRepo={filenameSettingsRepo}
          downloadSettingsRepo={mockDownloadSettingsRepo}
        />
      )
      const select = getByRole(container, 'combobox') as HTMLSelectElement

      await waitFor(() => expect(select.disabled).toBe(false))
      expect(select.value).toBe(saved)

      const user = userEvent.setup({ delay: null })
      await user.selectOptions(select, selected)

      expect(select.value).toBe(selected)
      expect(select.disabled).toBe(false)

      await user.click(getByTestId(container, 'form-submit-button'))

      await waitFor(async () => {
        const settings = await filenameSettingsRepo.get()
        expect(settings.mapBy(props => props)).toMatchObject({
          fileAggregation: true,
          groupBy: selected,
        })
      })

      unmount()
    }
  )
})
