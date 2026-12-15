import { useEffect, type Dispatch } from 'react'
import type { Action, Point } from '../game/types'

const KEY_DIRECTIONS: Record<string, Point> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
}

export function useKeyboard(dispatch: Dispatch<Action>, zoomBy: (factor: number) => void, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const pressed = event.key.length > 1 ? event.key : event.key.toLowerCase()
      const dir = KEY_DIRECTIONS[pressed]
      if (dir) {
        event.preventDefault()
        dispatch({ type: 'move', dir })
      } else if (pressed === 'f') dispatch({ type: 'toggleFlagMode' })
      else if (pressed === '+' || pressed === '=') zoomBy(1.25)
      else if (pressed === '-') zoomBy(0.8)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dispatch, zoomBy, enabled])
}
