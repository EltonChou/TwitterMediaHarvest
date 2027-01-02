// SPDX-License-Identifier: MPL-2.0
import { MetadataBearer } from './types'

export class CommandResponseError extends Error {
  name = 'CommandResopnseError'

  constructor(
    message: string,
    metaData: MetadataBearer,
    options?: ErrorOptions
  ) {
    super(message + '\n' + JSON.stringify(metaData), options)
  }
}
