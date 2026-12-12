import { describe, expect, it } from 'vitest'
import {
  calibrateLabel,
  connectionBadge,
  parseCloakStatus,
  stateView,
  vrLayerHint,
  withSettings,
} from './cursorCloak'

/** What the app answers (src/ApiServer.cs in nobs-fs-cursorcloak). */
const ANSWER = {
  app: 'nobs-cursorcloak',
  version: '0.1.0',
  state: 'holding',
  hookActive: true,
  simInFront: true,
  vibrationPx: 4.4,
  blocked: 120,
  passed: 3,
  calibrating: false,
  calibrationRemainingMs: 0,
  calibrationResult: null,
  settings: {
    enabled: true,
    simOnly: true,
    radiusPx: 12,
    hideAfterMs: 800,
    recentreMs: 250,
    passWhileButtonHeld: true,
    startWithWindows: false,
    simProcesses: ['FlightSimulator2024.exe'],
  },
  limits: {
    radiusMin: 1,
    radiusMax: 50,
    rangePx: 50,
    hideAfterMin: 200,
    hideAfterMax: 5000,
    recentreMin: 50,
    recentreMax: 2000,
  },
  trail: [
    [1.5, -2, 0, 650],
    [20, 3.1, 1, 0],
  ],
}

describe('parseCloakStatus', () => {
  it("reads the app's answer, trail points as objects", () => {
    const status = parseCloakStatus(ANSWER)
    expect(status?.state).toBe('holding')
    expect(status?.settings.radiusPx).toBe(12)
    expect(status?.limits.rangePx).toBe(50)
    expect(status?.trail).toEqual([
      { x: 1.5, y: -2, passed: false, ageMs: 650 },
      { x: 20, y: 3.1, passed: true, ageMs: 0 },
    ])
  })

  it('refuses an answer that is not from CursorCloak', () => {
    expect(parseCloakStatus({ ...ANSWER, app: 'something-else' })).toBeUndefined()
    expect(parseCloakStatus('nope')).toBeUndefined()
    expect(parseCloakStatus(null)).toBeUndefined()
  })

  it('fills what an older or newer app leaves out, and skips broken trail points', () => {
    const status = parseCloakStatus({
      app: 'nobs-cursorcloak',
      state: 'dancing',
      settings: {},
      trail: [[1], 'x', [1, 2, 1, 5]],
    })
    expect(status?.state).toBe('off')
    expect(status?.settings.radiusPx).toBe(12)
    expect(status?.limits.radiusMax).toBe(50)
    expect(status?.trail).toEqual([{ x: 1, y: 2, passed: true, ageMs: 5 }])
  })
})

describe('withSettings', () => {
  it('applies a change before the app confirms it', () => {
    const status = parseCloakStatus(ANSWER)
    if (!status) throw new Error('fixture')
    expect(withSettings(status, { radiusPx: 20 }).settings.radiusPx).toBe(20)
    expect(status.settings.radiusPx).toBe(12)
  })
})

describe('connectionBadge', () => {
  it('says whether the Windows app runs', () => {
    expect(connectionBadge('connected')).toEqual({ tone: 'success', label: 'Connected' })
    expect(connectionBadge('offline')).toEqual({ tone: 'warning', label: 'Not running' })
    expect(connectionBadge('connecting').tone).toBe('neutral')
  })
})

describe('stateView', () => {
  it('names each state', () => {
    expect(stateView('holding').label).toBe('Holding')
    expect(stateView('following').tone).toBe('accent')
    expect(stateView('paused').label).toBe('Waiting')
    expect(stateView('off').label).toBe('Off')
  })
})

describe('calibrateLabel', () => {
  it('counts down whole seconds while measuring', () => {
    const status = parseCloakStatus(ANSWER)
    if (!status) throw new Error('fixture')
    expect(calibrateLabel(status)).toBe('Calibrate (5 s, hands off the mouse)')
    expect(calibrateLabel({ ...status, calibrating: true, calibrationRemainingMs: 3200 })).toBe(
      'Measuring… 4 s, hands off',
    )
    expect(calibrateLabel({ ...status, calibrating: true, calibrationRemainingMs: 0 })).toBe(
      'Measuring… 1 s, hands off',
    )
  })
})

describe('the VR layer (CursorCloak 0.3.0)', () => {
  it('reads its state and setting, and leaves them out for an older app', () => {
    const status = parseCloakStatus({
      ...ANSWER,
      vrLayer: 'filtering',
      settings: { ...ANSWER.settings, vrLayer: true },
    })
    expect(status?.vrLayer).toBe('filtering')
    expect(status?.settings.vrLayer).toBe(true)
    expect(parseCloakStatus(ANSWER)?.vrLayer).toBeUndefined()
    expect(parseCloakStatus({ ...ANSWER, vrLayer: 'dancing' })?.vrLayer).toBeUndefined()
  })

  it('says what it does now', () => {
    expect(vrLayerHint('filtering')).toContain('Filtering inside MSFS')
    expect(vrLayerHint('waiting')).toContain('Restart MSFS')
    expect(vrLayerHint('off')).toContain('every movement')
  })
})
