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

/** detects mobile/touch environment vs desktop keyboard environment */
function useIsMobileEnv() {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false
    const smallViewport = window.innerWidth < 768
    const touchPoints = (navigator.maxTouchPoints ?? 0) > 0
    return (coarsePointer && smallViewport) || (touchPoints && smallViewport)
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mqCoarse = window.matchMedia?.('(pointer: coarse)')
    const mqSmall = window.matchMedia?.('(max-width: 767px)')

    const update = () => {
      const coarse = mqCoarse?.matches ?? false
      const small = mqSmall?.matches ?? window.innerWidth < 768
      const touch = (navigator.maxTouchPoints ?? 0) > 0
      setIsMobile((coarse && small) || (touch && small))
    }

    update()
    mqCoarse?.addEventListener?.('change', update)
    mqSmall?.addEventListener?.('change', update)
    window.addEventListener('resize', update)
    return () => {
      mqCoarse?.removeEventListener?.('change', update)
      mqSmall?.removeEventListener?.('change', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return isMobile
}

export function FightDialog({ fight, state, dispatch }: { fight: Fight; state: GameState; dispatch: Dispatch<Action> }) {
  const { rolling, faces } = useRolling(fight.round)
  const isMobile = useIsMobileEnv()
  const { dice, phase } = fight
  const combat = (move: CombatMove) => () => dispatch({ type: 'combat', move })
  const playerAttacked = dice?.attacker === 'player'

  const over = phase === 'won' || phase === 'lost' || phase === 'fled'
  const canPotion = !rolling && Boolean(state.bag.potion)

  const keyHint = (hint: string) => (isMobile ? '' : ` ${hint}`)

  const actions = over
    ? [{ label: `Continue${keyHint('[Enter]')}`, onClick: combat('finish'), disabled: rolling }]
    : phase === 'attack'
      ? [
          { label: `Roll to attack${keyHint('[Enter]')}`, onClick: combat('roll'), disabled: rolling },
          { label: `Potion (${state.bag.potion})${keyHint('[P]')}`, onClick: combat('potion'), disabled: rolling || !state.bag.potion },
          { label: `Flee${keyHint('[F]')}`, onClick: combat('run'), disabled: rolling },
        ]
      : [{ label: `Roll to defend${keyHint('[Enter]')}`, onClick: combat('roll'), disabled: rolling }]

  useEffect(() => {
    if (isMobile || rolling) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return

      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return
      }

      const key = e.key.toLowerCase()

      if (over) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          dispatch({ type: 'combat', move: 'finish' })
        }
        return
      }

      if (phase === 'attack') {
        if (e.key === 'Enter' || e.key === ' ' || key === 'r') {
          e.preventDefault()
          dispatch({ type: 'combat', move: 'roll' })
        } else if (key === 'p' && canPotion) {
          e.preventDefault()
          dispatch({ type: 'combat', move: 'potion' })
        } else if (key === 'f' || e.key === 'Escape') {
          e.preventDefault()
          dispatch({ type: 'combat', move: 'run' })
        }
        return
      }

      if (e.key === 'Enter' || e.key === ' ' || key === 'r') {
        e.preventDefault()
        dispatch({ type: 'combat', move: 'roll' })
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isMobile, rolling, over, phase, canPotion, dispatch])

  return (
    <Modal title={`${fight.boss ? 'BOSS: ' : ''}${fight.name}`.toUpperCase()} icon={fight.boss ? 'boss' : 'skull'} color="#e0303f" actions={actions}>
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