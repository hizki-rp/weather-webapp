/*
 * components/ui/Spinner.tsx — Reusable loading spinner.
 *
 * Two sizes:
 *   "sm"  — inline, 14 px ring — used inside buttons (e.g. Search button)
 *   "lg"  — centred, 44 px ring — used in the full-page loading placeholder
 *
 * The actual animation is defined in App.css (.spinner / .spinner-large).
 * This component just renders the correct element with the right class.
 */

interface SpinnerProps {
  /** 'sm' for inline button use; 'lg' for full-page placeholder */
  size?: 'sm' | 'lg'
}

export default function Spinner({ size = 'sm' }: SpinnerProps) {
  return <span className={size === 'lg' ? 'spinner-large' : 'spinner'} aria-hidden="true" />
}
