/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { type DBName, getDBversion } from './registry'
import { deleteDB, openDB } from 'idb'
import type {
  DBSchema,
  IDBPTransaction,
  OpenDBCallbacks,
  StoreNames,
} from 'idb'

export type CompleteTx = () => Promise<void>
export type AbortTx = () => Promise<void>

export interface TransactionContext<Tx> {
  tx: Tx
  completeTx: CompleteTx
  abortTx: AbortTx
}

interface TransactionCallbacks {
  quotaExceeded?: () => Promise<void> | VoidFunction
}

export type IDBVersion = number

export abstract class BaseIDB<Schema extends DBSchema> {
  abstract readonly databaseName: DBName

  protected version: IDBVersion | undefined
  protected callbacks: OpenDBCallbacks<Schema>
  protected transactionCallbacks: TransactionCallbacks

  constructor() {
    this.callbacks = {}
    this.transactionCallbacks = {}
  }

  /** Wraps a callback to log its invocation in development builds. */
  protected withDevLog<Args extends unknown[], R>(
    event: string,
    handler: (...args: Args) => R
  ): (...args: Args) => R {
    if (!__DEV__) return handler

    return (...args: Args): R => {
      console.debug(`[MH:IDB] ${this.databaseName} ${event}`, ...args)
      return handler(...args)
    }
  }

  /** @see {@link OpenDBCallbacks} */
  onUpgrade(handler: NonNullable<OpenDBCallbacks<Schema>['upgrade']>) {
    this.callbacks.upgrade = this.withDevLog('upgrade', handler)
    return this
  }

  /** @see {@link OpenDBCallbacks} */
  onBlocked(handler: NonNullable<OpenDBCallbacks<Schema>['blocked']>) {
    this.callbacks.blocked = this.withDevLog('blocked', handler)
    return this
  }

  /** @see {@link OpenDBCallbacks} */
  onBlocking(handler: NonNullable<OpenDBCallbacks<Schema>['blocking']>) {
    this.callbacks.blocking = this.withDevLog('blocking', handler)
    return this
  }

  /** @see {@link OpenDBCallbacks} */
  onTerminated(handler: NonNullable<OpenDBCallbacks<Schema>['terminated']>) {
    this.callbacks.terminated = this.withDevLog('terminated', handler)
    return this
  }

  onQuotaExceeded(handler: () => Promise<void> | VoidFunction) {
    this.transactionCallbacks.quotaExceeded = this.withDevLog(
      'quotaExceeded',
      handler
    )
  }

  async connect() {
    if (this.version === undefined) {
      const version = getDBversion(this.databaseName)
      if (version === undefined)
        throw new Error(`Cannot find specified database: ${this.databaseName}`)
      this.version = version
    }

    return await openDB<Schema>(this.databaseName, this.version, this.callbacks)
  }

  async delete() {
    return await deleteDB(this.databaseName)
  }

  prepareTransaction<
    Name extends StoreNames<Schema>,
    Mode extends IDBTransactionMode = 'readonly',
  >(
    storeNames: ArrayLike<Name>,
    mode: Mode,
    options?: IDBTransactionOptions
  ): Promise<TransactionContext<IDBPTransaction<Schema, ArrayLike<Name>, Mode>>>
  prepareTransaction<
    Name extends StoreNames<Schema>,
    Mode extends IDBTransactionMode = 'readonly',
  >(
    storeNames: Name,
    mode: Mode,
    options?: IDBTransactionOptions
  ): Promise<TransactionContext<IDBPTransaction<Schema, [Name], Mode>>>
  async prepareTransaction<Name extends StoreNames<Schema>>(
    storeNames: Name,
    mode: IDBTransactionMode = 'readonly',
    options?: IDBTransactionOptions
  ) {
    const client = await this.connect()
    const tx = client.transaction(storeNames, mode, options)

    /**
     * @see {@link https://web.dev/articles/storage-for-the-web#indexeddb}
     * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/error}
     **/
    const quotaExceededListener: ListenerOf<IDBTransaction> = async () => {
      if (tx.error?.name === 'QuotaExceededError') {
        const cb = this.transactionCallbacks?.quotaExceeded
        if (cb) await cb()
      }
    }

    tx.addEventListener('abort', quotaExceededListener)

    return Object.freeze({
      tx,
      completeTx: async () => {
        try {
          await tx.done
        } finally {
          client.close()
        }
      },
      abortTx: async () => {
        try {
          tx.abort()
        } finally {
          client.close()
        }
      },
    })
  }
}

export const isSupportedIDB = () => {
  return (
    typeof window?.indexedDB !== 'undefined' || typeof indexedDB !== 'undefined'
  )
}

export function* versionRange(
  oldVersion: IDBVersion,
  newVersion: IDBVersion | null
) {
  if (newVersion !== null) {
    for (let i = oldVersion + 1; i <= newVersion; i++) {
      yield i
    }
  } else {
    yield oldVersion
  }
}
