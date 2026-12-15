import { NO_UPGRADES } from './balance'
import type { Upgrades } from './types'

/** progress that survives between runs */
export interface Meta {
  souls: number
  best: number
  runs: number
  upgrades: Upgrades
}

const STORAGE_KEY = 'mighty-haunt-meta-v1'
const EMPTY: Meta = { souls: 0, best: 0, runs: 0, upgrades: NO_UPGRADES }

export function loadMeta(): Meta {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Meta> | null
    if (saved) return { ...EMPTY, ...saved, upgrades: { ...NO_UPGRADES, ...saved.upgrades } }
  } catch {
    // broken or blocked storage: start fresh
  }
  return EMPTY
}

export function saveMeta(meta: Meta) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(meta))
  } catch {
    // progress just will not persist
  }
}
