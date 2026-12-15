import { SIZE } from './constants'
import type { Point } from './types'

export const key = (x: number, y: number) => `${x},${y}`
export const parseKey = (k: string) => k.split(',').map(Number) as Point
export const mod = (a: number, n: number) => ((a % n) + n) % n
export const squareOf = (x: number, y: number): Point => [Math.floor(x / SIZE), Math.floor(y / SIZE)]
