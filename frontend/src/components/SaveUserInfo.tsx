/*
 * components/SaveUserInfo.tsx — User profile form: create, update, and delete.
 *
 * ── Three modes ────────────────────────────────────────────────────────────
 *  CREATE  — no profile in localStorage → empty form, "Save Profile" button
 *  EDIT    — profile found in localStorage → pre-filled form, "Update Profile"
 *            button + "Delete Profile" button below
 *  CONFIRM DELETE — after "Delete Profile" is clicked → shows a confirmation
 *            row before actually deleting (prevents accidental deletes)
 *
 * ── LocalStorage ───────────────────────────────────────────────────────────
 *  After a successful save the profile is stored under 'skylight_user' so:
 *    • The form pre-fills on next open (no DB round-trip on mount)
 *    • App.tsx can read hasProfile to highlight the header button
 *    • Email is shown read-only in edit mode (it's the unique identifier)
 *
 * ── PHP endpoints used ─────────────────────────────────────────────────────
 *  POST /api/save_user.php    — insert or update (ON DUPLICATE KEY UPDATE)
 *  POST /api/delete_user.php  — delete by id; searches become anonymous (SET NULL FK)
 *
 * Styling: .sui-* classes in App.css § 18
 */

import { useState, useEffect } from 'react'
import Button from './ui/Button'
import { API_BASE } from '../constants/config'
import { getClientId } from '../utils/clientId'

/* ── Prop types ──────────────────────────────────────────────────────── */
interface SaveUserInfoProps {
  /** Unit to pre-select when no stored profile exists. */
  defaultUnit?: string
  /** Called with the saved unit string after a successful save/update. */
  onSave?: (unit: string) => void
  /** Called when the user closes the modal (Cancel / Close button). */
  onClose?: () => void
}

/* Shape of the profile record kept in localStorage */
interface StoredUser {
  id:    number
  name:  string
  email: string
  unit:  string
}

const STORAGE_KEY = 'skylight_user'

export default function SaveUserInfo({
  defaultUnit = 'F',
  onSave,
  onClose,
}: SaveUserInfoProps) {

  /* ── Form field state ──────────────────────────────────────────────── */
  const [name,  setName]  = useState('')
  const [email, setEmail] = useState('')
  const [unit,  setUnit]  = useState(defaultUnit)

  /*
   * existingId — null means "create" mode; a number means "edit" mode.
   * Set from localStorage on mount, then updated after each successful save.
   */
  const [existingId, setExistingId] = useState<number | null>(null)

  /* ── Async / UI state ──────────────────────────────────────────────── */
  const [loading,       setLoading]       = useState(false)   // save in flight
  const [deleting,      setDeleting]      = useState(false)   // delete in flight
  const [confirmDelete, setConfirmDelete] = useState(false)   // show confirm row
  const [success,       setSuccess]       = useState('')
  const [error,         setError]         = useState('')


  /* ── On mount: load any stored profile to pre-fill the form ─────────── */
  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    try {
      const stored = JSON.parse(raw) as StoredUser
      setName(stored.name  || '')
      setEmail(stored.email || '')
      setUnit(stored.unit  || defaultUnit)
      setExistingId(stored.id)
    } catch {
      /* Corrupted data — silently ignore and show the empty create form */
    }
  }, [defaultUnit])

  /* Derived flag so JSX stays readable */
  const isEditing = existingId !== null


  /* ── Save / Update ────────────────────────────────────────────────── */
  async function handleSubmit(e: { preventDefault(): void }) {
    e.preventDefault()
    setError('')
    setSuccess('')

    /* Client-side validation */
    if (!name.trim()) {
      setError('Please enter your name.')
      return
    }
    if (!email.trim()) {
      setError('Please enter your email address.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address (e.g. alice@example.com).')
      return
    }

    setLoading(true)
    try {
      const res  = await fetch(`${API_BASE}/save_user.php`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        /* cid links this profile to the current browser session */
        body:    JSON.stringify({ name: name.trim(), email: email.trim(), unit, cid: getClientId() }),
      })
      const data = await res.json() as { success: boolean; userId?: number; error?: string }

      if (!data.success) {
        setError(data.error || 'Failed to save. Please try again.')
        return
      }

      /*
       * Persist the profile in localStorage so the form pre-fills on next open
       * and App.tsx can show the "active" state on the header profile button.
       */
      const saved: StoredUser = {
        id:    data.userId ?? existingId ?? 0,
        name:  name.trim(),
        email: email.trim(),
        unit,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
      setExistingId(saved.id)

      setSuccess(isEditing
        ? `Profile updated! Hello, ${saved.name}.`
        : `Profile saved! Welcome, ${saved.name}.`
      )
      setTimeout(() => { if (onSave) onSave(unit) }, 1800)

    } catch {
      setError('Could not connect to the server. Check: ' + API_BASE)
    } finally {
      setLoading(false)
    }
  }


  /* ── Delete ────────────────────────────────────────────────────────── */
  async function handleDelete() {
    if (!existingId) return
    setDeleting(true)
    setError('')
    try {
      const res  = await fetch(`${API_BASE}/delete_user.php`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        /* cid verifies the delete request comes from the profile owner */
        body:    JSON.stringify({ id: existingId, cid: getClientId() }),
      })
      const data = await res.json() as { success: boolean; error?: string }

      if (!data.success) {
        setError(data.error || 'Failed to delete. Please try again.')
        setConfirmDelete(false)
        return
      }

      /* Clear the stored profile and reset the form to create-mode */
      localStorage.removeItem(STORAGE_KEY)
      setExistingId(null)
      setName('')
      setEmail('')
      setUnit(defaultUnit)
      setConfirmDelete(false)
      setSuccess('Profile deleted. You can create a new one any time.')
      setTimeout(() => { if (onClose) onClose() }, 1800)

    } catch {
      setError('Could not connect to the server.')
      setConfirmDelete(false)
    } finally {
      setDeleting(false)
    }
  }


  /* ── Render ─────────────────────────────────────────────────────────── */
  return (
    <div>

      {/* ── Form header: avatar + title + subtitle ─────────────────── */}
      <div className="sui-header">
        {/*
         * The avatar circle shows the user's initial when a name is stored,
         * otherwise a person silhouette icon — gives an immediate "this is
         * my profile" visual anchor.
         */}
        <div className="sui-avatar">
          {name.trim() ? (
            <span className="sui-avatar-initial">{name.trim()[0].toUpperCase()}</span>
          ) : (
            <PersonIcon />
          )}
        </div>
        <div className="sui-header-text">
          <p className="sui-title">{isEditing ? 'Edit Profile' : 'Create Profile'}</p>
          <p className="sui-subtitle">
            {isEditing
              ? 'Update your display name or unit preference.'
              : 'Save your name, email, and preferred temperature unit.'}
          </p>
        </div>
      </div>

      {/* Feedback banners */}
      {success && <div className="sui-success">{success}</div>}
      {error   && <div className="sui-error">⚠ {error}</div>}

      {/* ── Form ───────────────────────────────────────────────────── */}
      <form onSubmit={handleSubmit} noValidate>

        {/* Name */}
        <div className="sui-field">
          <label className="sui-label" htmlFor="sui-name">Name</label>
          <input
            id="sui-name"
            className="sui-input"
            type="text"
            placeholder="Your display name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading || deleting}
            autoComplete="name"
            maxLength={255}
          />
        </div>

        {/* Email — read-only in edit mode (it's the unique identifier in the DB) */}
        <div className="sui-field">
          <label className="sui-label" htmlFor="sui-email">
            Email
            {isEditing && <span className="sui-locked-badge">locked</span>}
          </label>
          <input
            id="sui-email"
            className={`sui-input ${isEditing ? 'sui-input--locked' : ''}`}
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => { if (!isEditing) setEmail(e.target.value) }}
            readOnly={isEditing}
            disabled={deleting}
            autoComplete="email"
          />
          {isEditing && (
            <span className="sui-field-hint">
              Email is your unique identifier and cannot be changed.
            </span>
          )}
        </div>

        {/* Unit preference */}
        <div className="sui-field">
          <span className="sui-label">Temperature unit</span>
          <div className="sui-unit-row">
            <Button
              type="button"
              className={`sui-unit-btn ${unit === 'F' ? 'active' : ''}`}
              onClick={() => setUnit('F')}
              disabled={loading || deleting}
            >
              °F — Fahrenheit
            </Button>
            <Button
              type="button"
              className={`sui-unit-btn ${unit === 'C' ? 'active' : ''}`}
              onClick={() => setUnit('C')}
              disabled={loading || deleting}
            >
              °C — Celsius
            </Button>
          </div>
        </div>

        {/* Submit */}
        <Button
          type="submit"
          className="sui-save-btn"
          loading={loading}
          disabled={deleting}
        >
          {loading
            ? (isEditing ? 'Updating…' : 'Saving…')
            : (isEditing ? 'Update Profile' : 'Save Profile')}
        </Button>

      </form>

      {/* ── Delete section — only shown in edit mode ───────────────── */}
      {isEditing && !confirmDelete && (
        /*
         * Two-step delete: first click shows the confirm row (below),
         * preventing accidental deletions.
         */
        <button
          className="sui-delete-btn"
          onClick={() => setConfirmDelete(true)}
          disabled={loading || deleting}
        >
          Delete Profile
        </button>
      )}

      {/* Confirmation row — replaces the delete button after first click */}
      {isEditing && confirmDelete && (
        <div className="sui-confirm-row">
          <p className="sui-confirm-text">
            This will permanently delete your profile. Are you sure?
          </p>
          <div className="sui-confirm-actions">
            <Button
              className="sui-confirm-yes"
              loading={deleting}
              onClick={handleDelete}
            >
              {deleting ? 'Deleting…' : 'Yes, Delete'}
            </Button>
            <button
              className="sui-confirm-no"
              onClick={() => setConfirmDelete(false)}
              disabled={deleting}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Cancel / Close */}
      <button
        className="sui-cancel-btn"
        onClick={onClose}
        disabled={loading || deleting}
      >
        {isEditing ? 'Close' : 'Cancel'}
      </button>

    </div>
  )
}


/* ─────────────────────────────────────────────────────────────────────────
   PersonIcon — head + shoulders SVG shown in the avatar when no name exists.
   Private to this file.
   ───────────────────────────────────────────────────────────────────────── */
function PersonIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="7.5" r="4.5" />
      <path d="M2.5 21.5c0-4.7 4.3-8.5 9.5-8.5s9.5 3.8 9.5 8.5" />
    </svg>
  )
}
