// SPDX-License-Identifier: MPL-2.0

/* eslint-disable no-console */
export const topicLogger = (topic: string) => {
  const prefix = `[${topic}]`
  return {
    debug: (...args: unknown[]) => console.debug(prefix, ...args),
    info: (...args: unknown[]) => console.info(prefix, ...args),
    warn: (...args: unknown[]) => console.warn(prefix, ...args),
    error: (...args: unknown[]) => console.error(prefix, ...args),
  }
}

export type TopicLogger = ReturnType<typeof topicLogger>
