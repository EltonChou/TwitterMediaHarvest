// SPDX-License-Identifier: MPL-2.0

const enum PatternToken {
  Account = '{account}',
  AccountId = '{accountId}',
  TweetId = '{tweetId}',
  Serial = '{serial}',
  Hash = '{hash}',
  Date = '{date}',
  Datetime = '{datetime}',
  UnderscoreDateTime = '{underscoreDatetime}',
  Timestamp = '{timestamp}',
  TweetDate = '{tweetDate}',
  TweetDatetime = '{tweetDatetime}',
  UnderscoreTweetDatetime = '{underscroeTweetDatetime}',
  TweetTimestamp = '{tweetTimestamp}',
  UtcDate = '{utcDate}',
  UtcDatetime = '{utcDatetime}',
  UtcUnderscoreDatetime = '{utcUnderscoreDatetime}',
  UtcTweetDate = '{utcTweetDate}',
  UtcTweetDatetime = '{utcTweetDatetime}',
  UtcUnderscoreTweetDatetime = '{utcUnderscoreTweetDatetime}',
}

export default PatternToken
