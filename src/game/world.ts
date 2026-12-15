import { LOAD_RADIUS, SIZE } from './constants'
import { key, mod, parseKey, squareOf } from './coords'
import { createRng, hash } from './random'
import { Tile, type Point } from './types'

interface Square {
  tiles: Tile[]
  hub: Point
}

const NAME_PREFIX = ['THE MIGHTY', 'THE SILENT', 'THE CURSED', 'THE SUNKEN', 'THE FORGOTTEN', 'THE HOLLOW', 'THE CRIMSON', 'THE FROZEN']
const NAME_SUFFIX = ['HAUNT', 'CRYPT', 'MAZE', 'DEPTHS', 'LAIR', 'VAULT', 'WARREN', 'TOMB']

const BOSSES = ['Bone King', 'Crypt Warden', 'Hollow Knight', 'Shadow Beast']

export const dangerLevel = (cx: number, cy: number) => Math.min(10, 2 + Math.max(Math.abs(cx), Math.abs(cy)))

export const isDanger = (t: Tile) =>
  t === Tile.Arrow || t === Tile.Spike || t === Tile.Pit || t === Tile.Monster || t === Tile.Boss

/**
 * Deterministic endless map: the same seed always produces the same map,
 * so far-away squares can be dropped from memory and regenerated any time.
 */
export class World {
  readonly cache = new Map<string, Square>()

  constructor(readonly seed: number) {}

  private h(cx: number, cy: number, salt: number) {
    return hash(this.seed, cx, cy, salt)
  }

  // Tiap square punya dinding utara & barat. Minimal satu selalu terbuka, jadi semua square tersambung.
  private northFirst(cx: number, cy: number) {
    return this.h(cx, cy, 1) % 2 === 0
  }
  private openNorth(cx: number, cy: number) {
    return this.northFirst(cx, cy) || this.h(cx, cy, 2) % 100 < 45
  }
  private openWest(cx: number, cy: number) {
    return !this.northFirst(cx, cy) || this.h(cx, cy, 3) % 100 < 45
  }
  private gateNorth(cx: number, cy: number) {
    return 2 + (this.h(cx, cy, 4) % 6)
  }
  private gateWest(cx: number, cy: number) {
    return 2 + (this.h(cx, cy, 5) % 6)
  }

  name(cx: number, cy: number) {
    if (cx === 0 && cy === 0) return 'THE MIGHTY HAUNT'
    return `${NAME_PREFIX[this.h(cx, cy, 11) % 8]} ${NAME_SUFFIX[this.h(cx, cy, 12) % 8]}`
  }

  bossName(cx: number, cy: number) {
    return BOSSES[this.h(cx, cy, 13) % BOSSES.length]
  }

  biome(cx: number, cy: number) {
    return this.h(cx, cy, 20) % 4
  }

  square(cx: number, cy: number): Square {
    const id = key(cx, cy)
    let square = this.cache.get(id)
    if (!square) this.cache.set(id, (square = this.generate(cx, cy)))
    return square
  }

  tile(x: number, y: number, changed: Record<string, Tile> = {}): Tile {
    const override = changed[key(x, y)]
    if (override !== undefined) return override
    return this.square(...squareOf(x, y)).tiles[mod(y, SIZE) * SIZE + mod(x, SIZE)]
  }

  /** load square di sekitar pemain, sisanya dibuang */
  loadAround(x: number, y: number) {
    const [cx, cy] = squareOf(x, y)
    for (const id of this.cache.keys()) {
      const [a, b] = parseKey(id)
      if (Math.abs(a - cx) > LOAD_RADIUS || Math.abs(b - cy) > LOAD_RADIUS) this.cache.delete(id)
    }
    for (let dy = -LOAD_RADIUS; dy <= LOAD_RADIUS; dy++)
      for (let dx = -LOAD_RADIUS; dx <= LOAD_RADIUS; dx++) this.square(cx + dx, cy + dy)
  }

  private generate(cx: number, cy: number): Square {
    const random = createRng(this.h(cx, cy, 9))
    const int = (a: number, b: number) => a + Math.floor(random() * (b - a + 1))
    const tiles: Tile[] = Array(SIZE * SIZE).fill(Tile.Floor)
    const safe = new Set<number>()
    const set = (x: number, y: number, t: Tile) => (tiles[y * SIZE + x] = t)
    const hub: Point = [int(3, 6), int(3, 6)]

    // safe route: never filled with traps
    const carve = ([x, y]: Point, [tx, ty]: Point) => {
      safe.add(y * SIZE + x)
      while (x !== tx || y !== ty) {
        if (x !== tx && (y === ty || random() < 0.5)) x += Math.sign(tx - x)
        else y += Math.sign(ty - y)
        safe.add(y * SIZE + x)
      }
    }
    const route = (target: Point) => {
      const waypoint: Point = [int(1, 8), int(1, 8)]
      carve(hub, waypoint)
      carve(waypoint, target)
    }
    if (this.openNorth(cx, cy)) route([this.gateNorth(cx, cy), 1])
    if (this.openWest(cx, cy)) route([1, this.gateWest(cx, cy)])
    if (this.openWest(cx + 1, cy)) route([8, this.gateWest(cx + 1, cy)])
    if (this.openNorth(cx, cy + 1)) route([this.gateNorth(cx, cy + 1), 8])
    safe.add(hub[1] * SIZE + hub[0])

    // boss: guards the key that opens this block's exits. Placed off the gate routes.
    let boss: Point | null = null
    const bossSpot = (x: number, y: number) => Math.abs(x - hub[0]) + Math.abs(y - hub[1]) >= 3 && !safe.has(y * SIZE + x)
    for (let i = 0; i < 20 && !boss; i++) {
      const x = int(2, 7)
      const y = int(2, 7)
      if (bossSpot(x, y)) boss = [x, y]
    }
    for (let y = 1; y < SIZE && !boss; y++) for (let x = 1; x < SIZE && !boss; x++) if (bossSpot(x, y)) boss = [x, y]
    boss ??= [hub[0] === 1 ? 2 : 1, hub[1]]
    carve(hub, boss)

    const scale = 1 + (dangerLevel(cx, cy) - 2) * 0.06
    for (let y = 1; y < SIZE; y++)
      for (let x = 1; x < SIZE; x++) {
        if (safe.has(y * SIZE + x)) continue
        const r = random()
        if (r < 0.16) {
          set(x, y, Tile.Wall)
          continue
        }
        const q = (r - 0.16) / scale
        set(x, y, q < 0.08 ? Tile.Arrow : q < 0.17 ? Tile.Spike : q < 0.23 ? Tile.Pit : q < 0.3 ? Tile.Monster : Tile.Floor)
      }

    for (let i = 0, n = int(1, 2); i < n; i++) {
      const chest: Point = [int(1, 8), int(1, 8)]
      if (safe.has(chest[1] * SIZE + chest[0])) continue
      carve(hub, chest)
      for (const s of safe) if (tiles[s] !== Tile.Chest) tiles[s] = Tile.Floor
      set(...chest, Tile.Chest)
    }

    for (let i = 0; i < SIZE; i++) {
      set(i, 0, Tile.Wall)
      set(0, i, Tile.Wall)
    }
    if (this.openNorth(cx, cy)) set(this.gateNorth(cx, cy), 0, Tile.Floor)
    if (this.openWest(cx, cy)) set(0, this.gateWest(cx, cy), Tile.Floor)

    if (cx === 0 && cy === 0)
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) set(hub[0] + dx, hub[1] + dy, Tile.Floor)

    set(boss[0], boss[1], Tile.Boss)

    return { tiles, hub }
  }
}

const worlds = new Map<number, World>()

/** World hanya cache dari seed, jadi aman dipakai dari reducer maupun renderer. */
export function getWorld(seed: number): World {
  let world = worlds.get(seed)
  if (!world) {
    worlds.clear()
    worlds.set(seed, (world = new World(seed)))
  }
  return world
}
