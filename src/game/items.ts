/**
 * ALL in-game items live in this one file.
 *
 * Each item is one self-contained block: name, icon (16x16), color, starting
 * count and behaviour. To add an item, copy a block, give it a new key, and
 * you are done: the bag, chests, icons and engine pick it up automatically.
 * (Keep new items at the END of ITEMS so existing seeds keep their chests.)
 *
 * Behaviour hooks:
 *   use    – runs when the player presses "Use" in the bag (omit = automatic item)
 *   guard  – automatically blocks one trap of that type and is consumed
 *   attack – attack bonus per item owned
 */
import { SIZE } from './constants'
import { key, squareOf } from './coords'
import { say } from './log'
import { Tile, type GameState, type Point } from './types'
import { getWorld, isDanger } from './world'
import { sym, type Sprite } from '../render/spriteTools'

export type Trap = 'arrow' | 'spike' | 'pit'

export interface ItemDef {
  name: string
  description: string
  /** 16x16 icon */
  sprite: Sprite
  /** icon color in the UI */
  color: string
  /** how many you carry at the start of a run */
  start: number
  use?: (s: GameState) => void
  guard?: { trap: Trap; message: string }
  attack?: number
}

// ───────────────────────────── Shield ─────────────────────────────
const shield: ItemDef = {
  name: 'Shield',
  description: 'blocks 1 poison arrow',
  color: '#7fb2ff',
  start: 0,
  guard: { trap: 'arrow', message: 'Poison arrow! Your shield blocked it.' },
  sprite: sym([
    '........',
    'XXXXXXXX',
    'XXXXXXXX',
    'XXXXXXX.',
    'XXXXXXX.',
    'XXXXXXX.',
    'XX......',
    'XX......',
    'XXXXXXX.',
    '.XXXXXX.',
    '.XXXXXX.',
    '..XXXXX.',
    '...XXXXX',
    '....XXXX',
    '.....XXX',
    '.......X',
  ]),
}

// ───────────────────────────── Iron boots ─────────────────────────────
const boots: ItemDef = {
  name: 'Iron boots',
  description: 'blocks 1 spike trap',
  color: '#b8b8c8',
  start: 0,
  guard: { trap: 'spike', message: 'Spike floor! Your iron boots protect you.' },
  sprite: [
    '................',
    '...XXXXXXX......',
    '...X.....X......',
    '...XXXXXXX......',
    '...XXXXXXX......',
    '...XX.X.XX......',
    '...XXXXXXX......',
    '...XXXXXXX......',
    '...XXXXXXX......',
    '...XXXXXXXXX....',
    '...XXXXXXXXXXX..',
    '...XXXXXXXXXXXX.',
    '...XXXXXXXXXXXXX',
    '..XXXXXXXXXXXXXX',
    '..XXXXXXXXXXXXXX',
    '................',
  ],
}

// ───────────────────────────── Rope ─────────────────────────────
const rope: ItemDef = {
  name: 'Rope',
  description: 'saves you from 1 pit',
  color: '#d2a86a',
  start: 1,
  guard: { trap: 'pit', message: 'Pit! Your rope saved you.' },
  sprite: [
    '................',
    '.....XXXXXX.....',
    '...XXX....XXX...',
    '..XX..XXXX..XX..',
    '.XX..XX..XX..XX.',
    '.X..XX....XX..X.',
    '.X..X..XX..X..X.',
    '.X..X.X..X.X..X.',
    '.X..X.X..X.X..X.',
    '.X..X..XX..X..X.',
    '.X..XX....XX..X.',
    '.XX..XX..XX..XX.',
    '..XX..XXXX..XXX.',
    '...XXX....XXXXX.',
    '.....XXXXXX..XX.',
    '................',
  ],
}

// ───────────────────────────── Lantern ─────────────────────────────
const lantern: ItemDef = {
  name: 'Lantern',
  description: 'reveals nearby traps',
  color: '#ffb347',
  start: 1,
  sprite: sym([
    '........',
    '.....XXX',
    '....XX..',
    '....X...',
    '..XXXXXX',
    '...XXXXX',
    '...X....',
    '...X..XX',
    '...X.XXX',
    '...X.XXX',
    '...X..XX',
    '...X....',
    '..XXXXXX',
    '..XXXXXX',
    '........',
    '........',
  ]),
  use(s) {
    s.bag.lantern--
    const world = getWorld(s.seed)
    for (let dx = -2; dx <= 2; dx++)
      for (let dy = -2; dy <= 2; dy++) {
        const id = key(s.x + dx, s.y + dy)
        s.seen[id] = true
        if (isDanger(world.tile(s.x + dx, s.y + dy, s.changed))) s.revealed[id] = true
      }
    say(s, 'The lantern glows. Nearby traps are revealed.')
  },
}

// ───────────────────────────── Potion ─────────────────────────────
const POTION_HEAL = 4

/** Drink one potion. Also used from the fight dialog. */
export function drinkPotion(s: GameState) {
  s.bag.potion--
  s.hp = Math.min(s.maxHp, s.hp + POTION_HEAL)
  s.poison = 0
}

const potion: ItemDef = {
  name: 'Potion',
  description: `restores ${POTION_HEAL} HP, cures poison`,
  color: '#ff5d73',
  start: 1,
  sprite: sym([
    '........',
    '.....XXX',
    '.....XXX',
    '......X.',
    '......X.',
    '.....X..',
    '....X...',
    '...X....',
    '..XXXXXX',
    '..XXXXXX',
    '.XXXXXXX',
    '.XXXXXXX',
    '.XXXXXXX',
    '.XXXXXXX',
    '..XXXXXX',
    '........',
  ]),
  use(s) {
    drinkPotion(s)
    say(s, 'You drink a potion.')
  },
}

// ───────────────────────────── Sword ─────────────────────────────
const sword: ItemDef = {
  name: 'Sword',
  description: '+2 attack',
  color: '#dfe6ee',
  start: 0,
  attack: 2,
  sprite: [
    '................',
    '..............XX',
    '.............XXX',
    '............XXX.',
    '...........XXX..',
    '..........XXX...',
    '.........XXX....',
    '........XXX.....',
    '....XX.XXX......',
    '.....XXXX.......',
    '......XX........',
    '....XX.XX.......',
    '...XX...XX......',
    '..XX............',
    '.XXX............',
    '.XX.............',
  ],
}

// ───────────────────────────── Treasure map ─────────────────────────────
const map: ItemDef = {
  name: 'Treasure map',
  description: 'marks the nearest treasure chest',
  color: '#ffe66d',
  start: 0,
  sprite: [
    '................',
    '.XXXXXXXXXXXXXX.',
    '.X............X.',
    '.X.........X.XX.',
    '.X..........X.X.',
    '.X.........X.XX.',
    '.X........X...X.',
    '.X.......X....X.',
    '.X......X.....X.',
    '.X.....X......X.',
    '.X..X.X.......X.',
    '.X...X........X.',
    '.X.X..........X.',
    '.X............X.',
    '.XXXXXXXXXXXXXX.',
    '................',
  ],
  use(s) {
    const world = getWorld(s.seed)
    const [cx, cy] = squareOf(s.x, s.y)
    let nearest: Point | null = null
    let best = Infinity
    for (let y = (cy - 1) * SIZE; y < (cy + 2) * SIZE; y++)
      for (let x = (cx - 1) * SIZE; x < (cx + 2) * SIZE; x++) {
        if (world.tile(x, y, s.changed) !== Tile.Chest || s.treasure[key(x, y)]) continue
        const distance = Math.abs(x - s.x) + Math.abs(y - s.y)
        if (distance < best) [best, nearest] = [distance, [x, y]]
      }
    if (!nearest) {
      say(s, 'The map shows no chest nearby. Try it in another block.')
      return
    }
    s.bag.map--
    s.treasure[key(...nearest)] = true
    s.seen[key(...nearest)] = true
    say(s, 'The map marks a treasure chest nearby!')
  },
}

// ───────────────────────────── Antidote vial ─────────────────────────────
const antidote: ItemDef = {
  name: 'Antidote vial',
  description: 'cures poison and restores 1 HP',
  color: '#6ee7b7',
  start: 0,
  sprite: sym([
    '........',
    '....XXX.',
    '.....X..',
    '....X...',
    '...XXXX.',
    '..XXXXXX',
    '..XXXXXX',
    '..XXXXXX',
    '..XXXXXX',
    '..XXXXXX',
    '..XXXXXX',
    '..XXXXXX',
    '..XXXXXX',
    '...XXXX.',
    '........',
    '........',
  ]),
  use(s) {
    if (s.poison <= 0 && s.hp >= s.maxHp) {
      say(s, 'You are neither poisoned nor injured.')
      return
    }
    s.bag.antidote--
    s.poison = 0
    s.hp = Math.min(s.maxHp, s.hp + 1)
    say(s, 'You drink the antidote and feel steady.')
  },
}

// ───────────────────────────── Whetstone ─────────────────────────────
const whetstone: ItemDef = {
  name: 'Whetstone',
  description: '+1 attack',
  color: '#cbd5e1',
  start: 0,
  attack: 1,
  sprite: [
    '................',
    '................',
    '.....XXXXXX.....',
    '....XXXXXXXX....',
    '...XXXXXXXXXX...',
    '..XXXXXXXXXXXX..',
    '..XXXXXXXXXXXX..',
    '..XXXXXXXXXXXX..',
    '..XXXXXXXXXXXX..',
    '...XXXXXXXXXX...',
    '....XXXXXXXX....',
    '.....XXXXXX.....',
    '................',
    '................',
    '................',
    '................',
  ],
}

// ───────────────────────────── Grappling hook ─────────────────────────────
const hook: ItemDef = {
  name: 'Grappling hook',
  description: 'saves you from 1 pit',
  color: '#94a3b8',
  start: 0,
  guard: { trap: 'pit', message: 'Pit! Your grappling hook catches the ledge.' },
  sprite: sym([
    '........',
    '.....XX.',
    '....XXXX',
    '...XX..X',
    '....X...',
    '....X...',
    '....X...',
    '....X...',
    '....X...',
    '....X...',
    '....X...',
    '...XX...',
    '..XXX...',
    '........',
    '........',
    '........',
  ]),
}

// ───────────────────────────── Buckler ─────────────────────────────
const buckler: ItemDef = {
  name: 'Buckler',
  description: 'blocks 1 poison arrow',
  color: '#60a5fa',
  start: 0,
  guard: { trap: 'arrow', message: 'Poison arrow! Deflected off your buckler.' },
  sprite: sym([
    '........',
    '...XXXX.',
    '..XXXXXX',
    '.XX..XX.',
    '.X....X.',
    '.X....X.',
    '.XX..XX.',
    '..XXXXXX',
    '...XXXX.',
    '....XX..',
    '....XX..',
    '....XX..',
    '....XX..',
    '........',
    '........',
    '........',
  ]),
}

// ───────────────────────────── Steel greaves ─────────────────────────────
const greaves: ItemDef = {
  name: 'Steel greaves',
  description: 'blocks 1 spike trap',
  color: '#a1a1aa',
  start: 0,
  guard: { trap: 'spike', message: 'Spike floor! Your steel greaves hold firm.' },
  sprite: [
    '................',
    '....XXXXXX......',
    '....X....X......',
    '....XXXXXX......',
    '....XXXXXX......',
    '....XXXXXX......',
    '....XXXXXX......',
    '....XXXXXX......',
    '....XXXXXX......',
    '....XXXXXXX.....',
    '...XXXXXXXXX....',
    '...XXXXXXXXXX...',
    '...XXXXXXXXXXX..',
    '..XXXXXXXXXXXX..',
    '................',
    '................',
  ],
}

// ───────────────────────────── Scout flare ─────────────────────────────
const flare: ItemDef = {
  name: 'Scout flare',
  description: 'reveals a wider area and traps',
  color: '#fb923c',
  start: 0,
  sprite: sym([
    '........',
    '....X.X.',
    '...X...X',
    '....XXX.',
    '...XXXXX',
    '....XXX.',
    '....X...',
    '....X...',
    '....X...',
    '....X...',
    '....X...',
    '....X...',
    '........',
    '........',
    '........',
    '........',
  ]),
  use(s) {
    s.bag.flare--
    const world = getWorld(s.seed)
    for (let dx = -3; dx <= 3; dx++)
      for (let dy = -3; dy <= 3; dy++) {
        const id = key(s.x + dx, s.y + dy)
        s.seen[id] = true
        if (isDanger(world.tile(s.x + dx, s.y + dy, s.changed))) s.revealed[id] = true
      }
    say(s, 'The flare lights up the surrounding area and traps.')
  },
}

// ───────────────────────────── Relic compass ─────────────────────────────
const compass: ItemDef = {
  name: 'Relic compass',
  description: 'pinpoints the nearest chest within 2 blocks',
  color: '#facc15',
  start: 0,
  sprite: sym([
    '........',
    '....XX..',
    '...XXXX.',
    '..X....X',
    '.X..X..X',
    '.X.XXX.X',
    '.X..X..X',
    '..X....X',
    '...XXXX.',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
  ]),
  use(s) {
    const world = getWorld(s.seed)
    const [cx, cy] = squareOf(s.x, s.y)
    let nearest: Point | null = null
    let best = Infinity
    for (let y = (cy - 2) * SIZE; y < (cy + 3) * SIZE; y++)
      for (let x = (cx - 2) * SIZE; x < (cx + 3) * SIZE; x++) {
        if (world.tile(x, y, s.changed) !== Tile.Chest || s.treasure[key(x, y)]) continue
        const distance = Math.abs(x - s.x) + Math.abs(y - s.y)
        if (distance < best) [best, nearest] = [distance, [x, y]]
      }
    if (!nearest) {
      say(s, 'The compass needle spins aimlessly. No chest in range.')
      return
    }
    s.bag.compass--
    s.treasure[key(...nearest)] = true
    s.seen[key(...nearest)] = true
    say(s, 'The compass locks onto a nearby treasure chest!')
  },
}

// ───────────────────────────── Registry ─────────────────────────────
// Order matters: a chest picks its item by index, so only append at the end.
export const ITEMS = {
  shield,
  boots,
  rope,
  lantern,
  potion,
  sword,
  map,
  antidote,
  whetstone,
  hook,
  buckler,
  greaves,
  flare,
  compass,
} satisfies Record<string, ItemDef>

export type ItemId = keyof typeof ITEMS

export const ITEM_IDS = Object.keys(ITEMS) as ItemId[]

export const def = (id: ItemId): ItemDef => ITEMS[id]

/** the bag a new run starts with */
export const startingBag = (): Record<ItemId, number> =>
  Object.fromEntries(ITEM_IDS.map((id) => [id, ITEMS[id].start])) as Record<ItemId, number>

/** Consume the item that blocks this trap, if the player has one. Returns its message. */
export function consumeGuard(s: GameState, trap: Trap): string | null {
  const id = ITEM_IDS.find((i) => ITEMS[i].guard?.trap === trap && s.bag[i] > 0)
  if (!id) return null
  s.bag[id]--
  return ITEMS[id].guard!.message
}

/** total attack bonus from carried items */
export const itemAttack = (s: GameState) => ITEM_IDS.reduce((sum, id) => sum + s.bag[id] * (ITEMS[id].attack ?? 0), 0)

/** "Use" button in the bag */
export function useItem(s: GameState, id: ItemId) {
  if (!s.bag[id]) return
  const item = ITEMS[id]
  if (item.use) item.use(s)
  else say(s, `${item.name} is used automatically when needed.`)
}