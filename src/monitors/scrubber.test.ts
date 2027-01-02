// SPDX-License-Identifier: MPL-2.0
import { type ScrubRule, makeScrubber, scrub } from './scrubber'

describe('makeScrubber', () => {
  const rules: ScrubRule[] = [
    { name: 'cat', pattern: /cat/g, replacement: 'dog' },
    { name: 'dog', pattern: /dog/g, replacement: 'fox' },
  ]

  it('should apply every rule in order', () => {
    expect(makeScrubber(rules)({ message: 'cat and dog' })).toEqual({
      message: 'fox and fox',
    })
  })

  it('should drop the payload when a rule breaks the JSON', () => {
    const breaking: ScrubRule = {
      name: 'break',
      pattern: /}$/,
      replacement: '',
    }
    expect(makeScrubber([breaking])({ message: 'secret' })).toBeNull()
  })
})

describe('scrub rules', () => {
  const leakedAwsCredential =
    'Invalid call to browser.storage.sync.set(). Failed to insert value ' +
    '{"identityId":"ap-northeast-1:id","accessKeyId":"ASIAEXAMPLE",' +
    '"secretAccessKey":"hZWh+X/pW=","sessionToken":"IQoJb3Jp+Z2/luX=",' +
    '"expiration":1700000000000} for key awsCredential.'

  const scrubbedAwsCredential =
    'Invalid call to browser.storage.sync.set(). Failed to insert value ' +
    '{"identityId":"ap-northeast-1:id","accessKeyId":"[Filtered]",' +
    '"secretAccessKey":"[Filtered]","sessionToken":"[Filtered]",' +
    '"expiration":1700000000000} for key awsCredential.'

  it.each([
    {
      name: 'AWS credentials in exception value',
      event: { exception: { values: [{ value: leakedAwsCredential }] } },
      expected: { exception: { values: [{ value: scrubbedAwsCredential }] } },
    },
    {
      name: 'AWS credentials in message',
      event: { message: leakedAwsCredential },
      expected: { message: scrubbedAwsCredential },
    },
    {
      name: 'AWS credentials in breadcrumb message',
      event: { breadcrumbs: [{ message: leakedAwsCredential }] },
      expected: { breadcrumbs: [{ message: scrubbedAwsCredential }] },
    },
    {
      name: 'AWS credentials as object in extra',
      event: {
        extra: { credential: { secretAccessKey: 'abc', sessionToken: 'def' } },
      },
      expected: {
        extra: {
          credential: {
            secretAccessKey: '[Filtered]',
            sessionToken: '[Filtered]',
          },
        },
      },
    },
    {
      name: 'nothing sensitive',
      event: { message: 'Failed to cache some tweet response' },
      expected: { message: 'Failed to cache some tweet response' },
    },
  ])('should scrub $name', ({ event, expected }) => {
    expect(scrub(event)).toEqual(expected)
  })
})
