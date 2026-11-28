import { isErrorResult, isSuccessResult } from '#utils/result'
import { isMediaGridTweet, isMediaTweet, isTweet } from './refinements'
import {
  parseMediaGridTweet,
  parseTweet,
  retrieveTweetFromTweetResult,
  retrieveTweetsFromInstruction,
  tweetNodesFromInstruction,
  withRetweetedTweet,
} from './tweet'
import fs from 'node:fs'
import path from 'node:path'

const readTestData = (responseName: string) =>
  JSON.parse(
    fs
      .readFileSync(
        path.resolve(__dirname, 'test-data', `${responseName}.json`)
      )
      .toString()
  )

// The use case owns the exact body paths; the parser only needs the array.
const findInstructions = (node: unknown): XApi.V2.Instruction[] => {
  if (!node || typeof node !== 'object') return []
  if ('instructions' in node && Array.isArray(node.instructions))
    return node.instructions
  return Object.values(node).flatMap(findInstructions)
}

const retrieveTweets = (responseName: string) =>
  findInstructions(readTestData(responseName)).flatMap(
    retrieveTweetsFromInstruction
  )

const photo: XApi.Media = {
  type: 'photo',
  media_url_https: 'https://pbs.twimg.com/media/photo.jpg',
}

const makeTweet = (
  restId: string,
  overrides: Partial<XApi.V2.Tweet> = {}
): XApi.V2.Tweet => ({
  __typename: 'Tweet',
  rest_id: restId,
  core: {
    user_results: {
      result: {
        __typename: 'User',
        rest_id: '1',
        core: { name: 'name', screen_name: 'screen_name' },
        privacy: { protected: false },
      },
    },
  },
  details: { created_at_ms: 0, full_text: '' },
  media_entities2: [],
  ...overrides,
})

const makeRetweet = (original: XApi.V2.TweetResult['result']) =>
  makeTweet('retweet', {
    legacy: { retweeted_status_results: { result: original } },
  })

const withVisibility = (tweet: XApi.V2.Tweet) => ({
  __typename: 'TweetWithVisibilityResults',
  tweet,
})

describe('unit test for new-format tweet parser', () => {
  it.each([
    ['UserOriginalsTimeline', 20, 20, 6],
    ['SearchByRawQuery', 21, 21, 19],
    ['UserRepliesTimeline', 40, 40, 5],
    ['UserRepostsTimeline', 20, 40, 33],
    ['UserVideoTimeline', 19, 19, 19],
    ['likesQuery', 20, 20, 20],
    ['BookmarkTimeline', 15, 15, 15],
    ['tweetNotificationsQuery', 19, 28, 17],
    ['ListTimeline', 9, 13, 7],
    ['HomeTimeline', 35, 39, 34],
  ])(
    'should retrieve tweets from %s',
    (responseName, tweetCount, withRetweetedCount, mediaCount) => {
      const tweets = retrieveTweets(responseName)
      const withRetweeted = tweets.flatMap(withRetweetedTweet)

      expect(tweets).toHaveLength(tweetCount)
      expect(withRetweeted).toHaveLength(withRetweetedCount)
      expect(withRetweeted.filter(isMediaTweet)).toHaveLength(mediaCount)
    }
  )

  it('should parse a media tweet from a timeline module', () => {
    const tweet = retrieveTweets('SearchByRawQuery').find(
      tweet => tweet.rest_id === '2118356235661766739'
    )
    expect(tweet).toBeDefined()

    const parsed = parseTweet(tweet!)

    expect(parsed.id).toBe('2118356235661766739')
    expect(parsed.mapBy(props => props.createdAt)).toEqual(
      new Date(1793890458000)
    )
    expect(parsed.mapBy(props => props.hashtags)).toEqual([
      'LoveMeToHurtMe',
      'รักเท่ากับร้าย',
      'TanYuyu',
      'แทนหยู่ยู้',
    ])
    expect(parsed.user.mapBy(props => props)).toEqual({
      userId: '2438094432',
      displayName: expect.any(String),
      screenName: 'weiandare',
      isProtected: false,
    })
    expect(parsed.images).toHaveLength(5)
    expect(parsed.videos).toHaveLength(1)
    expect(parsed.content.startsWith('#LoveMeToHurtMe')).toBe(true)
  })

  it('should unwrap a tweet with visibility results', () => {
    const tweet = makeTweet('1')
    const result = retrieveTweetFromTweetResult({
      result: withVisibility(tweet),
    })

    expect(isSuccessResult(result) && result.value).toBe(tweet)
  })

  it('should keep the retweeted tweet even if the retweet has no media', () => {
    const original = makeTweet('original', { media_entities2: [photo] })
    const retweet = makeRetweet(original)

    const tweets = withRetweetedTweet(retweet)

    expect(tweets).toEqual([retweet, original])
    expect(tweets.filter(isMediaTweet)).toEqual([original])
  })

  it('should unwrap a retweeted tweet with visibility results', () => {
    const original = makeTweet('original')

    expect(withRetweetedTweet(makeRetweet(withVisibility(original)))).toEqual([
      expect.objectContaining({ rest_id: 'retweet' }),
      original,
    ])
  })

  it('should return only the tweet itself if it is not a retweet', () => {
    const tweet = makeTweet('1')

    expect(withRetweetedTweet(tweet)).toEqual([tweet])
  })

  it.each([
    {
      name: 'tombstone',
      result: { __typename: 'TweetTombstone' },
    },
    {
      name: 'tweet with unavailable author',
      result: {
        __typename: 'Tweet',
        rest_id: '1',
        core: { user_results: { result: { __typename: 'UserUnavailable' } } },
        details: { created_at_ms: 0, full_text: '' },
      },
    },
    {
      // UserPhotoTimeline grid item: no created_at_ms, hashtags or privacy.
      name: 'incomplete MediaGrid tweet',
      result: {
        __typename: 'Tweet',
        rest_id: '1',
        core: {
          user_results: {
            result: {
              __typename: 'User',
              rest_id: '1',
              core: { name: 'name', screen_name: 'screen_name' },
            },
          },
        },
        details: { full_text: 'text https://t.co/x' },
        legacy: {},
        media_entities2: [photo],
      },
    },
  ])('should reject $name', ({ result }) => {
    jest.spyOn(console, 'warn').mockImplementation(() => {})

    expect(
      isErrorResult(
        retrieveTweetFromTweetResult({ result } as XApi.V2.TweetResult)
      )
    ).toBe(true)
  })
})

const makeGridTweet = (
  overrides: Partial<XApi.V2.MediaGridTweet> = {}
): XApi.V2.MediaGridTweet => ({
  __typename: 'Tweet',
  rest_id: '2072275115983970427',
  core: {
    user_results: {
      result: {
        __typename: 'User',
        rest_id: '1',
        core: { name: 'name', screen_name: 'screen_name' },
      },
    },
  },
  details: { full_text: 'text https://t.co/x' },
  media_entities2: [photo],
  ...overrides,
})

/** Full tweets that carry X's own hashtag_entities, unique by id. */
const findTweetsWithHashtags = (node: unknown): XApi.V2.Tweet[] => {
  const found = new Map<string, XApi.V2.Tweet>()
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return
    if (isTweet(node) && node.details.hashtag_entities?.length)
      found.set(node.rest_id, node)
    Object.values(node).forEach(walk)
  }
  walk(node)
  return [...found.values()]
}

const gif = {
  type: 'animated_gif',
  media_url_https: 'https://pbs.twimg.com/tweet_video_thumb/gif.jpg',
  video_info: {},
} as XApi.Media

describe('unit test for MediaGrid tweet parser', () => {
  it('should read tweet nodes from TimelineAddToModule in UserPhotoTimeline', () => {
    const nodes = findInstructions(readTestData('UserPhotoTimeline')).flatMap(
      tweetNodesFromInstruction
    )

    expect(nodes).toHaveLength(19)
    expect(nodes.filter(isMediaGridTweet)).toHaveLength(19)
  })

  it.each([
    {
      name: 'TimelineAddEntries with a module',
      instruction: {
        __typename: 'TimelineAddEntries',
        entries: [
          {
            entry_id: 'profile-photo-grid-0',
            sort_index: '0',
            content: {
              __typename: 'TimelineTimelineModule',
              items: [
                {
                  entry_id: 'item',
                  item: {
                    content: {
                      __typename: 'TimelineTweet',
                      tweet_results: { result: makeGridTweet() },
                    },
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      name: 'TimelineAddToModule',
      instruction: {
        __typename: 'TimelineAddToModule',
        module_items: [
          {
            entry_id: 'item',
            item: {
              content: {
                __typename: 'TimelineTweet',
                tweet_results: { result: makeGridTweet() },
              },
            },
          },
        ],
      },
    },
  ])('should read a MediaGrid tweet node from $name', ({ instruction }) => {
    expect(tweetNodesFromInstruction(instruction)).toEqual([makeGridTweet()])
  })

  it('should accept a photo-only MediaGrid tweet', () => {
    expect(isMediaGridTweet(makeGridTweet())).toBe(true)
  })

  it.each([
    { name: 'an animated gif', overrides: { media_entities2: [photo, gif] } },
    { name: 'no media', overrides: { media_entities2: [] } },
  ])('should not accept a MediaGrid tweet with $name', ({ overrides }) => {
    expect(isMediaGridTweet(makeGridTweet(overrides))).toBe(false)
  })

  it.each([
    { id: '2072275115983970427', createdAtMs: 1782903863000 },
    { id: '2118299788349223355', createdAtMs: 1793877000000 },
    { id: '1008192865715884032', createdAtMs: 1529206885000 },
  ])(
    'should derive createdAt $createdAtMs from tweet id $id',
    ({ id, createdAtMs }) => {
      const parsed = parseMediaGridTweet(makeGridTweet({ rest_id: id }))

      expect(parsed.mapBy(props => props.createdAt)).toEqual(
        new Date(createdAtMs)
      )
    }
  )

  it.each([
    {
      name: 'hashtags after text',
      text: 'Coming with the rising Tide. \n\n#WutheringWaves #WuWafanart https://t.co/x',
      hashtags: ['WutheringWaves', 'WuWafanart'],
    },
    { name: 'a fullwidth hashtag', text: '＃絵 x', hashtags: ['絵'] },
    {
      name: 'a trailing zero-width non-joiner',
      text: '#ArknightsEndfield\u200c #祀',
      hashtags: ['ArknightsEndfield\u200c', '祀'],
    },
    // Rows below are twitter-text conformance cases (conformance/extract.yml)
    // or rules from its js/src/regexp sources.
    {
      name: 'a full-width alnum hashtag',
      text: '全角英数字ハッシュタグ ＃ｈａｓｈｔａｇ１２３',
      hashtags: ['ｈａｓｈｔａｇ１２３'],
    },
    {
      name: 'a full-width ＃ after full-width ！',
      text: 'できましたよー！＃日本語ハッシュタグ。',
      hashtags: ['日本語ハッシュタグ'],
    },
    {
      name: 'no preceding space',
      text: '日本語ハッシュタグ#日本語ハッシュタグ',
      hashtags: [],
    },
    { name: 'an all-numeric tag', text: 'On the #16 bus', hashtags: [] },
    { name: 'no letter', text: '#_ #1_2 #122 #〃', hashtags: [] },
    {
      name: 'punctuation before',
      text: ':#hashtag ;#hashtag ,#hashtag .#hashtag !#hashtag ?#hashtag',
      hashtags: Array(6).fill('hashtag'),
    },
    {
      name: 'an emoji variation selector before',
      text: 'a ✌\ufe0f#hashtag here',
      hashtags: ['hashtag'],
    },
    {
      name: 'Hindi marks and digits',
      text: '#महात्मा #महात्मा_१२३४ #१२३४ गांधी',
      hashtags: ['महात्मा', 'महात्मा_१२३४'],
    },
    {
      name: 'a zero-width joiner',
      text: '#ශ්\u200dරීලංකා',
      hashtags: ['ශ්\u200dරීලංකා'],
    },
    { name: 'a middle dot', text: '#il·lusió', hashtags: ['il·lusió'] },
    {
      name: 'a URL after #',
      text: '#http://twitter.com #https://twitter.com',
      hashtags: [],
    },
    { name: 'another # right after', text: '#a#b', hashtags: [] },
    { name: 'the keycap emoji', text: '#\ufe0f\u20e3 x', hashtags: [] },
    { name: 'an & before', text: 'it&#39;s', hashtags: [] },
    { name: 'a superscript digit', text: '#abc² x', hashtags: ['abc'] },
  ])('should read hashtags from text with $name', ({ text, hashtags }) => {
    const parsed = parseMediaGridTweet(
      makeGridTweet({ details: { full_text: text } })
    )

    expect(parsed.mapBy(props => props.hashtags)).toEqual(hashtags)
  })

  it.each(
    findTweetsWithHashtags(
      fs
        .readdirSync(path.resolve(__dirname, 'test-data'))
        .map(file => readTestData(file.replace(/\.json$/, '')))
    )
  )('should read the same hashtags as X for tweet $rest_id', ({ details }) => {
    const parsed = parseMediaGridTweet(
      makeGridTweet({ details: { full_text: details.full_text } })
    )

    expect(parsed.mapBy(props => props.hashtags)).toEqual(
      details.hashtag_entities!.map(({ text }) => text)
    )
  })

  it('should parse a MediaGrid tweet', () => {
    const parsed = parseMediaGridTweet(makeGridTweet())

    expect(parsed.id).toBe('2072275115983970427')
    expect(parsed.content).toBe('text https://t.co/x')
    expect(parsed.mapBy(props => props.hashtags)).toEqual([])
    expect(parsed.user.mapBy(props => props)).toEqual({
      userId: '1',
      displayName: 'name',
      screenName: 'screen_name',
      isProtected: false,
    })
    expect(parsed.images).toHaveLength(1)
    expect(parsed.videos).toHaveLength(0)
  })
})
