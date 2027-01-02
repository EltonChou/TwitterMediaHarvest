// SPDX-License-Identifier: MPL-2.0
import { createMigrator } from '../migration'
import { DBName } from '../registry'
import type { DownloadDBSchema, DownloadDBVersion } from './schema'

// ponytail: own module so migrations don't import db.ts (circular import)
export const { migration, upgrade } = createMigrator<
  DownloadDBSchema,
  DownloadDBVersion
>(DBName.Download)
