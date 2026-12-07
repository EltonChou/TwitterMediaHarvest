import {
  CaptureResponseMessage,
  ResponseType,
  sendMessage,
} from '#libs/webExtMessage'

const responseTypeByEndpoint = new Map<string, ResponseType>([
  ['TweetDetail', ResponseType.TweetDetail],
  ['TweetResultByRestId', ResponseType.TweetResultByRestId],
  ['UserTweets', ResponseType.UserTweets],
  ['UserMedia', ResponseType.UserMedia],
  ['HomeTimeline', ResponseType.HomeTimeline],
  ['HomeLatestTimeline', ResponseType.HomeLatestTimeline],
  ['UserArticlesTweets', ResponseType.UserArticlesTweets],
  ['UserTweetsAndReplies', ResponseType.UserTweetsAndReplies],
  ['UserHighlightsTweets', ResponseType.UserHighlightsTweets],
  ['Bookmarks', ResponseType.Bookmarks],
  ['Likes', ResponseType.Likes],
  ['CommunitiesExploreTimeline', ResponseType.CommunitiesExploreTimeline],
  ['ListLatestTweetsTimeline', ResponseType.ListLatestTweetsTimeline],
  ['SearchTimeline', ResponseType.SearchTimeline],
  ['UserOriginalsTimeline', ResponseType.UserOriginalsTimeline],
  ['SearchByRawQuery', ResponseType.SearchByRawQuery],
  ['UserRepliesTimeline', ResponseType.UserRepliesTimeline],
  ['UserRepostsTimeline', ResponseType.UserRepostsTimeline],
  ['UserVideoTimeline', ResponseType.UserVideoTimeline],
  ['UserPhotoTimeline', ResponseType.UserPhotoTimeline],
  ['likesQuery', ResponseType.LikesQuery],
  ['BookmarkTimeline', ResponseType.BookmarkTimeline],
  ['tweetNotificationsQuery', ResponseType.TweetNotificationsQuery],
  ['ListTimeline', ResponseType.ListTimeline],
  ['device_follow.json', ResponseType.NotificationsDeviceFollow],
])

// path is URL.pathname, so the endpoint is always its last segment
const detectResponseTypeByEndpoint = (path: string): ResponseType =>
  responseTypeByEndpoint.get(path.slice(path.lastIndexOf('/') + 1)) ??
  ResponseType.Unknown

/* eslint-disable no-console */
document.addEventListener('mh:media-response', async e => {
  const { path, body } = e.detail
  const type = detectResponseTypeByEndpoint(path)

  if (__DEV__) {
    if (type === ResponseType.Unknown)
      console.warn(`[MH:ContentScript] Unknown response type for ${path}`)
    else console.debug(`[MH:ContentScript] Received ${type} response ${path}`)
  }

  const response = await sendMessage(new CaptureResponseMessage({ type, body }))

  if (__DEV__ && response.status === 'error')
    console.warn(
      `[MH:ContentScript] Failed to send ${type} response: ${response.reason}`
    )
})
/* eslint-enable no-console */
