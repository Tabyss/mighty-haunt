import { useCallback, useState } from 'react'

export const MIN_ZOOM = 0.5
export const MAX_ZOOM = 2.5
const STORAGE_KEY = 'mighty-haunt-zoom'

const clamp = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))

function loadZoom() {
  try {
    return clamp(Number(localStorage.getItem(STORAGE_KEY)) || 1)
  } catch {
    return 1
  }
}

export function useZoom() {
  const [zoom, setZoom] = useState(loadZoom)

  /** multiply the current zoom, e.g. 1.25 to zoom in, 0.8 to zoom out */
  const zoomBy = useCallback((factor: number) => {
    setZoom((current) => {
      const next = clamp(current * factor)
      try {
        localStorage.setItem(STORAGE_KEY, String(next))
      } catch {
        // tanpa simpanan pun zoom tetap jalan
      }
      return next
    })
  }, [])

  return [zoom, zoomBy] as const
}
