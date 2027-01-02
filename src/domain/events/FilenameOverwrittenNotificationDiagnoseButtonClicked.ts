// SPDX-License-Identifier: MPL-2.0
import { DomainEvent } from './base'

export class FilenameOverwrittenNotificationDiagnoseButtonClicked extends DomainEvent {
  constructor() {
    super('notification:filenameOverwritten:diagnoseButton:clicked')
  }
}
