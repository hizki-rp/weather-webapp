/*
 * components/ui/Button.tsx — Generic reusable button.
 *
 * Extends the native <button> element with two extra props:
 *
 *   loading   {boolean}    — shows a Spinner and disables the button while true
 *   leftIcon  {ReactNode}  — optional icon rendered before the label text
 *
 * Visual styling comes entirely from the CSS class passed via className,
 * so this component works with any of the app's existing button styles:
 *   className="search-btn"     (solid search bar button)
 *   className="location-btn"   (outlined My-location button)
 *   className="action-btn"     (ghost icon buttons: ↻ 🗑)
 *   className="sui-save-btn"   (form save button in the modal)
 *
 * The button is automatically disabled while loading is true — callers do
 * not need to also pass disabled={loading}.
 *
 * Usage examples:
 *   <Button className="search-btn" loading={fetching}>Search</Button>
 *   <Button className="location-btn" leftIcon={<span>◎</span>}>My location</Button>
 *   <Button className="action-btn" onClick={() => deleteRow(id)}>🗑</Button>
 */

import { type ButtonHTMLAttributes, type ReactNode } from 'react'
import Spinner from './Spinner'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?:  boolean
  leftIcon?: ReactNode
}

export default function Button({
  loading,
  leftIcon,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button {...rest} disabled={disabled || loading}>
      {/*
       * Show the spinner in place of the leftIcon while loading.
       * This keeps the button width stable (icon → spinner, same space).
       */}
      {loading ? <Spinner size="sm" /> : leftIcon}
      {children}
    </button>
  )
}
