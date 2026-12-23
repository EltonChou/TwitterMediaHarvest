/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { toErrorResult, toSuccessResult } from '#utils/result'
import Joi from 'joi'

/**
 * The JSON shape every message has on the wire. Messages are one-way: a
 * reply, if any, is a message of its own.
 */
export type WebExtMessage<
  Action extends string = string,
  Payload extends LiteralObject = LiteralObject,
> = {
  action: Action
  payload: Payload
}

export interface MessageDefinition<
  Action extends string,
  Payload extends LiteralObject,
> {
  readonly action: Action
  make(payload: Payload): WebExtMessage<Action, Payload>
  /** Checks untrusted JSON, e.g. what a port received. */
  validate(value: unknown): Result<WebExtMessage<Action, Payload>>
}

export type InferMessage<Definition> =
  Definition extends MessageDefinition<infer Action, infer Payload>
    ? WebExtMessage<Action, Payload>
    : never

/**
 * Defines a message by its action and payload schema. Write the schema as
 * `Joi.object<Payload, true>({...})` so its keys are checked against the type.
 */
export const defineMessage = <
  Action extends string,
  Payload extends LiteralObject,
>(
  action: Action,
  payloadSchema: Joi.ObjectSchema<Payload>
): MessageDefinition<Action, Payload> => {
  const schema: Joi.ObjectSchema<WebExtMessage<Action, Payload>> = Joi.object({
    action: Joi.valid(action).required(),
    payload: payloadSchema.required(),
  })

  return {
    action,
    make: payload => ({ action, payload }),
    validate: value => {
      const { value: message, error } = schema.validate(value)
      return error ? toErrorResult(error) : toSuccessResult(message)
    },
  }
}

/** The action of anything shaped like a message, without checking its payload. */
export const actionOf = (value: unknown): string | undefined => {
  if (typeof value !== 'object' || value === null) return undefined
  if (!('action' in value)) return undefined
  return typeof value.action === 'string' ? value.action : undefined
}
