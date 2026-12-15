/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { isProduction } from '#helpers/env'
import type { InitializationOptions, MontiorUser } from '#monitor'
import { sample } from './sampler'
import { scrub } from './scrubber'
import {
  init as SentryInit,
  captureConsoleIntegration,
  consoleLoggingIntegration,
  defaultStackParser,
  makeFetchTransport,
  setUser as setSentryUser,
} from '@sentry/browser'

export const init = (options?: InitializationOptions) => {
  const integrations = [
    captureConsoleIntegration({ levels: ['error'], handled: true }),
    ...(__LOGGING__ ? [consoleLoggingIntegration({ levels: ['error'] })] : []),
  ]

  SentryInit({
    dsn: process.env.SENTRY_DSN,
    skipBrowserExtensionCheck: true,
    debug: !isProduction,
    tracesSampleRate: isProduction ? 0.5 : 0.8,
    environment: process.env.NODE_ENV,
    release: __RELEASE_NAME__,
    ignoreErrors: [
      'Failed to fetch',
      'network error',
      'Download canceled by the user',
      'intermediate value',
      'The browser is shutting down',
      'USER_CANCELED',
    ],
    beforeSend: event => sample(event) && scrub(event),
    // console.error also ships as a log when __LOGGING__ is on.
    beforeSendLog: scrub,
    integrations: integrations,
    transport: makeFetchTransport,
    stackParser: defaultStackParser,
    attachStacktrace: true,
    sendClientReports: true,
  })

  const userProvider = options?.providers?.user
  if (userProvider) {
    userProvider().then(user => {
      if (user) setSentryUser({ ...user })
    })
  }
}

export const setUser = (user: MontiorUser) =>
  setSentryUser({ client_id: user.clientId })
