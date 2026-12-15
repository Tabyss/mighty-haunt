import type { Upgrades } from './types'

/**
 * All numbers that decide how hard the game is live here, so they are easy to tune.
 *
 * COMBAT (every exchange, d6 = a six-sided die):
 *   damage = max(0, attacker die + attacker bonus - (defender die + defender bonus))
 * You attack, then the monster attacks, and so on.
 *   your attack bonus  = swords * 2 + floor(level / 3) + Attack upgrade
 *   your defense bonus = Defense upgrade
 *   Chance upgrade     = chance % that one of YOUR rolls is rolled twice, keeping the higher die
 */
export const BASE_MAX_HP = 10
export const BASE_BAG = 5
export const CHANCE_PER_LEVEL = 8

export const NO_UPGRADES: Upgrades = { attack: 0, defense: 0, chance: 0, hp: 0, bag: 0 }

/** points per achievement; score decides how many souls (upgrade currency) a run gives */
export const SCORE = { square: 100, boss: 150, kill: 20, chest: 10, treasure: 150 }
export const SOULS_DIVISOR = 25
export const soulsFor = (score: number) => Math.floor(score / SOULS_DIVISOR)

/** `danger` is the block's danger level (2-10, grows with distance from the start) */
export const monsterStats = (danger: number) => ({
  hp: 2 + Math.floor(danger / 2),
  bonus: Math.floor((danger - 2) / 3),
})
export const bossStats = (danger: number) => ({
  hp: 4 + danger,
  bonus: Math.floor(danger / 3),
})

export type UpgradeId = keyof Upgrades

interface UpgradeInfo {
  name: string
  effect: string
  max: number
  /** souls needed to go from `level` to `level + 1` */
  cost: (level: number) => number
  now: (level: number) => string
}

const linear = (step: number) => (level: number) => step * (level + 1)

export const UPGRADES: Record<UpgradeId, UpgradeInfo> = {
  attack: { name: 'Attack', effect: '+1 to your attack die per level', max: 5, cost: linear(10), now: (l) => `+${l} attack` },
  defense: { name: 'Defense', effect: '+1 to your defense die per level', max: 5, cost: linear(10), now: (l) => `+${l} defense` },
  chance: {
    name: 'Chance',
    effect: `+${CHANCE_PER_LEVEL}% chance per level to roll twice and keep the higher die`,
    max: 5,
    cost: linear(12),
    now: (l) => `${l * CHANCE_PER_LEVEL}% lucky rolls`,
  },
  hp: { name: 'Vitality', effect: '+1 max HP per level', max: 5, cost: linear(8), now: (l) => `${BASE_MAX_HP + l} max HP` },
  bag: { name: 'Bag size', effect: '+1 bag slot per level', max: 3, cost: linear(15), now: (l) => `${BASE_BAG + l} slots` },
}
