import { useEffect, useRef, useState } from 'react'
import { BagPanel } from './components/BagPanel'
import { CoordsBadge } from './components/CoordsBadge'
import { DangerIndicator } from './components/DangerIndicator'
import { DPad } from './components/DPad'
import { GameCanvas } from './components/GameCanvas'
import { GameDialogs } from './components/GameDialogs'
import { MenuScreen } from './components/MenuScreen'
import { StatusPanel } from './components/StatusPanel'
import { ZoomControls } from './components/ZoomControls'
import { ITEMS } from './game/constants'
import { bagCount, chestItem, computeScore } from './game/engine'
import { getHint } from './game/hint'
import { randomSeed } from './game/storage'
import { Tile } from './game/types'
import { getWorld } from './game/world'
import { useGame } from './hooks/useGame'
import { useKeyboard } from './hooks/useKeyboard'
import { useMeta } from './hooks/useMeta'
import { useZoom } from './hooks/useZoom'

export default function App() {
  const { meta, buy, settle } = useMeta()
  const [state, dispatch] = useGame(meta.upgrades)
  const [screen, setScreen] = useState<'menu' | 'game'>('menu')
  const [zoom, zoomBy] = useZoom()
  const [bagOpen, setBagOpen] = useState(false)
  const settledSeed = useRef<number | null>(null)
  useKeyboard(dispatch, zoomBy, screen === 'game')

  // bank souls and best score once, when a run ends
  useEffect(() => {
    if (state.hp > 0 || state.result || settledSeed.current === state.seed) return
    settledSeed.current = state.seed
    dispatch({ type: 'settle', result: settle(computeScore(state)) })
  }, [state, settle, dispatch])

  const inProgress = state.hp > 0 && state.steps > 0

  const startRun = () => {
    // abandoning a run still counts its score
    if (inProgress) settle(computeScore(state))
    dispatch({ type: 'new', seed: randomSeed(), upgrades: meta.upgrades })
    setBagOpen(false)
    setScreen('game')
  }

  if (screen === 'menu')
    return <MenuScreen meta={meta} canContinue={inProgress} onContinue={() => setScreen('game')} onNew={startRun} onBuy={buy} />

  const world = getWorld(state.seed)
  const hint = getHint(world, state.changed, state.x, state.y)
  const count = bagCount(state)
  const full = count >= state.bagCap
  const chestHere = state.hp > 0 && world.tile(state.x, state.y, state.changed) === Tile.Chest ? chestItem(state.seed, state.x, state.y) : null

  return (
    <main className="fixed inset-0 overflow-hidden">
      <GameCanvas state={state} dispatch={dispatch} zoom={zoom} zoomBy={zoomBy} />
      <CoordsBadge x={state.x} y={state.y} />
      <DangerIndicator hint={hint} />
      <StatusPanel state={state} />

      {/* floating controls; the wrapper ignores pointer events so the map stays tappable */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-2 pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] *:pointer-events-auto">
        <div aria-live="polite" className="pointer-events-none! max-w-md self-start rounded-md bg-black/70 p-1.5 text-[8px] text-dim">
          {state.log.map((message, i) => (
            <p key={i} className={i === 0 ? 'text-white' : ''}>
              {message}
            </p>
          ))}
        </div>

        {chestHere && (
          <button className="btn self-center bg-black" disabled={full} onClick={() => dispatch({ type: 'pickup' })}>
            {full ? `Bag full: can't take ${ITEMS[chestHere].name}` : `Pick up ${ITEMS[chestHere].name}`}
          </button>
        )}

        <div className="flex items-end justify-between gap-3">
          <DPad dispatch={dispatch} />
          <div className="relative ml-auto flex w-28 flex-col gap-1.5">
            {bagOpen && <BagPanel bag={state.bag} cap={state.bagCap} dispatch={dispatch} />}
            <button className={`btn bg-black ${full ? 'text-blood' : ''}`} aria-expanded={bagOpen} onClick={() => setBagOpen(!bagOpen)}>
              Bag {count}/{state.bagCap}
            </button>
            <button
              className={`btn ${state.flagMode ? 'bg-white text-black' : 'bg-black'}`}
              aria-pressed={state.flagMode}
              title="Mark trap (F)"
              onClick={() => dispatch({ type: 'toggleFlagMode' })}
            >
              ⚑ Mark
            </button>
            <button className="btn bg-black" onClick={() => dispatch({ type: 'help' })}>
              ? Help
            </button>
            <button className="btn bg-black" onClick={() => setScreen('menu')}>
              Menu
            </button>
            <ZoomControls zoom={zoom} zoomBy={zoomBy} />
          </div>
        </div>
      </div>
      <GameDialogs state={state} dispatch={dispatch} upgrades={meta.upgrades} onMenu={() => setScreen('menu')} />
    </main>
  )
}
