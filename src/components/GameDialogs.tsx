import type { Dispatch } from 'react'
import { ITEMS } from '../game/constants'
import { computeScore } from '../game/engine'
import { randomSeed } from '../game/storage'
import type { Action, GameState, Upgrades } from '../game/types'
import { FightDialog } from './FightDialog'
import { Legend } from './Legend'
import { Modal } from './Modal'

interface Props {
  state: GameState
  dispatch: Dispatch<Action>
  upgrades: Upgrades
  onMenu: () => void
}

export function GameDialogs({ state, dispatch, upgrades, onMenu }: Props) {
  const { fight, popup } = state
  const close = () => dispatch({ type: 'closePopup' })

  // the last roll stays visible before the death screen
  if (fight) return <FightDialog key={fight.key} fight={fight} state={state} dispatch={dispatch} />

  if (state.hp <= 0) {
    const score = computeScore(state)
    const result = state.result
    return (
      <Modal
        title="YOU DIED"
        icon="skull"
        color="#fff"
        actions={[
          { label: 'Play again', onClick: () => dispatch({ type: 'new', seed: randomSeed(), upgrades }) },
          { label: 'Menu', onClick: onMenu },
        ]}
      >
        Score: {score}
        {result?.isBest && <b className="text-gold"> NEW BEST!</b>}
        <br />
        Blocks explored: {Object.keys(state.squares).length}
        <br />
        Bosses: {state.stats.bosses} &nbsp; Monsters: {state.stats.kills}
        <br />
        <br />
        {result ? (
          <span className="text-gold">
            +{result.souls} souls · best {result.best}
          </span>
        ) : (
          '...'
        )}
      </Modal>
    )
  }

  if (popup?.type === 'chest')
    return (
      <Modal
        title={popup.treasure ? 'TREASURE FOUND' : 'TREASURE CHEST'}
        icon="chest"
        color="#ffe66d"
        actions={[{ label: popup.taken ? 'Take' : 'OK', onClick: close }]}
      >
        {popup.taken ? (
          <>
            You got <b>{ITEMS[popup.item].name}</b>: {ITEMS[popup.item].description}.
            {popup.treasure && <span className="text-gold"> Bonus points!</span>}
          </>
        ) : (
          <>
            Your bag is full ({state.bagCap}/{state.bagCap}), so the <b>{ITEMS[popup.item].name}</b> stays here. Use or drop an item, then press Pick up.
          </>
        )}
      </Modal>
    )

  if (popup?.type === 'help')
    return (
      <Modal title="HOW TO PLAY" icon="face" color="#fff" actions={[{ label: 'Close', onClick: close }]}>
        Move one tile with WASD / arrow keys, or tap the map.
        <br />
        <br />
        Your face color shows the distance to danger. The dots beside the map count the dangers.
        <br />
        <br />
        Every block has a boss. Defeat it to get the key, then the exits open.
        <br />
        <br />
        Combat: roll dice in turns. Damage = attack die minus defense die.
        <br />
        <br />
        Your bag holds {state.bagCap} items. If it is full, chest items stay on the floor until you free a slot.
        <br />
        <br />
        <Legend />
      </Modal>
    )

  return null
}
