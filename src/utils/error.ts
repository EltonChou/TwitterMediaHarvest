/**
 * ensure any unknown error to be error
 */
export const ensureError = (error: unknown): Error =>
  error instanceof Error
    ? error
    : typeof error === 'string'
      ? new Error(error)
      : new Error(String(error))
