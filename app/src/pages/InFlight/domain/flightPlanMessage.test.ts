import { describe, expect, it } from 'vitest'
import { flightPlanMessage } from './flightPlanMessage'

describe('flightPlanMessage', () => {
  it('offers Reload only when a plan may still come', () => {
    expect(flightPlanMessage('none').canReload).toBe(true)
    expect(flightPlanMessage('unresolved').canReload).toBe(true)
    expect(flightPlanMessage('loading').canReload).toBe(false)
  })

  it("adds SimBrief's reason when it gave no plan", () => {
    expect(flightPlanMessage('none', 'Error: Unknown UserID').text).toContain(
      'SimBrief: Error: Unknown UserID.',
    )
    expect(flightPlanMessage('none').text).not.toContain('SimBrief:')
  })
})
