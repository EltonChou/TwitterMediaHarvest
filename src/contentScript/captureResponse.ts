import { topicLogger } from '#libs/loggers'
import {
  CaptureResponseMessage,
  MessagePortName,
  ResponseType,
  getPortManager,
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

const responseLogger = topicLogger('response')
document.addEventListener('mh:media-response', e => {
  const { path, body } = e.detail
  const type = detectResponseTypeByEndpoint(path)

  if (__DEV__) {
    if (type === ResponseType.Unknown)
      responseLogger.warn(`Unknown response type for ${path}`)
    else responseLogger.debug(`Received ${type} response ${path}`)
  }

  getPortManager().postMessage(
    MessagePortName.ContentScript,
    new CaptureResponseMessage({ type, body })
  )
})
