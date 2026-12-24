/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { IDownloadHistoryRepository } from '#domain/repositories/downloadHistory'
import type { IPortableDownloadHistoryRepository } from '#domain/repositories/portableDownloadHistory'
import {
  V5JsonSchema,
  V5PortableHistory,
} from '#domain/valueObjects/portableDownloadHistory'
import { V5PortableDownloadHistoryItemProps } from '#domain/valueObjects/portableDownloadHistoryItem'
import MediaType from '#enums/mediaType'
import { ensureError } from '#utils/error'
import { toErrorResult, toSuccessResult } from '#utils/result'
import type { ObjectUrl } from '#utils/url'
import type {
  DownloadHistoryInfo,
  Query,
} from '../../applicationUseCases/searchDownloadHistory'
import { SearchDownloadHistoryUseCase } from '../../applicationUseCases/searchDownloadHistory'
import { v5PortableDownloadHistoryToDownloadHistories } from '../../mappers/portableDownloadHistory'
import Joi from 'joi'
import { useCallback, useEffect, useRef, useState } from 'react'
import semver from 'semver'

export type DownloadHistoryItem = DownloadHistoryInfo
export class PortableHistoryFormatError extends Error {}

interface WithCallbacks {
  cbs: Callback[]
}

export type DownloadHistoryHook = {
  info: {
    isLoaded: boolean
    isImporting: boolean
    hasNextPage: boolean
    hasPrevPage: boolean
    total: number
    totalPages: number
    currentPage: number
  }
  handler: {
    search: (query: SearchQuery, option?: WithCallbacks) => void
    refresh: (option?: WithCallbacks) => void
    import: (
      data: ArrayBuffer | string
    ) => Promise<UnsafeTask<PortableHistoryFormatError>>
    /**
     * @returns Object url of history file
     */
    export: () => Promise<Result<ObjectUrl>>
    clear: () => Promise<UnsafeTask>
    deleteItemById: (id: string) => Promise<UnsafeTask>
  }
  items: DownloadHistoryInfo[]
  pageHandler: {
    setItemPerPage: (count: number, options?: WithCallbacks) => void
    nextPage: (option?: WithCallbacks) => void
    prevPage: (option?: WithCallbacks) => void
    specifyPage: (page: number, option?: WithCallbacks) => void
  }
}

type Callback = () => void

type PageInfo = {
  total: number
  prev: number | null
  current: number
  next: number | null
}

export type SearchQuery = Pick<Query, 'filter' | 'hashtags'>
const DEFAULT_QUERY = Object.freeze<SearchQuery>({
  filter: { mediaType: '*', userName: '*' },
  hashtags: [],
})

type UseDownloadHistoryProps = {
  initItemPerPage: number
  searchDownloadHistoryUseCase: SearchDownloadHistoryUseCase
  portableDownloadHistoryRepo: IPortableDownloadHistoryRepository
  downloadHistoryRepo: IDownloadHistoryRepository
}

const useDownloadHistory = ({
  searchDownloadHistoryUseCase,
  initItemPerPage,
  portableDownloadHistoryRepo,
  downloadHistoryRepo,
}: UseDownloadHistoryProps): DownloadHistoryHook => {
  const [items, setItems] = useState<DownloadHistoryInfo[]>([])
  const queryRef = useRef<SearchQuery>(DEFAULT_QUERY)
  const [pageInfo, setPageInfo] = useState<PageInfo>({
    prev: null,
    current: 1,
    next: null,
    total: 1,
  })
  const itemPerPageRef = useRef(initItemPerPage)
  const [isLoaded, setLoaded] = useState(false)
  const [isImporting, setImporting] = useState(false)
  const [total, setTotal] = useState(0)

  const latestRequestRef = useRef(0)

  /**
   * Load a page with the current query and page size.
   * Only the latest request updates state, so out-of-order responses are dropped.
   */
  const load = useCallback(
    async (page: number, options?: WithCallbacks) => {
      const requestId = ++latestRequestRef.current
      const resp = await searchDownloadHistoryUseCase.process({
        ...queryRef.current,
        itemPerPage: itemPerPageRef.current,
        page,
      })
      if (requestId !== latestRequestRef.current) return

      setItems(resp.result.items)
      setTotal(resp.$metadata.matchedCount)
      setPageInfo(resp.$metadata.page)
      setLoaded(true)
      options?.cbs.forEach(cb => cb())
    },
    [searchDownloadHistoryUseCase]
  )

  // No cleanup needed: a newer load supersedes this one via `latestRequestRef`.
  useEffect(() => {
    load(1)
  }, [load])

  const prevPage: DownloadHistoryHook['pageHandler']['prevPage'] = useCallback(
    options => {
      if (pageInfo.prev !== null) load(pageInfo.prev, options)
    },
    [load, pageInfo.prev]
  )

  const nextPage: DownloadHistoryHook['pageHandler']['nextPage'] = useCallback(
    options => {
      if (pageInfo.next !== null) load(pageInfo.next, options)
    },
    [load, pageInfo.next]
  )

  const specifyPage: DownloadHistoryHook['pageHandler']['specifyPage'] =
    useCallback(
      (page, options) => {
        load(page, options)
      },
      [load]
    )

  // Local alias: lint treats `.current` as a ref read.
  const currentPage = pageInfo.current
  const setItemCount: DownloadHistoryHook['pageHandler']['setItemPerPage'] =
    useCallback(
      (count, options) => {
        itemPerPageRef.current = count
        load(currentPage, options)
      },
      [load, currentPage]
    )

  return {
    info: {
      isLoaded: isLoaded,
      isImporting,
      total: total,
      totalPages: pageInfo.total,
      currentPage: pageInfo.current,
      hasNextPage: pageInfo.next !== null,
      hasPrevPage: pageInfo.prev !== null,
    },
    pageHandler: {
      specifyPage,
      nextPage,
      prevPage,
      setItemPerPage: setItemCount,
    },
    handler: {
      clear: async () => downloadHistoryRepo.clear(),
      deleteItemById: async id => downloadHistoryRepo.removeByTweetId(id),
      search: useCallback(
        query => {
          queryRef.current = query
          load(1)
        },
        [load]
      ),
      refresh: useCallback(
        options => {
          queryRef.current = DEFAULT_QUERY
          load(1, options)
        },
        [load]
      ),
      import: useCallback<DownloadHistoryHook['handler']['import']>(
        data =>
          whileFlagged(setImporting, async () => {
            // Let the spinner paint before the synchronous parse blocks the main thread.
            // The CSS spinner keeps turning on the compositor; the rest of the page stays frozen
            // during the parse. Move parsing to a Worker if that becomes a problem.
            await waitForNextPaint()
            const { value: portableHistory, error } =
              validatePortableHistoryData(data)

            if (error) {
              // eslint-disable-next-line no-console
              console.error(error)
              return new PortableHistoryFormatError('Invalid format', {
                cause: error,
              })
            }

            const importError = await portableDownloadHistoryRepo.import(
              v5PortableDownloadHistoryToDownloadHistories(portableHistory)
            )
            // Keep the current query so the table stays in sync with the search form.
            if (!importError) load(1)
            return importError
          }),
        [portableDownloadHistoryRepo, load]
      ),
      export: useCallback(async () => {
        const result = await portableDownloadHistoryRepo.export(async blob =>
          URL.createObjectURL(blob)
        )

        if (result.error) {
          // eslint-disable-next-line no-console
          console.error(result.error)
          return toErrorResult(result.error)
        }

        return toSuccessResult(result.value)
      }, [portableDownloadHistoryRepo]),
    },
    items: items,
  }
}

const portableHistoryItemSchema: Joi.ObjectPropertiesSchema<V5PortableDownloadHistoryItemProps> =
  Joi.object({
    tweetId: Joi.string(),
    displayName: Joi.string(),
    screenName: Joi.string(),
    userId: Joi.string(),
    mediaType: Joi.string<MediaType>().valid(
      MediaType.Mixed,
      MediaType.Video,
      MediaType.Image
    ),
    hashtags: Joi.array().items(Joi.string()).default([]),
    thumbnail: Joi.string().allow('').default(''),
    tweetTime: Joi.date(),
    downloadTime: Joi.date(),
  })

const portableHistorySchema: Joi.ObjectSchema<V5JsonSchema> = Joi.object({
  version: Joi.string()
    .required()
    .custom((value, _helpers) => {
      if (!semver.satisfies(value, '>=4'))
        throw new Error('version must satisfies `>=4`')

      return value
    }),
  items: Joi.array().items(portableHistoryItemSchema).required(),
})

const validatePortableHistoryData = (
  data: ArrayBuffer | string
): Result<V5PortableHistory> => {
  const dataString =
    typeof data === 'string' ? data : new TextDecoder().decode(data)

  const jsonResult = parseJson(dataString)
  if (jsonResult.error) return jsonResult

  const { value: portableHistoryObject, error } =
    portableHistorySchema.validate(jsonResult.value)

  if (error) return toErrorResult(error)

  return toSuccessResult(V5PortableHistory.fromJSON(portableHistoryObject))
}

/**
 * Raises `setFlag` for the duration of `task`.
 * Must stay outside hooks/components: React Compiler rewrites `using` there as
 * `const` and drops disposal.
 */
async function whileFlagged<T>(
  setFlag: (value: boolean) => void,
  task: () => Promise<T>
): Promise<T> {
  using stack = new DisposableStack()
  setFlag(true)
  stack.defer(() => setFlag(false))
  return await task()
}

/** rAF fires before the paint; the timeout runs right after it. */
const waitForNextPaint = () =>
  new Promise<void>(resolve =>
    requestAnimationFrame(() => setTimeout(resolve, 0))
  )

const parseJson = (data: string) => {
  try {
    const dataJson = JSON.parse(data)
    return toSuccessResult(dataJson)
  } catch (error) {
    return toErrorResult(ensureError(error))
  }
}

export default useDownloadHistory
