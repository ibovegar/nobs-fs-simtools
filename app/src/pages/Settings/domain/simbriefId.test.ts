import { describe, expect, it } from 'vitest'
import { applySimbriefIdKey, isSimbriefIdFull, SIMBRIEF_ID_MAX_DIGITS } from './simbriefId'

describe('applySimbriefIdKey', () => {
  it('takes digits only, up to the limit', () => {
    expect(applySimbriefIdKey('12', '3')).toBe('123')
    expect(applySimbriefIdKey('12', 'A')).toBe('12')
    const full = '1'.repeat(SIMBRIEF_ID_MAX_DIGITS)
    expect(applySimbriefIdKey(full, '2')).toBe(full)
    expect(isSimbriefIdFull(full)).toBe(true)
    expect(isSimbriefIdFull('12')).toBe(false)
  })
})
