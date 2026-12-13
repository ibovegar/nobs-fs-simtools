import type { IconData } from '@nobs/ui'
import type { PageDefinition } from './pageRegistry'

/** What can be open now: every page, but CursorCloak's only while that app runs. */
export function openablePages(
  pages: readonly PageDefinition[],
  cursorCloakRunning: boolean,
): readonly PageDefinition[] {
  return pages.filter((page) => !page.needsCursorCloak || cursorCloakRunning)
}

export interface TabStrip {
  /** The tabs before the apps menu. */
  leading: readonly PageDefinition[]
  /** The icon-only tabs at the end (Settings), after the apps menu. */
  trailing: readonly PageDefinition[]
}

/** The tab strip: every page with a tab (not the apps menu's), split around the apps menu. */
export function tabStrip(pages: readonly PageDefinition[]): TabStrip {
  const tabs = pages.filter((page) => !page.appsMenu)
  let split = tabs.length
  while (split > 0 && tabs[split - 1]?.iconOnly) split--
  return { leading: tabs.slice(0, split), trailing: tabs.slice(split) }
}

export interface AppsMenuItem {
  id: string
  label: string
  icon: IconData
  /** Its logo as a picture, shown instead of the icon. */
  logo?: string
  /** Its app runs: the item opens its page. */
  available: boolean
}

/** The apps menu: every companion app's page, those whose app isn't running greyed out. */
export function appsMenuItems(
  pages: readonly PageDefinition[],
  cursorCloakRunning: boolean,
): AppsMenuItem[] {
  const items: AppsMenuItem[] = []
  for (const page of pages) {
    if (!page.appsMenu) continue
    const available = !page.needsCursorCloak || cursorCloakRunning
    items.push({ id: page.id, label: page.label, icon: page.icon, logo: page.logo, available })
  }
  return items
}
