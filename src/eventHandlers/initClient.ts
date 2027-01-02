// SPDX-License-Identifier: MPL-2.0
import type { DomainEventHandler } from '#domain/eventPublisher'
import type { IClientRepository } from '#domain/repositories/client'

export const initClient =
  (
    clientRepo: IClientRepository,
    setUninstallURL: (url: string) => Promise<void>
  ): DomainEventHandler<DomainEventMap['runtime:status:installed']> =>
  async () => {
    const { value: client, error: clientError } = await clientRepo.get()

    if (clientError) {
      // eslint-disable-next-line no-console
      console.error(clientError)
      return
    }

    await setUninstallURL(client.uninstallUrl)
  }
