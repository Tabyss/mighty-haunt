import { describe, expect, it } from 'vitest'
import { DIRECTIONS, HINT_COLORS, SIZE } from './constants'
import { key } from './coords'
import { bagCount, computeScore, createGame, reducer } from './engine'
import { isDanger, World } from './world'
import { Tile, type GameState, type Point } from './types'
import { getHint } from './hint'

describe('world', () => {
  it('always has a safe route to the surrounding squares', () => {
    for (let seed = 0; seed < 100; seed++) {
      const world = new World(seed)
      const start = world.square(0, 0).hub
      const queue: Point[] = [start]
      const seen = new Set([key(...start)])
      for (let i = 0; i < queue.length; i++) {
        for (const [dx, dy] of DIRECTIONS) {
          const x = queue[i][0] + dx
          const y = queue[i][1] + dy
          if (Math.max(Math.abs(x), Math.abs(y)) > 90 || seen.has(key(x, y))) continue
          const t = world.tile(x, y)
          if (t === Tile.Wall || isDanger(t)) continue
          seen.add(key(x, y))
          queue.push([x, y])
        }
      }
      for (let cx = -1; cx <= 1; cx++)
        for (let cy = -1; cy <= 1; cy++) {
          const [hx, hy] = world.square(cx, cy).hub
          expect(seen.has(key(cx * SIZE + hx, cy * SIZE + hy)), `seed ${seed} square ${cx},${cy}`).toBe(true)
        }
    }
  })

  it('keeps only 3x3 squares in memory', () => {
    const world = new World(1)
    world.loadAround(0, 0)
    world.loadAround(100, -50)
    expect(world.cache.size).toBe(9)
  })
})

describe('reducer', () => {
  it('is pure: the same action gives the same state', () => {
    const state = reducer(createGame(42), { type: 'closePopup' })
    const before = JSON.stringify(state)
    const action = { type: 'move', dir: [1, 0] } as const
    expect(reducer(state, { ...action, dir: [1, 0] })).toEqual(reducer(state, { ...action, dir: [1, 0] }))
    expect(JSON.stringify(state)).toBe(before)
  })
})

describe('hints', () => {
  // fake world: all floor except the given traps
  const fake = (...traps: Point[]) =>
    ({ tile: (x: number, y: number) => (traps.some(([a, b]) => a === x && b === y) ? Tile.Spike : Tile.Floor) }) as unknown as World

  it('counts diagonals as distance 1 with the right total', () => {
    expect(getHint(fake([1, 1], [-1, 0], [3, 0]), {}, 0, 0)).toMatchObject({ distance: 1, count: 2, color: HINT_COLORS.one })
  })

  it('color follows distance', () => {
    expect(getHint(fake([2, 1]), {}, 0, 0).color).toBe(HINT_COLORS.two)
    expect(getHint(fake([0, 3]), {}, 0, 0).color).toBe(HINT_COLORS.three)
    expect(getHint(fake([4, 0]), {}, 0, 0)).toMatchObject({ distance: 0, count: 0, color: HINT_COLORS.safe })
  })
})

describe('dice combat', () => {
  const start = (): GameState => ({
    ...createGame(7),
    popup: null,
    fight: { key: '99,99', from: [0, 0], name: 'Uji', boss: false, hp: 50, maxHp: 50, bonus: 0, phase: 'attack', round: 0, dice: null, message: '' },
  })

  it('alternates turns, and damage = dice difference', () => {
    let state = start()
    for (let i = 0; i < 6 && state.fight!.phase !== 'lost'; i++) {
      const attacking = state.fight!.phase === 'attack'
      const next = reducer(state, { type: 'combat', move: 'roll' })
      const dice = next.fight!.dice!
      expect(dice.attacker).toBe(attacking ? 'player' : 'monster')
      expect(dice.damage).toBe(Math.max(0, dice.attack + dice.attackBonus - dice.defense - dice.defenseBonus))
      expect(attacking ? state.fight!.hp - next.fight!.hp : state.hp - next.hp).toBeLessThanOrEqual(dice.damage)
      state = next
    }
  })
})

describe('bag', () => {
  // player standing on a chest, popup closed
  const onChest = (bag: GameState['bag']): GameState => {
    const base = createGame(3)
    return { ...base, popup: null, bag, changed: { [key(base.x, base.y)]: Tile.Chest } }
  }
  const full = { shield: 1, boots: 1, rope: 1, lantern: 1, potion: 1, sword: 0, map: 0, antidote: 0, whetstone: 0, hook: 0, buckler: 0, greaves: 0, flare: 0, compass: 0 }

  it('cannot take a chest item when the bag is full, but can after freeing a slot', () => {
    let state = reducer(onChest(full), { type: 'pickup' })
    expect(bagCount(state)).toBe(5)
    expect(state.changed[key(state.x, state.y)]).toBe(Tile.Chest)
    expect(state.popup).toMatchObject({ type: 'chest', taken: false })

    state = reducer(reducer(state, { type: 'closePopup' }), { type: 'dropItem', item: 'shield' })
    expect(bagCount(state)).toBe(4)
    state = reducer(state, { type: 'pickup' })
    expect(bagCount(state)).toBe(5)
    expect(state.changed[key(state.x, state.y)]).toBe(Tile.Floor)
    expect(state.popup).toMatchObject({ taken: true })
  })
})

describe('keys and bosses', () => {
  it('locks the exit to an unvisited block until the boss key is held', () => {
    const base = createGame(5)
    const y = 4
    const state: GameState = { ...base, x: 8, y, changed: { [key(8, y)]: Tile.Floor, [key(9, y)]: Tile.Floor } }
    expect(reducer(state, { type: 'move', dir: [1, 0] }).x).toBe(8)
    expect(reducer({ ...state, keys: { '0,0': true } }, { type: 'move', dir: [1, 0] }).x).toBe(9)
  })

  it('every block has exactly one boss', () => {
    for (let seed = 0; seed < 60; seed++) {
      const world = new World(seed)
      for (let cx = -2; cx <= 2; cx++)
        for (let cy = -2; cy <= 2; cy++)
          expect(world.square(cx, cy).tiles.filter((t) => t === Tile.Boss)).toHaveLength(1)
    }
  })
})

describe('upgrades and treasure map', () => {
  it('upgrades change max HP, bag size and perks', () => {
    const state = createGame(1, { attack: 2, defense: 1, chance: 3, hp: 2, bag: 1 })
    expect(state).toMatchObject({ hp: 12, maxHp: 12, bagCap: 6, perks: { attack: 2, chance: 3 } })
  })

  it('a treasure map marks a chest, and the chest gives bonus score when taken', () => {
    const base = createGame(9)
    const chest = key(base.x + 1, base.y)
    let state: GameState = { ...base, popup: null, bag: { ...base.bag, map: 1 }, changed: { [chest]: Tile.Chest } }
    state = reducer(state, { type: 'useItem', item: 'map' })
    expect(state.treasure[chest]).toBe(true)
    expect(state.bag.map).toBe(0)
    state = reducer(reducer(state, { type: 'move', dir: [1, 0] }), { type: 'closePopup' })
    expect(state.stats.treasures).toBe(1)
    expect(computeScore(state)).toBeGreaterThanOrEqual(150)
  })
})

describe('boss fight', () => {
  it('defeating the boss gives the block key and opens the exit', () => {
    const base = createGame(11)
    const world = new World(11)
    const index = world.square(0, 0).tiles.indexOf(Tile.Boss)
    const [bx, by] = [index % SIZE, Math.floor(index / SIZE)]
    let state: GameState = { ...base, hp: 999, maxHp: 999, x: bx - 1, y: by, changed: { [key(bx - 1, by)]: Tile.Floor } }
    state = reducer(state, { type: 'move', dir: [1, 0] })
    expect(state.fight?.boss).toBe(true)
    for (let i = 0; i < 400 && state.fight && state.fight.phase !== 'won'; i++) state = reducer(state, { type: 'combat', move: 'roll' })
    expect(state.fight?.phase).toBe('won')
    state = reducer(state, { type: 'combat', move: 'finish' })
    expect(state.keys['0,0']).toBe(true)
    expect(state.stats.bosses).toBe(1)
    expect(state.changed[key(bx, by)]).toBe(Tile.Floor)
  })
})
