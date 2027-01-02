// SPDX-License-Identifier: MPL-2.0
import { DomainEvent } from './base'

export class FilenameOverwrittenNotificationIgnoreButtonClicked extends DomainEvent {
  constructor() {
    super('notification:filenameOverwritten:ignoreButton:clicked')
  }
}
