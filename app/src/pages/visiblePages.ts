import type { PageDefinition } from './pageRegistry'

/** The pages to show a tab for now: the Mouse page only while Nobs CursorCloak runs. */
export function visiblePages(
  pages: readonly PageDefinition[],
  cursorCloakRunning: boolean,
): readonly PageDefinition[] {
  return pages.filter((page) => !page.needsCursorCloak || cursorCloakRunning)
}
