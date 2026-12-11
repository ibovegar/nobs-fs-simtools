import { describe, expect, it } from 'vitest'
import { appsMenuItems, openablePages, tabStrip } from './pageLayout'
import type { PageDefinition } from './pageRegistry'

const page = (id: string, extra: Partial<PageDefinition> = {}): PageDefinition => ({
  id,
  label: id,
  icon: {} as PageDefinition['icon'],
  Component: () => null,
  ...extra,
})

const PAGES = [
  page('info'),
  page('notes'),
  page('mouse', { needsCursorCloak: true, appsMenu: { description: 'Tunes the mouse.' } }),
  page('settings', { iconOnly: true }),
]

const ids = (pages: readonly PageDefinition[]) => pages.map((p) => p.id)

describe('openablePages', () => {
  it("opens CursorCloak's page only while the app runs", () => {
    expect(ids(openablePages(PAGES, false))).toEqual(['info', 'notes', 'settings'])
    expect(ids(openablePages(PAGES, true))).toEqual(['info', 'notes', 'mouse', 'settings'])
  })
})

describe('tabStrip', () => {
  it('gives apps-menu pages no tab, and puts the icon-only tabs after the menu', () => {
    const strip = tabStrip(PAGES)
    expect(ids(strip.leading)).toEqual(['info', 'notes'])
    expect(ids(strip.trailing)).toEqual(['settings'])
  })

  it('has nothing trailing without icon-only tabs at the end', () => {
    const strip = tabStrip([page('a'), page('b', { iconOnly: true }), page('c')])
    expect(ids(strip.trailing)).toEqual([])
  })
})

describe('appsMenuItems', () => {
  it('lists each app, openable only while it runs', () => {
    expect(appsMenuItems(PAGES, true)).toEqual([
      expect.objectContaining({ id: 'mouse', available: true, caption: 'Tunes the mouse.' }),
    ])
    const [item] = appsMenuItems(PAGES, false)
    expect(item?.available).toBe(false)
    expect(item?.caption).toMatch(/Not running/)
  })
})
