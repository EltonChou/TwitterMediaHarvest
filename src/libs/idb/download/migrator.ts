/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { createMigrator } from '../migration'
import { DBName } from '../registry'
import type { DownloadDBSchema, DownloadDBVersion } from './schema'

// ponytail: own module so migrations don't import db.ts (circular import)
export const { migration, upgrade } = createMigrator<
  DownloadDBSchema,
  DownloadDBVersion
>(DBName.Download)
