import { usePersistentState } from '~/storage'

/** The Info page's tabs: the aircraft (callsign, speeds, QNH) and the airport (nav display). */
export type InfoTab = 'aircraft' | 'airport'

/**
 * Which Info tab is open. Saved immediately, so reopening SimTools returns to the same one.
 */
export function useInfoTab() {
  return usePersistentState<InfoTab>('info.tab.v1', 'aircraft', { debounceMs: 0 })
}
