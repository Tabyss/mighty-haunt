import type { GameState } from './types'

/** Push a message to the on-screen log (newest first, keeps 3). Mutates the draft state. */
export function say(s: GameState, message: string) {
  s.log = [message, ...s.log].slice(0, 3)
}
