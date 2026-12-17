# The Mighty Haunt

Find the safe path through an endless dark dungeon. React + TypeScript + Vite + Tailwind.

## How to play

- Player color: white is safe, blue 3 tiles, yellow 2 tiles, red 1 tile (diagonals count as 1 tile).
- Dots beside the map: how many dangers are at the nearest distance. Top-left shows your block as `x,y`.
- Every block (9x9 square) has a boss. Beat it to get the key; without the key you cannot leave for a new block.
- Treasure map (bag item): marks the nearest chest. Opening it gives bonus score.
- Bag: 5 items by default. If it is full a chest keeps its item; press "Pick up" once you have a free slot.
- Score becomes souls when a run ends. Spend souls on permanent upgrades in the menu.

## Balance (all numbers live in `src/game/balance.ts`)

Combat is dice vs dice, in turns:

```
damage = max(0, attacker die + attacker bonus - (defender die + defender bonus))
```

| | Value |
|---|---|
| Your attack bonus | swords x 2 + floor(level / 3) + Attack upgrade |
| Your defense bonus | Defense upgrade |
| Chance upgrade | +8% per level that your roll is rolled twice and the higher die is kept |
| Monster | HP `2 + floor(danger / 2)`, bonus `floor((danger - 2) / 3)` |
| Boss | HP `4 + danger`, bonus `floor(danger / 3)` |
| Score | 100 per new block, 150 per boss, 20 per monster, 10 per chest, 150 per treasure |
| Souls | score / 25 |
| Upgrades | Attack, Defense (max 5, 10 x next level souls), Chance (max 5, 12 x), Vitality +1 max HP (max 5, 8 x), Bag +1 slot (max 3, 15 x) |

## Run

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev      # open the address printed in the terminal
npm test         # safe-route and engine tests
npm run build    # production build in dist/
```

## Structure

| Folder | Contents |
|---|---|
| `src/game` | game rules without React: map generator, hints, traps, combat, saving |
| `src/game/items.ts` | **every item in one file** (rope, potion, shield...): icon, stats and behaviour per item |
| `src/render` | canvas map drawing and 16x16 pixel sprites |
| `src/components` | floating HUD, bag, arrows, dialogs |
| `src/hooks` | game state, keyboard, zoom |

## Tweaking

- Square size and load radius: `SIZE`, `LOAD_RADIUS` in `src/game/constants.ts` (the generator in `world.ts` still assumes `SIZE` = 9).
- Bag size: `BAG_CAPACITY` in `src/game/constants.ts`.
- Trap and monster odds: the `generate` function in `src/game/world.ts`.
- New item: copy one block in `src/game/items.ts`, give it a name, 16x16 icon, `use` / `guard` / `attack`, and add it at the END of `ITEMS`. Bag, chests, icons and engine pick it up automatically.
- Sprites: all icons and map tiles are 16x16 (`X` = pixel). Use `sym([...])` to write only the left 8 columns of a symmetric sprite. `npm test` checks every sprite is 16x16.
