import { describe, expect, it } from 'vitest'
import type { PageDefinition } from './pageRegistry'
import { visiblePages } from './visiblePages'

const page = (id: string, needsCursorCloak?: boolean): PageDefinition => ({
  id,
  label: id,
  icon: {} as PageDefinition['icon'],
  needsCursorCloak,
  Component: () => null,
})

const PAGES = [page('info'), page('notes'), page('mouse', true), page('settings')]

describe('visiblePages', () => {
  it('shows the Mouse tab only while CursorCloak runs', () => {
    expect(visiblePages(PAGES, false).map((p) => p.id)).toEqual(['info', 'notes', 'settings'])
    expect(visiblePages(PAGES, true).map((p) => p.id)).toEqual([
      'info',
      'notes',
      'mouse',
      'settings',
    ])
  })
})
