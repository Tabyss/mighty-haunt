import { describe, expect, it } from 'vitest'
import { SPRITES } from './sprites'
import { SPRITE_SIZE } from './spriteTools'

describe('sprites', () => {
  it.each(Object.entries(SPRITES))('%s is 16x16', (_name, rows) => {
    expect(rows).toHaveLength(SPRITE_SIZE)
    for (const row of rows) expect(row).toMatch(new RegExp(`^[X.]{${SPRITE_SIZE}}$`))
  })
})
