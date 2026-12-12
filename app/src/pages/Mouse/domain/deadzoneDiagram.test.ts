import { describe, expect, it } from 'vitest'
import { DIAGRAM_C, DIAGRAM_SIZE, DISC_R, deadzoneDiagram, radiusAtPoint } from './deadzoneDiagram'

describe('deadzoneDiagram', () => {
  it('draws the ring to scale: its radius is proportional to the deadzone', () => {
    const small = deadzoneDiagram(10, 0, [], 50)
    const big = deadzoneDiagram(20, 0, [], 50)
    expect(small.ringR).toBeCloseTo(DISC_R / 5)
    expect(big.ringR).toBeCloseTo(small.ringR * 2)
    expect(small.label).toBe('10 px')
  })

  it('puts the radius under the ring, or inside it when the ring is near the edge', () => {
    const small = deadzoneDiagram(10, 0, [], 50)
    expect(small.labelY).toBeGreaterThan(DIAGRAM_C + small.ringR)
    const largest = deadzoneDiagram(50, 0, [], 50)
    expect(largest.labelY).toBeLessThan(DIAGRAM_C + largest.ringR)
    expect(largest.labelY + 8).toBeLessThanOrEqual(DIAGRAM_SIZE)
  })

  it('puts scale rings every 10 px inside the edge', () => {
    expect(deadzoneDiagram(10, 0, [], 50).grid.map((g) => g.label)).toEqual([
      '10',
      '20',
      '30',
      '40',
    ])
  })

  it('shows the vibration peak only when something shook', () => {
    expect(deadzoneDiagram(10, 0, [], 50).peakR).toBeUndefined()
    expect(deadzoneDiagram(10, 5, [], 50).peakR).toBeCloseTo(DISC_R / 10)
  })

  it('draws movement past the edge on the edge, the newest dot largest and opaque', () => {
    const model = deadzoneDiagram(
      10,
      0,
      [
        { x: 2, y: 0, passed: false, ageMs: 700 },
        { x: 500, y: 0, passed: true, ageMs: 0 },
      ],
      50,
    )
    const [old, newest] = model.dots
    expect(old?.x).toBeCloseTo(DIAGRAM_C + (2 * DISC_R) / 50)
    expect(old?.opacity).toBeCloseTo(0.15)
    expect(newest?.x).toBeCloseTo(DIAGRAM_C + DISC_R)
    expect(newest?.opacity).toBe(1)
    expect(newest?.r).toBeGreaterThan(old?.r ?? 0)
  })
})

describe('radiusAtPoint', () => {
  it('turns a tap into a whole radius in px, within the limits', () => {
    expect(radiusAtPoint(DIAGRAM_C + DISC_R / 5, DIAGRAM_C, 50, 1, 50)).toBe(10)
    expect(radiusAtPoint(DIAGRAM_C, DIAGRAM_C, 50, 1, 50)).toBe(1)
    expect(radiusAtPoint(DIAGRAM_C + 1000, DIAGRAM_C, 50, 1, 50)).toBe(50)
  })
})

describe('the ring grown in turbulence', () => {
  it('is drawn around the set ring, and labelled with both', () => {
    const model = deadzoneDiagram(10, 0, [], 50, 22)
    expect(model.nowR).toBeCloseTo((22 * DISC_R) / 50)
    expect(model.label).toBe('10 → 22 px')
    expect(model.labelY).toBeGreaterThan(DIAGRAM_C + (model.nowR ?? 0))
  })

  it('is not drawn while the ring is its set size', () => {
    expect(deadzoneDiagram(10, 0, [], 50, 10).nowR).toBeUndefined()
    expect(deadzoneDiagram(10, 0, [], 50).label).toBe('10 px')
  })
})
