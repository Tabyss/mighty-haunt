import { BASE_BAG, BASE_MAX_HP, CHANCE_PER_LEVEL, NO_UPGRADES, SCORE, bossStats, monsterStats } from './balance'
import { DIRECTIONS, ITEMS, MONSTERS, SIZE } from './constants'
import { key, parseKey, squareOf } from './coords'
import { createRng, hash } from './random'
import { Tile, type Action, type CombatMove, type Fight, type GameState, type ItemId, type Point, type Upgrades } from './types'
import { dangerLevel, getWorld, isDanger } from './world'

export const level = (s: GameState) => Math.min(10, 1 + Math.floor(s.xp / 3))

export const computeScore = (s: GameState) =>
  (Object.keys(s.squares).length - 1) * SCORE.square +
  s.stats.bosses * SCORE.boss +
  s.stats.kills * SCORE.kill +
  s.stats.chests * SCORE.chest +
  s.stats.treasures * SCORE.treasure

export function createGame(seed: number, upgrades: Upgrades = NO_UPGRADES): GameState {
  const world = getWorld(seed)
  const [x, y] = world.square(0, 0).hub
  const maxHp = BASE_MAX_HP + upgrades.hp
  const s: GameState = {
    seed, rng: seed, x, y,
    hp: maxHp, maxHp, xp: 0, poison: 0, steps: 0,
    changed: {}, seen: {}, visited: {}, trail: {}, marks: {}, revealed: {},
    squares: { '0,0': true },
    bagCap: BASE_BAG + upgrades.bag,
    perks: { ...upgrades },
    keys: {}, treasure: {},
    stats: { kills: 0, bosses: 0, chests: 0, treasures: 0 },
    result: null,
    bag: { shield: 0, boots: 0, rope: 1, lantern: 1, potion: 1, sword: 0, map: 0 },
    log: ['You wake up in the dark. Defeat the boss, take its key, then find a door.'],
    fight: null, popup: null, flagMode: false, path: [],
  }
  visit(s)
  return s
}

// Everything below mutates a "draft": the state copy made by the reducer.

function visit(s: GameState) {
  getWorld(s.seed).loadAround(s.x, s.y)
  s.visited[key(s.x, s.y)] = true
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) s.seen[key(s.x + dx, s.y + dy)] = true
}

/** random integer 0..n-1 */
function roll(s: GameState, n: number) {
  s.rng = (s.rng + 1) | 0
  return Math.floor(createRng(s.rng)() * n)
}

function say(s: GameState, message: string) {
  s.log = [message, ...s.log].slice(0, 3)
}

function gainXp(s: GameState, amount: number) {
  const before = level(s)
  s.xp += amount
  if (level(s) > before) say(s, 'Level up! Your attack grows.')
}

function drinkPotion(s: GameState) {
  s.bag.potion--
  s.hp = Math.min(s.maxHp, s.hp + 4)
  s.poison = 0
}

export const bagCount = (s: GameState) => Object.values(s.bag).reduce((sum, n) => sum + n, 0)

/** A chest always holds the same item, decided by its position. */
export function chestItem(seed: number, x: number, y: number): ItemId {
  const ids = Object.keys(ITEMS) as ItemId[]
  return ids[hash(seed, x, y, 77) % ids.length]
}

/** Take the chest item at the player's tile. If the bag is full, the chest stays where it is. */
function collectChest(s: GameState) {
  const id = key(s.x, s.y)
  const item = chestItem(s.seed, s.x, s.y)
  const treasure = !!s.treasure[id]
  if (bagCount(s) >= s.bagCap) {
    s.popup = { type: 'chest', item, taken: false, treasure }
    say(s, `Bag full (${s.bagCap}/${s.bagCap}). The ${ITEMS[item].name} stays in the chest.`)
    return
  }
  s.bag[item]++
  s.changed[id] = Tile.Floor
  s.popup = { type: 'chest', item, taken: true, treasure }
  say(s, `Got ${ITEMS[item].name}.`)
  if (treasure) {
    delete s.treasure[id]
    s.stats.treasures++
    say(s, `Treasure found! +${SCORE.treasure} points.`)
  } else s.stats.chests++
  gainXp(s, 1)
}

/** @returns true if nothing happened, so auto-walk may continue */
function step(s: GameState, [dx, dy]: Point): boolean {
  const world = getWorld(s.seed)
  const x = s.x + dx
  const y = s.y + dy
  const id = key(x, y)
  const tile = world.tile(x, y, s.changed)
  s.seen[id] = true
  if (tile === Tile.Wall) return false
  if (s.marks[id]) {
    say(s, 'You marked that tile. Remove the mark (⚑) to pass.')
    return false
  }

  // leaving a block for one you have not entered yet needs this block's key
  const [fromCx, fromCy] = squareOf(s.x, s.y)
  const [toCx, toCy] = squareOf(x, y)
  if ((toCx !== fromCx || toCy !== fromCy) && !s.squares[key(toCx, toCy)] && !s.keys[key(fromCx, fromCy)]) {
    say(s, "The door is locked. Defeat this block's boss to get the key.")
    return false
  }

  const from: Point = [s.x, s.y]
  const fromId = key(...from)
  s.x = x
  s.y = y
  s.steps++
  s.trail[fromId < id ? `${fromId}|${id}` : `${id}|${fromId}`] = true
  visit(s)
  let calm = true

  if (s.poison > 0 && s.steps % 2 === 0) {
    s.poison--
    s.hp--
    say(s, 'The poison hurts. HP -1.')
    calm = false
  }

  if (tile === Tile.Arrow) {
    calm = false
    s.changed[id] = Tile.Floor
    if (s.bag.shield) {
      s.bag.shield--
      say(s, 'Poison arrow! Your shield blocked it.')
    } else {
      s.hp -= 2
      s.poison = 3
      say(s, 'Poison arrow! HP -2 and you are poisoned.')
    }
  } else if (tile === Tile.Spike) {
    calm = false
    s.revealed[id] = true
    if (s.bag.boots) {
      s.bag.boots--
      say(s, 'Spike floor! Your iron boots protect you.')
    } else {
      s.hp -= 2
      say(s, 'Spike floor! HP -2.')
    }
  } else if (tile === Tile.Pit) {
    calm = false
    s.revealed[id] = true
    s.marks[id] = true
    ;[s.x, s.y] = from
    if (s.bag.rope) {
      s.bag.rope--
      say(s, 'Pit! Your rope saved you.')
    } else {
      s.hp -= 4
      say(s, 'Pit! You barely climb back up. HP -4.')
    }
  } else if (tile === Tile.Chest) {
    calm = false
    collectChest(s)
  }

  const [cx, cy] = squareOf(s.x, s.y)
  if (!s.squares[key(cx, cy)]) {
    s.squares[key(cx, cy)] = true
    say(s, `Entered ${world.name(cx, cy)}.`)
    gainXp(s, 2)
  }

  if (s.hp > 0 && (tile === Tile.Monster || tile === Tile.Boss)) {
    calm = false
    const boss = tile === Tile.Boss
    const stats = boss ? bossStats(dangerLevel(cx, cy)) : monsterStats(dangerLevel(cx, cy))
    s.fight = {
      key: id, from,
      name: boss ? world.bossName(cx, cy) : MONSTERS[roll(s, MONSTERS.length)],
      boss,
      hp: stats.hp, maxHp: stats.hp,
      bonus: stats.bonus,
      phase: 'attack',
      round: 0,
      dice: null,
      message: boss ? 'The boss guards the key! Roll the dice to attack.' : 'A monster blocks your way! Roll the dice to attack.',
    }
  }
  return calm && s.hp > 0
}

export const attackBonus = (s: GameState) => s.bag.sword * 2 + Math.floor(level(s) / 3) + s.perks.attack

const die6 = (s: GameState) => roll(s, 6) + 1

/** your dice: with the Chance upgrade you sometimes roll twice and keep the higher one */
function playerDie(s: GameState): [value: number, lucky: boolean] {
  const first = die6(s)
  if (roll(s, 100) >= s.perks.chance * CHANCE_PER_LEVEL) return [first, false]
  const second = die6(s)
  return [Math.max(first, second), second > first]
}

/** Attacker and defender both roll a die. Damage = the difference, at least 0. */
function exchange(s: GameState, fight: Fight) {
  const byPlayer = fight.phase === 'attack'
  const attackBonus_ = byPlayer ? attackBonus(s) : fight.bonus
  const defenseBonus = byPlayer ? 0 : s.perks.defense
  const [attack, attackLucky] = byPlayer ? playerDie(s) : [die6(s), false]
  const [defense, defenseLucky] = byPlayer ? [die6(s), false] : playerDie(s)
  const damage = Math.max(0, attack + attackBonus_ - (defense + defenseBonus))
  fight.dice = {
    attacker: byPlayer ? 'player' : 'monster',
    attack, attackBonus: attackBonus_, defense, defenseBonus, damage,
    lucky: attackLucky || defenseLucky,
  }
  fight.round++

  if (byPlayer) {
    fight.hp = Math.max(0, fight.hp - damage)
    fight.message = damage ? `Hit! Monster -${damage}.` : 'The monster blocked your attack.'
    fight.phase = 'defend'
  } else {
    s.hp = Math.max(0, s.hp - damage)
    fight.message = damage ? `The monster hits you! HP -${damage}.` : 'You blocked the attack.'
    fight.phase = s.hp ? 'attack' : 'lost'
  }

  if (!fight.hp) {
    fight.phase = 'won'
    fight.message = `${fight.name} is defeated!`
    s.changed[fight.key] = Tile.Floor
    delete s.revealed[fight.key]
    say(s, `${fight.name} defeated.`)
    if (fight.boss) {
      const [bx, by] = parseKey(fight.key)
      s.keys[key(...squareOf(bx, by))] = true
      s.stats.bosses++
      fight.message = `${fight.name} is defeated! You got the key.`
      say(s, 'You got the key! The exits of this block are open.')
      gainXp(s, 5)
    } else {
      s.stats.kills++
      gainXp(s, 2)
    }
  }
}

function combat(s: GameState, move: CombatMove) {
  if (!s.fight) return
  const fight: Fight = { ...s.fight }
  const over = fight.phase === 'won' || fight.phase === 'lost' || fight.phase === 'fled'

  if (move === 'finish') {
    if (over) s.fight = null
    return
  }
  if (over) return

  if (move === 'roll') {
    exchange(s, fight)
  } else if (fight.phase !== 'attack') {
    return // potion and flee only on your turn
  } else if (move === 'potion') {
    if (!s.bag.potion) return
    drinkPotion(s)
    fight.dice = null
    fight.phase = 'defend'
    fight.message = "You drink a potion. Now it is the monster's turn."
  } else {
    const [value] = playerDie(s)
    fight.dice = null
    fight.round++
    if (value >= 3) {
      ;[s.x, s.y] = fight.from
      s.revealed[fight.key] = true
      fight.phase = 'fled'
      fight.message = `Escape roll: ${value}. You got away!`
      say(s, 'You escaped.')
    } else {
      fight.phase = 'defend'
      fight.message = `Escape roll: ${value}. Failed, you need 3 or higher.`
    }
  }
  s.fight = fight
}

function useItem(s: GameState, item: ItemId) {
  if (!s.bag[item]) return
  if (item === 'potion') {
    drinkPotion(s)
    say(s, 'You drink a potion.')
  } else if (item === 'lantern') {
    s.bag.lantern--
    const world = getWorld(s.seed)
    for (let dx = -2; dx <= 2; dx++)
      for (let dy = -2; dy <= 2; dy++) {
        const id = key(s.x + dx, s.y + dy)
        s.seen[id] = true
        if (isDanger(world.tile(s.x + dx, s.y + dy, s.changed))) s.revealed[id] = true
      }
    say(s, 'The lantern glows. Nearby traps are revealed.')
  } else if (item === 'map') {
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
  } else {
    say(s, `${ITEMS[item].name} is used automatically when needed.`)
  }
}

function toggleMark(s: GameState, [x, y]: Point) {
  const id = key(x, y)
  if (s.visited[id] || (s.seen[id] && getWorld(s.seed).tile(x, y, s.changed) === Tile.Wall)) return
  if (s.marks[id]) delete s.marks[id]
  else s.marks[id] = true
}

/** BFS over visited tiles, for tap-to-walk */
export function findPath(s: GameState, [tx, ty]: Point): Point[] {
  if (!s.seen[key(tx, ty)]) return []
  const queue: { x: number; y: number; path: Point[] }[] = [{ x: s.x, y: s.y, path: [] }]
  const done = new Set([key(s.x, s.y)])
  for (let i = 0; i < queue.length; i++) {
    const { x, y, path } = queue[i]
    if (x === tx && y === ty) return path
    for (const [dx, dy] of DIRECTIONS) {
      const nx = x + dx
      const ny = y + dy
      const id = key(nx, ny)
      if (done.has(id)) continue
      if ((nx === tx && ny === ty) || (s.visited[id] && !s.revealed[id])) {
        done.add(id)
        queue.push({ x: nx, y: ny, path: [...path, [dx, dy]] })
      }
    }
  }
  return []
}

export function reducer(state: GameState, action: Action): GameState {
  if (action.type === 'new') return createGame(action.seed, action.upgrades)

  const s: GameState = {
    ...state,
    bag: { ...state.bag },
    changed: { ...state.changed },
    seen: { ...state.seen },
    visited: { ...state.visited },
    trail: { ...state.trail },
    marks: { ...state.marks },
    revealed: { ...state.revealed },
    squares: { ...state.squares },
    keys: { ...state.keys },
    treasure: { ...state.treasure },
    stats: { ...state.stats },
  }
  const dead = s.hp <= 0
  const busy = dead || s.fight !== null || s.popup !== null

  switch (action.type) {
    case 'move':
      if (busy) return state
      s.path = []
      if (s.flagMode) {
        s.flagMode = false
        toggleMark(s, [s.x + action.dir[0], s.y + action.dir[1]])
      } else step(s, action.dir)
      break
    case 'walkTo':
      if (busy) return state
      s.path = findPath(s, action.target)
      break
    case 'tick': {
      const [next, ...rest] = s.path
      if (busy || !next) return state
      s.path = step(s, next) ? rest : []
      break
    }
    case 'combat':
      combat(s, action.move)
      break
    case 'useItem':
      if (busy) return state
      useItem(s, action.item)
      break
    case 'dropItem':
      if (busy || !s.bag[action.item]) return state
      s.bag[action.item]--
      say(s, `You dropped the ${ITEMS[action.item].name}.`)
      break
    case 'pickup':
      if (busy || getWorld(s.seed).tile(s.x, s.y, s.changed) !== Tile.Chest) return state
      collectChest(s)
      break
    case 'toggleFlagMode':
      s.flagMode = !s.flagMode
      break
    case 'toggleMark':
      if (busy) return state
      toggleMark(s, action.target)
      break
    case 'help':
      if (busy) return state
      s.popup = { type: 'help' }
      s.path = []
      break
    case 'closePopup':
      s.popup = null
      break
    case 'settle':
      s.result = action.result
      break
  }

  if (s.hp <= 0) {
    s.hp = 0
    s.popup = null
    s.path = []
  }
  return s
}
