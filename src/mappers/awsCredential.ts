// SPDX-License-Identifier: MPL-2.0
import type { Factory } from '#domain/factories/base'
import type { AWSCredential } from '#domain/valueObjects/awcCredential'
import { propsExtractor } from '#utils/valueObject'
import type { CognitoIdentityCredentials } from '@aws-sdk/credential-provider-cognito-identity'

export const AWSCredentailToCognitoIdentityCredentials: Factory<
  AWSCredential,
  CognitoIdentityCredentials
> = credential =>
  credential.mapBy(
    propsExtractor(
      'accessKeyId',
      'expiration',
      'sessionToken',
      'identityId',
      'secretAccessKey'
    )
  )
