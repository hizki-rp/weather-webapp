/*
 * components/ui/Modal.tsx — Generic modal overlay.
 *
 * Renders a semi-transparent backdrop that covers the entire viewport,
 * with a centred card on top. Clicking the backdrop closes the modal.
 * Clicking inside the card does NOT close it (stopPropagation).
 *
 * Used in:
 *   App.tsx — wraps the SaveUserInfo form when the (i) button is clicked
 *
 * Styling: .modal-backdrop and .modal-card classes live in App.css section 17.
 *
 * Props:
 *   children  {ReactNode}  — content to display inside the card
 *   onClose   {function}   — called when the backdrop is clicked
 */

import { type ReactNode } from 'react'

interface ModalProps {
  children: ReactNode
  onClose:  () => void
}

export default function Modal({ children, onClose }: ModalProps) {
  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      {/*
       * stopPropagation prevents clicks inside the card from bubbling to the
       * backdrop handler and accidentally closing the modal mid-interaction.
       */}
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}
