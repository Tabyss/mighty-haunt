import { useRef, useState } from 'react'
import { soulsFor, UPGRADES, type UpgradeId } from '../game/balance'
import { loadMeta, saveMeta, type Meta } from '../game/meta'
import type { RunResult } from '../game/types'

export function useMeta() {
  const [meta, setMeta] = useState(loadMeta)
  const latest = useRef(meta)

  const commit = (next: Meta) => {
    latest.current = next
    setMeta(next)
    saveMeta(next)
  }

  const buy = (id: UpgradeId) => {
    const m = latest.current
    const level = m.upgrades[id]
    const cost = UPGRADES[id].cost(level)
    if (level >= UPGRADES[id].max || m.souls < cost) return
    commit({ ...m, souls: m.souls - cost, upgrades: { ...m.upgrades, [id]: level + 1 } })
  }

  /** bank the souls and best score of a finished run */
  const settle = (score: number): RunResult => {
    const m = latest.current
    const souls = soulsFor(score)
    const isBest = score > m.best
    const best = Math.max(m.best, score)
    commit({ ...m, souls: m.souls + souls, best, runs: m.runs + 1 })
    return { score, souls, best, isBest }
  }

  return { meta, buy, settle }
}
