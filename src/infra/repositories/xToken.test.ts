// SPDX-License-Identifier: MPL-2.0
import { TwitterToken } from '#domain/valueObjects/twitterToken'
import { setChromium, setFirefox } from '#utils/test/global'
import { XTokenRepo } from './xToken'
import { type Cookies, cookies } from 'webextension-polyfill'

jest.mock('webextension-polyfill', () => ({
  cookies: { get: jest.fn(), getAll: jest.fn() },
}))

const makeCookie = (value: string, firstPartyDomain = '') =>
  ({ name: 'ct0', value, firstPartyDomain }) as Cookies.Cookie

describe('XTokenRepo.getByName', () => {
  const get = jest.mocked(cookies.get)
  const getAll = jest.mocked(cookies.getAll)

  beforeEach(() => jest.resetAllMocks())
  // setFirefox() overrides build flags globally; restore the jest.setup default.
  afterEach(setChromium)

  describe.each([
    { browser: 'Chromium', setBrowser: setChromium, method: get },
    { browser: 'Firefox', setBrowser: setFirefox, method: getAll },
  ])('in $browser when reading fails', ({ setBrowser, method }) => {
    beforeEach(setBrowser)

    it('returns no token instead of throwing', async () => {
      method.mockRejectedValue(
        new Error('No host permissions for cookies at url: "https://x.com/".')
      )

      await expect(new XTokenRepo().getByName('ct0')).resolves.toBeUndefined()
    })
  })

  describe('in Chromium', () => {
    beforeEach(setChromium)

    it('reads the cookie without firstPartyDomain', async () => {
      get.mockResolvedValue(makeCookie('token'))

      await expect(new XTokenRepo().getByName('ct0')).resolves.toEqual(
        new TwitterToken({ name: 'ct0', value: 'token' })
      )
      expect(get).toHaveBeenCalledWith({ url: 'https://x.com', name: 'ct0' })
      expect(getAll).not.toHaveBeenCalled()
    })
  })

  describe('in Firefox', () => {
    beforeEach(setFirefox)

    it('reads cookies of any first-party domain', async () => {
      getAll.mockResolvedValue([])

      await new XTokenRepo().getByName('ct0')

      expect(getAll).toHaveBeenCalledWith({
        url: 'https://x.com',
        name: 'ct0',
        firstPartyDomain: null,
      })
      expect(get).not.toHaveBeenCalled()
    })

    it.each([
      { name: 'no cookie', cookies: [], expected: undefined },
      {
        name: 'isolation off',
        cookies: [makeCookie('token')],
        expected: 'token',
      },
      {
        name: 'isolation on, x.com cookie preferred over embedded ones',
        cookies: [
          makeCookie('embedded', 'example.com'),
          makeCookie('token', 'x.com'),
        ],
        expected: 'token',
      },
    ])('returns the right token with $name', async ({ cookies, expected }) => {
      getAll.mockResolvedValue(cookies)

      await expect(new XTokenRepo().getByName('ct0')).resolves.toEqual(
        expected && new TwitterToken({ name: 'ct0', value: expected })
      )
    })
  })
})
