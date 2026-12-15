import { HINT_COLORS } from './constants'
import type { Tile } from './types'
import { isDanger, type World } from './world'

export interface Hint {
  /** distance to the nearest danger (1-3 tiles), 0 = safe */
  distance: 0 | 1 | 2 | 3
  color: string
  /** number of dangers at that nearest distance */
  count: number
}

const COLORS = [HINT_COLORS.safe, HINT_COLORS.one, HINT_COLORS.two, HINT_COLORS.three]

export function getHint(world: World, changed: Record<string, Tile>, x: number, y: number): Hint {
  for (const distance of [1, 2, 3] as const) {
    let count = 0
    // satu "cincin" kotak di sekeliling pemain, serong ikut dihitung
    for (let dx = -distance; dx <= distance; dx++)
      for (let dy = -distance; dy <= distance; dy++)
        if (Math.max(Math.abs(dx), Math.abs(dy)) === distance && isDanger(world.tile(x + dx, y + dy, changed))) count++
    if (count) return { distance, color: COLORS[distance], count }
  }
  return { distance: 0, color: COLORS[0], count: 0 }
}
