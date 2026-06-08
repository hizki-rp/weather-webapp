/*
 * hooks/useRecentSearches.ts — Recent-searches list state and API calls.
 *
 * ── Responsibility ──────────────────────────────────────────────────────────
 *  Owns the array of RecentSearch rows shown in the "RECENT SEARCHES" panel.
 *  Talks to get_searches.php and delete_search.php — never to weather.php.
 *
 * ── Client identity ─────────────────────────────────────────────────────────
 *  Every request includes the visitor's client ID so the PHP backend
 *  returns / deletes only rows that belong to this browser session.
 *
 *  load()    → GET  /api/get_searches.php?cid=<uuid>
 *  remove()  → POST /api/delete_search.php  body: { id, cid }
 *
 *  The ?cid filter means Visitor A can never see Visitor B's searches,
 *  and the AND client_id = ? in the DELETE prevents deleting someone
 *  else's row even if you guess their row id.
 */

import { useState, useCallback } from 'react'
import { API_BASE } from '../constants/config'
import { getClientId } from '../utils/clientId'
import type { RecentSearch } from '../types/weather'

export function useRecentSearches() {

  const [searches,   setSearches]   = useState<RecentSearch[]>([])
  const [deletingId, setDeletingId] = useState<number | null>(null)


  /**
   * load — fetch this visitor's 10 most-recent searches from MySQL.
   *
   * Passes cid= so get_searches.php applies a WHERE client_id = ? filter.
   * Errors are swallowed silently — a failing sidebar must not break the UI.
   */
  const load = useCallback(async (): Promise<void> => {
    try {
      /* Include the client ID so only this visitor's rows come back */
      const url  = `${API_BASE}/get_searches.php?cid=${getClientId()}`
      const res  = await fetch(url)
      const data = await res.json()
      if (data.success) {
        setSearches(data.searches)
      }
    } catch {
      /* Silent — recent searches are non-critical */
    }
  }, [])


  /**
   * remove — delete a single search row from MySQL, then update local state.
   *
   * Sends the client ID in the POST body so delete_search.php adds
   * AND client_id = ? to the DELETE statement.  This means the row will
   * not be deleted if the id belongs to a different visitor — preventing
   * accidental (or malicious) cross-user deletion.
   *
   * @param id  Primary key of the weather_searches row to delete
   */
  const remove = useCallback(async (id: number): Promise<void> => {
    setDeletingId(id)
    try {
      const res  = await fetch(`${API_BASE}/delete_search.php`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        /* cid ensures the server only deletes rows owned by this visitor */
        body:    JSON.stringify({ id, cid: getClientId() }),
      })
      const data = await res.json()
      if (data.success) {
        setSearches(prev => prev.filter(s => s.id !== id))
      }
    } catch {
      /* Silent */
    } finally {
      setDeletingId(null)
    }
  }, [])


  /**
   * clearAll — delete every search in the current list, one by one.
   *
   * Sequential to avoid race conditions; each delete verifies ownership.
   */
  const clearAll = useCallback(async (): Promise<void> => {
    for (const s of searches) {
      await remove(s.id)
    }
  }, [searches, remove])


  return {
    searches,
    deletingId,
    load,
    remove,
    clearAll,
  }
}
