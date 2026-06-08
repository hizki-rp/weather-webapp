/*
 * utils/clientId.ts — Anonymous visitor identity (no login required).
 *
 * ═══════════════════════════════════════════════════════════════════
 *  THE PROBLEM THIS SOLVES
 * ═══════════════════════════════════════════════════════════════════
 *  The app has no login system, but multiple visitors share the same
 *  MySQL database.  Without any identity, every visitor would see
 *  every other visitor's recent searches.
 *
 * ═══════════════════════════════════════════════════════════════════
 *  THE SOLUTION: CLIENT ID
 * ═══════════════════════════════════════════════════════════════════
 *  On the very first visit, the browser generates a random UUID
 *  (e.g. "f47ac10b-58cc-4372-a567-0e02b2c3d479") and stores it in
 *  localStorage under the key 'skylight_client_id'.
 *
 *  Every API call includes this UUID as a parameter (cid=...).
 *  The PHP backend stores it in the database alongside every row it
 *  saves, and filters all SELECT / DELETE queries by it.
 *
 *  Result: each browser/device has its own isolated view of the data.
 *
 * ═══════════════════════════════════════════════════════════════════
 *  WHAT THIS GUARANTEES
 * ═══════════════════════════════════════════════════════════════════
 *  ✓  Visitor A can only see and delete their own recent searches
 *  ✓  Visitor B's recent searches are invisible to Visitor A
 *  ✓  User profiles (email + name) are still global by email — two
 *     people can't accidentally share a profile unless they type the
 *     same email address
 *  ✓  No passwords, no sessions, no cookies needed
 *
 * ═══════════════════════════════════════════════════════════════════
 *  LIMITATIONS (known trade-offs)
 * ═══════════════════════════════════════════════════════════════════
 *  ✗  Clearing localStorage loses your search history
 *  ✗  Different browsers / devices = different histories
 *  ✗  Not tamper-proof — someone who knows another UUID could spoof it,
 *     but there's nothing sensitive enough to warrant full auth here
 *
 * ═══════════════════════════════════════════════════════════════════
 *  HOW TO USE
 * ═══════════════════════════════════════════════════════════════════
 *  Import and call getClientId() anywhere a PHP request is made:
 *
 *    import { getClientId } from '../utils/clientId'
 *    const url = `${API_BASE}/weather.php?q=${q}&cid=${getClientId()}`
 *
 *  The function is synchronous and cheap — it either reads from
 *  localStorage or writes once and returns.  Call it freely.
 */

const STORAGE_KEY = 'skylight_client_id'

/**
 * getClientId — return this browser's persistent visitor UUID.
 *
 * If no UUID has been generated yet (first ever visit), one is created
 * with the Web Crypto API (crypto.randomUUID) and saved to localStorage
 * so it persists across page loads.
 *
 * @returns  A UUID string like "f47ac10b-58cc-4372-a567-0e02b2c3d479"
 */
export function getClientId(): string {
  /*
   * Read the existing ID.  If this is the first visit, id will be null
   * and we fall through to generate a fresh one.
   */
  const existing = localStorage.getItem(STORAGE_KEY)
  if (existing) return existing

  /*
   * crypto.randomUUID() is available in all modern browsers
   * (Chrome 92+, Firefox 95+, Safari 15.4+, Edge 92+).
   * It generates a cryptographically random UUID v4.
   */
  const freshId = crypto.randomUUID()
  localStorage.setItem(STORAGE_KEY, freshId)
  return freshId
}
