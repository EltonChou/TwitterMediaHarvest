// SPDX-License-Identifier: MPL-2.0
export interface ICredentialRepository<Credential> {
  get(): Promise<Credential>
}
