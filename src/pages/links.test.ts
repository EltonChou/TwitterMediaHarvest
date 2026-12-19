import { UtmContent, UtmMedium, UtmSource, withUtm } from './links'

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
