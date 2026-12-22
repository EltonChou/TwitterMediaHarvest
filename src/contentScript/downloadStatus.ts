import { contentScriptBus } from '#libs/contentScriptBus'
import { topicLogger } from '#libs/loggers'
import {
  CheckDownloadHistoryMessage,
  DownloadTweetMediaMessage,
  MessagePortName,
  getPortManager,
  isTweetDownloadSucceededNotice,
} from '#libs/webExtMessage'
import { initButtonListeners } from './utils/button'

initButtonListeners()

const portLogger = topicLogger('port')

const dispatchDownloadEvent = (
  type: keyof MediaHarvest.ContentScriptEventMap,
  tweetId: string
) => {
  if (__DEV__) portLogger.debug(`dispatching ${type}`, { tweetId })
  contentScriptBus.dispatchEvent(new CustomEvent(type, { detail: { tweetId } }))
}

const handleDownloadStatus = (msg: unknown) => {
  if (__DEV__) portLogger.debug('received message', msg)

  if (DownloadTweetMediaMessage.isResponse(msg)) {
    const tweetId = msg.status === 'ok' ? msg.payload.tweetId : msg.tweetId
    if (typeof tweetId !== 'string') return

    dispatchDownloadEvent(
      msg.status === 'ok' ? 'mh:download:is-accepted' : 'mh:download:is-failed',
      tweetId
    )
    return
  }

  if (isTweetDownloadSucceededNotice(msg)) {
    dispatchDownloadEvent('mh:download:is-succeeded', msg.payload.tweetId)
    return
  }

  if (CheckDownloadHistoryMessage.isResponse(msg)) {
    if (msg.status !== 'ok' || !msg.payload.isExist) return
    dispatchDownloadEvent('mh:download:has-downloaded', msg.payload.tweetId)
  }
}

getPortManager().addMessageListener(
  MessagePortName.ContentScript,
  handleDownloadStatus
)
