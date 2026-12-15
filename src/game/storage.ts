import type { GameState } from './types'

const STORAGE_KEY = 'mighty-haunt-react-v4'

export const randomSeed = () => (Math.random() * 2 ** 31) | 0

/** the saved run, or null if there is none (or it is from an older version, or already over) */
export function loadGame(): GameState | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as GameState | null
    if (saved && saved.hp > 0 && saved.perks) return { ...saved, path: [], flagMode: false }
  } catch {
    // broken save or blocked storage
  }
  return null
}

export function saveGame(state: GameState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // the game still runs without saving
  }
}
