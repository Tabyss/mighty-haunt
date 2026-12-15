import { useEffect, useState, type Dispatch } from 'react'
import type { Action, CombatMove, Fight, GameState } from '../game/types'
import { Dice } from './Dice'
import { Modal } from './Modal'

const ROLL_MS = 600

/** random faces that flicker while the dice "roll" (animation only) */
function useRolling(round: number) {
  const [settled, setSettled] = useState(round)
  const [faces, setFaces] = useState([1, 6])
  const rolling = settled !== round

  useEffect(() => {
    if (!rolling) return
    const face = () => 1 + Math.floor(Math.random() * 6)
    const spin = setInterval(() => setFaces([face(), face()]), 80)
    const stop = setTimeout(() => setSettled(round), ROLL_MS)
    return () => {
      clearInterval(spin)
      clearTimeout(stop)
    }
  }, [round, rolling])

  return { rolling, faces }
}

export function FightDialog({ fight, state, dispatch }: { fight: Fight; state: GameState; dispatch: Dispatch<Action> }) {
  const { rolling, faces } = useRolling(fight.round)
  const { dice, phase } = fight
  const combat = (move: CombatMove) => () => dispatch({ type: 'combat', move })
  const playerAttacked = dice?.attacker === 'player'

  const over = phase === 'won' || phase === 'lost' || phase === 'fled'
  const actions = over
    ? [{ label: 'Continue', onClick: combat('finish'), disabled: rolling }]
    : phase === 'attack'
      ? [
          { label: 'Roll to attack', onClick: combat('roll'), disabled: rolling },
          { label: `Potion (${state.bag.potion})`, onClick: combat('potion'), disabled: rolling || !state.bag.potion },
          { label: 'Flee', onClick: combat('run'), disabled: rolling },
        ]
      : [{ label: 'Roll to defend', onClick: combat('roll'), disabled: rolling }]

  return (
    <Modal title={`${fight.boss ? "BOSS: " : ""}${fight.name}`.toUpperCase()} icon={fight.boss ? 'boss' : 'skull'} color="#e0303f" actions={actions}>
      {dice && (
        <div className="mb-2">
          <p className="mb-2 text-[8px]">{playerAttacked ? 'You attack' : 'The monster attacks'}</p>
          <div className="flex justify-center gap-8">
            <Dice value={rolling ? faces[0] : dice.attack} label={playerAttacked ? 'You' : 'Monster'} />
            <Dice value={rolling ? faces[1] : dice.defense} label={playerAttacked ? 'Monster' : 'You'} />
          </div>
          {!rolling && (
            <p className="mt-2 text-[7px] text-gold">
              {dice.attack}
              {dice.attackBonus > 0 && ` + ${dice.attackBonus}`} vs {dice.defense}
              {dice.defenseBonus > 0 && ` + ${dice.defenseBonus}`} = damage {dice.damage}
              {dice.lucky && ' · Lucky roll!'}
            </p>
          )}
        </div>
      )}
      <p aria-live="polite">{rolling ? 'Rolling...' : fight.message}</p>
      {/* HP is hidden until the dice stop, so the result is not spoiled */}
      <p className="mt-2 text-dim">
        Monster {rolling ? '?' : `${fight.hp}/${fight.maxHp}`} &nbsp; You {rolling ? '?' : state.hp}
      </p>
    </Modal>
  )
}
