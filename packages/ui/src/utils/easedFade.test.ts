import { describe, expect, it } from 'vitest'
import { easedFade } from './easedFade'

describe('easedFade', () => {
  it('runs from the start to the end opacity, flat outside its range', () => {
    const stops = easedFade(1, 0, 0.2, 1, 11)
    expect(stops).toHaveLength(11)
    expect(stops[0]).toEqual({ offset: 0, opacity: 1 })
    expect(stops[2]).toEqual({ offset: 0.2, opacity: 1 })
    expect(stops[10]).toEqual({ offset: 1, opacity: 0 })
  })

  it('eases: half-way at the middle, gentle at both ends', () => {
    const stops = easedFade(0, 1, 0, 1, 11)
    expect(stops[5]?.opacity).toBe(0.5)
    // Smaller steps at the ends than in the middle: no corner where it starts or stops.
    const step = (i: number) => (stops[i + 1]?.opacity ?? 0) - (stops[i]?.opacity ?? 0)
    expect(step(0)).toBeLessThan(step(4))
    expect(step(9)).toBeLessThan(step(5))
  })
})
