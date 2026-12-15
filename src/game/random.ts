export function hash(...values: number[]): number {
  let h = 0
  for (const v of values) {
    h = Math.imul(h ^ (v | 0), 0x5bd1e995)
    h ^= h >>> 15
  }
  h = Math.imul(h, 0x27d4eb2d)
  return (h ^ (h >>> 16)) >>> 0
}

/** mulberry32 */
export function createRng(seed: number): () => number {
  let s = seed
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
