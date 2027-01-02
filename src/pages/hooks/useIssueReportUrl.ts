// SPDX-License-Identifier: MPL-2.0
import Links, { collectIssueEnv, makeIssueReportUrl } from '#pages/links'
import { useEffect, useState } from 'react'

/** Bug report url prefilled with the user's environment. */
const useIssueReportUrl = () => {
  const [url, setUrl] = useState(Links.issues)

  useEffect(() => {
    collectIssueEnv()
      .then(env => setUrl(makeIssueReportUrl(env)))
      // ponytail: keep the version-only url, the user can still fill the rest.
      .catch(() => undefined)
  }, [])

  return url
}

export default useIssueReportUrl
