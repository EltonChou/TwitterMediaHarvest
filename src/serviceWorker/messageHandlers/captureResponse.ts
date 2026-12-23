/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { topicLogger } from '#libs/loggers'
import type { CaptureResponseMessage } from '#libs/webExtMessage'
import { CaptureResponseAndCache } from '../../applicationUseCases/captureResponseAndCache'
import type { InfraProvider } from '../../applicationUseCases/captureResponseAndCache'
import type { RouteHandler } from '../messageRouter'

const logger = topicLogger('captureResponseHandler')

const captureResponseHandler = (
  infra: InfraProvider
): RouteHandler<CaptureResponseMessage> => {
  const useCase = new CaptureResponseAndCache(infra)

  return async ({ payload: { body, type } }) => {
    const cacheError = await useCase.process({ body, type })
    if (cacheError && __DEV__) logger.warn('failed to cache', type, cacheError)
  }
}

export default captureResponseHandler
