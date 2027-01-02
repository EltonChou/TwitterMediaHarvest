// SPDX-License-Identifier: MPL-2.0
import { DownloadHistoryId } from '#domain/entities/downloadHistory'
import { Tweet } from '#domain/valueObjects/tweet'
import { TweetMedia } from '#domain/valueObjects/tweetMedia'
import MediaType from '#enums/mediaType'
import { generateTweetUser } from '#utils/test/tweetUser'
import { tweetToDownloadHistory } from './tweetToDownloadHistory'

const photo = (index: number, name: string) =>
  new TweetMedia({
    index,
    type: 'photo',
    url: `https://pbs.twimg.com/media/${name}.jpg`,
  })

const video = (index: number) =>
  new TweetMedia({
    index,
    type: 'video',
    url: 'https://video.twimg.com/hash.mp4',
  })

const makeTweet = (images: TweetMedia[] = [], videos: TweetMedia[] = []) =>
  new Tweet({
    content: '',
    id: '1145141919810',
    user: generateTweetUser(),
    createdAt: new Date(2222, 2, 2),
    hashtags: ['foo', 'bar'],
    images,
    videos,
  })

describe('tweetToDownloadHistory', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2024, 0, 1) })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('maps tweet props to download history', () => {
    const tweet = makeTweet([photo(0, 'first')])

    const history = tweetToDownloadHistory(tweet)

    expect(history.id).toEqual(new DownloadHistoryId('1145141919810'))
    expect(history.mapBy((_, props) => props)).toEqual({
      mediaType: MediaType.Image,
      downloadTime: new Date(2024, 0, 1),
      hashtags: ['foo', 'bar'],
      tweetTime: new Date(2222, 2, 2),
      thumbnail: 'https://pbs.twimg.com/media/first?format=jpg&name=thumb',
      tweetUser: tweet.user,
    })
  })

  it.each([
    {
      name: 'uses image at index 0',
      images: [photo(1, 'second'), photo(0, 'first')],
      videos: [],
      expected: 'https://pbs.twimg.com/media/first?format=jpg&name=thumb',
    },
    {
      name: 'is empty when tweet has no images',
      images: [],
      videos: [],
      expected: '',
    },
    {
      name: 'is empty when no image has index 0',
      images: [photo(1, 'second')],
      videos: [video(0)],
      expected: '',
    },
  ])('thumbnail $name', ({ images, videos, expected }) => {
    const history = tweetToDownloadHistory(makeTweet(images, videos))

    expect(history.mapBy((_, props) => props.thumbnail)).toBe(expected)
  })
})
