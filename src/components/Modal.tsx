import type { ReactNode } from 'react'
import type { SpriteName } from '../render/sprites'
import { PixelSprite } from './PixelSprite'

interface ModalProps {
  title: string
  icon: SpriteName
  color: string
  children: ReactNode
  actions: { label: string; onClick: () => void; disabled?: boolean }[]
}

export function Modal({ title, icon, color, children, actions }: ModalProps) {
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/80 p-4">
      <div role="dialog" aria-label={title} className="max-h-full w-85 max-w-full overflow-auto rounded-lg border-3 border-white bg-black p-3 text-center">
        <h2 className="text-[13px]">{title}</h2>
        <PixelSprite name={icon} color={color} className="mx-auto my-3 size-16" />
        <div>{children}</div>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {actions.map((action) => (
            <button key={action.label} className="btn" disabled={action.disabled} onClick={action.onClick}>
              {action.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
