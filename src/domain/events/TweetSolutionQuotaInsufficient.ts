// SPDX-License-Identifier: MPL-2.0
import { DomainEvent } from './base'

export default class TweetSolutionQuotaInsufficient
  extends DomainEvent
  implements QuotaEvent
{
  constructor(
    readonly solutionId: string,
    readonly remainingQuota: number,
    readonly resetTime: Date
  ) {
    super('tweetSolution:quota:insufficient')
  }
}
