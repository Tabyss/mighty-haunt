import { MAX_ZOOM, MIN_ZOOM } from '../hooks/useZoom'

export function ZoomControls({ zoom, zoomBy }: { zoom: number; zoomBy: (factor: number) => void }) {
  return (
    <div className="flex w-full gap-1.5">
      <button className="btn h-9 flex-1 bg-black p-0!" aria-label="Zoom in" disabled={zoom >= MAX_ZOOM} onClick={() => zoomBy(1.25)}>
        +
      </button>
      <button className="btn h-9 flex-1 bg-black p-0!" aria-label="Zoom out" disabled={zoom <= MIN_ZOOM} onClick={() => zoomBy(0.8)}>
        -
      </button>
    </div>
  )
}
