import { useCallback, useRef, type ReactNode } from 'react'
import { useDismiss } from '../../../shared/hooks/useDismiss'
import { useFocusTrap } from '../../../shared/hooks/useFocusTrap'

/** A modal dialog: focus stays inside, Escape and a press outside close it, and the trigger takes focus back. */
export function DraftingDialog({
  open,
  titleId,
  title,
  onClose,
  trigger,
  children,
}: {
  open: boolean
  titleId: string
  title: string
  onClose: () => void
  /** Selector for the control that opened the dialog. */
  trigger: string
  children: ReactNode
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const close = useCallback(() => onClose(), [onClose])
  useDismiss(open, close, { panelRef, trigger })
  useFocusTrap(open, panelRef)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-xl border border-aura-border bg-white p-6 text-center shadow-xl dark:bg-aura-surface"
      >
        <h2 id={titleId} className="m-0 text-xl font-semibold">
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}
