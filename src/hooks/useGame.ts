import { useEffect, useReducer } from 'react'
import { createGame, reducer } from '../game/engine'
import { loadGame, randomSeed, saveGame } from '../game/storage'
import type { Upgrades } from '../game/types'

export function useGame(upgrades: Upgrades) {
  const [state, dispatch] = useReducer(reducer, upgrades, (u) => loadGame() ?? createGame(randomSeed(), u))

  useEffect(() => saveGame(state), [state])

  // auto-walk, one tile per 90ms
  useEffect(() => {
    if (!state.path.length || state.popup || state.fight) return
    const timer = setTimeout(() => dispatch({ type: 'tick' }), 90)
    return () => clearTimeout(timer)
  }, [state.path, state.popup, state.fight])

  return [state, dispatch] as const
}
