/*
 * components/ui/ErrorBanner.tsx — Dismissible inline error alert.
 *
 * Displays a full-width red-tinted banner with an error message on the left
 * and an ✕ dismiss button on the right.
 *
 * Used in:
 *   App.tsx      — API / network errors below the search bar
 *   SaveUserInfo — form submission errors inside the modal
 *
 * Styling: .error-banner and .error-close classes live in App.css section 14.
 *
 * Props:
 *   message    {string}     — the error text to display
 *   onDismiss  {function}   — called when the user clicks ✕
 */

interface ErrorBannerProps {
  message:   string
  onDismiss: () => void
}

export default function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  return (
    <div className="error-banner" role="alert">
      <span>⚠ {message}</span>
      <button className="error-close" onClick={onDismiss} aria-label="Dismiss error">
        ✕
      </button>
    </div>
  )
}
