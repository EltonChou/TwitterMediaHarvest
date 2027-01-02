// SPDX-License-Identifier: MPL-2.0
import { FilenameSetting } from '#domain/valueObjects/filenameSetting'
import AggregationToken from '#enums/AggregationToken'
import PatternToken from '#enums/patternToken'
import { faker } from '@faker-js/faker/locale/en'

export const generateFilenameSetting = () =>
  new FilenameSetting({
    directory: 'dif',
    fileAggregation: faker.datatype.boolean(),
    groupBy: AggregationToken.Account,
    noSubDirectory: faker.datatype.boolean(),
    filenamePattern: faker.helpers.arrayElements([
      PatternToken.Account,
      PatternToken.Hash,
      PatternToken.Serial,
      PatternToken.TweetId,
    ]),
  })
