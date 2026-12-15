export enum Tile {
  Floor,
  Wall,
  Arrow,
  Spike,
  Pit,
  Chest,
  Monster,
  Boss,
}

export type Point = [x: number, y: number]
export type Flags = Record<string, true>
export type ItemId = 'shield' | 'boots' | 'rope' | 'lantern' | 'potion' | 'sword' | 'map'

export interface DiceRoll {
  /** who attacks on this roll */
  attacker: 'player' | 'monster'
  attack: number
  attackBonus: number
  defense: number
  defenseBonus: number
  damage: number
  /** the higher of two dice was used */
  lucky: boolean
}

export interface Fight {
  key: string
  from: Point
  name: string
  boss: boolean
  hp: number
  maxHp: number
  /** extra added to the die when the monster attacks */
  bonus: number
  /** attack: giliranmu menyerang, defend: giliranmu bertahan */
  phase: 'attack' | 'defend' | 'won' | 'lost' | 'fled'
  round: number
  dice: DiceRoll | null
  message: string
}

export interface GameState {
  seed: number
  /** RNG state for random events, kept in state so the reducer stays pure */
  rng: number
  x: number
  y: number
  hp: number
  xp: number
  poison: number
  steps: number
  /** tiles whose content changed (trap used, chest emptied, monster killed) */
  changed: Record<string, Tile>
  seen: Flags
  visited: Flags
  trail: Flags
  marks: Flags
  /** dangers already discovered */
  revealed: Flags
  squares: Flags
  maxHp: number
  bagCap: number
  /** upgrades this run started with */
  perks: Upgrades
  /** blocks whose boss was defeated (their exits are open) */
  keys: Flags
  /** chests marked by a treasure map */
  treasure: Flags
  stats: RunStats
  result: RunResult | null
  bag: Record<ItemId, number>
  log: string[]
  fight: Fight | null
  popup: { type: 'help' } | { type: 'chest'; item: ItemId; taken: boolean; treasure: boolean } | null
  flagMode: boolean
  /** remaining auto-walk steps */
  path: Point[]
}

export type CombatMove = 'roll' | 'potion' | 'run' | 'finish'

export type Action =
  | { type: 'new'; seed: number; upgrades: Upgrades }
  | { type: 'move'; dir: Point }
  | { type: 'walkTo'; target: Point }
  | { type: 'tick' }
  | { type: 'combat'; move: CombatMove }
  | { type: 'useItem'; item: ItemId }
  | { type: 'dropItem'; item: ItemId }
  | { type: 'pickup' }
  | { type: 'toggleFlagMode' }
  | { type: 'toggleMark'; target: Point }
  | { type: 'help' }
  | { type: 'closePopup' }
  | { type: 'settle'; result: RunResult }

export interface Upgrades {
  attack: number
  defense: number
  chance: number
  hp: number
  bag: number
}

export interface RunStats {
  kills: number
  bosses: number
  chests: number
  treasures: number
}

export interface RunResult {
  score: number
  souls: number
  best: number
  isBest: boolean
}
