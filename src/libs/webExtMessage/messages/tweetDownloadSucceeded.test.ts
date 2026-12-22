/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { DownloadTweetMediaMessage } from './downloadTweetMedia'
import {
  isTweetDownloadSucceededNotice,
  makeTweetDownloadSucceededNotice,
} from './tweetDownloadSucceeded'

it.each([
  {
    name: 'a succeeded notice',
    value: makeTweetDownloadSucceededNotice('123'),
    expected: true,
  },
  {
    name: 'a download ok reply',
    value: new DownloadTweetMediaMessage({
      tweetId: '123',
      screenName: 'alice',
    }).makeResponse(true),
    expected: false,
  },
  {
    name: 'a notice without tweetId',
    value: { action: 'tweet-download-succeeded', payload: {} },
    expected: false,
  },
  { name: 'null', value: null, expected: false },
])('recognizes $name: $expected', ({ value, expected }) => {
  expect(isTweetDownloadSucceededNotice(value)).toBe(expected)
})
