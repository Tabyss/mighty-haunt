/** Every sprite in the game is a SPRITE_SIZE x SPRITE_SIZE grid. "X" = pixel, "." = empty. */
export const SPRITE_SIZE = 16

export type Sprite = readonly string[]

/** Write only the left half (8 columns per row); the right half is mirrored. */
export const sym = (half: readonly string[]): string[] => half.map((row) => row + [...row].reverse().join(''))

/** Calls `fn` for every filled cell, so canvas and SVG renderers share one loop. */
export function forEachPixel(sprite: Sprite, fn: (x: number, y: number) => void) {
  sprite.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === 'X') fn(x, y)
  })
}
