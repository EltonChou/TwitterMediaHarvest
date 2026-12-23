/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { MessageDefinition } from '../defineMessage'
import { Aria2DownloadMessage } from './aria2Download'
import { CaptureResponseMessage, ResponseType } from './captureResponse'
import {
  DownloadMediaMessage,
  TweetDownloadAcceptedMessage,
  TweetDownloadFailedMessage,
  TweetDownloadSucceededMessage,
} from './download'
import {
  CheckDownloadHistoryMessage,
  DownloadHistoryCheckedMessage,
} from './downloadHistory'
import {
  RequestTransactionIdMessage,
  TransactionIdGeneratedMessage,
} from './transactionId'

type Row = {
  name: string
  definition: MessageDefinition<string, LiteralObject>
  payload: LiteralObject
  invalidPayload: LiteralObject
}

const rows: Row[] = [
  {
    name: 'download media',
    definition: DownloadMediaMessage,
    payload: { tweetId: '1', screenName: 'alice' },
    invalidPayload: { tweetId: '1' },
  },
  {
    name: 'tweet download accepted',
    definition: TweetDownloadAcceptedMessage,
    payload: { tweetId: '1' },
    invalidPayload: {},
  },
  {
    name: 'tweet download failed',
    definition: TweetDownloadFailedMessage,
    payload: { tweetId: '1', reason: '' },
    invalidPayload: { tweetId: '1' },
  },
  {
    name: 'tweet download succeeded',
    definition: TweetDownloadSucceededMessage,
    payload: { tweetId: '1' },
    invalidPayload: { tweetId: 1 },
  },
  {
    name: 'check download history',
    definition: CheckDownloadHistoryMessage,
    payload: { tweetId: '1' },
    invalidPayload: {},
  },
  {
    name: 'download history checked',
    definition: DownloadHistoryCheckedMessage,
    payload: { tweetId: '1', isExist: false },
    invalidPayload: { tweetId: '1' },
  },
  {
    name: 'capture response',
    definition: CaptureResponseMessage,
    payload: { type: ResponseType.TweetDetail, body: '{}' },
    invalidPayload: { type: ResponseType.Unknown, body: '{}' },
  },
  {
    name: 'request transaction id',
    definition: RequestTransactionIdMessage,
    payload: { path: '/i/api', method: 'GET' },
    invalidPayload: { path: '/i/api' },
  },
  {
    name: 'transaction id generated',
    definition: TransactionIdGeneratedMessage,
    payload: { path: '/i/api', method: 'GET', transactionId: 'tx' },
    invalidPayload: { path: '/i/api', method: 'GET' },
  },
  {
    name: 'aria2 download',
    definition: Aria2DownloadMessage,
    payload: { url: 'https://x.com', filename: 'a.jpg', referrer: 'r' },
    invalidPayload: { url: 'https://x.com', filename: 'a.jpg' },
  },
]

it.each(rows)(
  '$name accepts the JSON of a message it made',
  ({ definition, payload }) => {
    const json: unknown = JSON.parse(JSON.stringify(definition.make(payload)))

    expect(definition.validate(json).value).toEqual({
      action: definition.action,
      payload,
    })
  }
)

it.each(rows)(
  '$name rejects an invalid payload',
  ({ definition, invalidPayload }) => {
    const { error } = definition.validate({
      action: definition.action,
      payload: invalidPayload,
    })

    expect(error).toBeInstanceOf(Error)
  }
)

it('gives every message its own action', () => {
  const actions = rows.map(({ definition }) => definition.action)

  expect(new Set(actions).size).toBe(actions.length)
})
