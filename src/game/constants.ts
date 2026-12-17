/** one square holds SIZE x SIZE tiles */
export const SIZE = 9
/** how many squares around the player are loaded */
export const LOAD_RADIUS = 1

export const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const

export const MONSTERS = ['Cave Bat', 'Skeleton Guard', 'Black Spider', 'Lantern Ghost']

/** player color by distance to the nearest danger (diagonals count as 1 tile) */
export const HINT_COLORS = {
  safe: '#ffffff',
  three: '#3fa0f0',
  two: '#f2d738',
  one: '#e0303f',
} as const
