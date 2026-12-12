import { describe, expect, it } from 'vitest'
import {
  type CloakMouse,
  type CloakSettings,
  calibrateLabel,
  connectionBadge,
  helperNotice,
  mouseNowView,
  parseCloakStatus,
  pickLabel,
  stateView,
  wakeButtonText,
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

/** Turning the mouse off, as CursorCloak 0.3.0 answers it. */
const MOUSE = {
  off: false,
  helper: 'ready',
  helperInstalled: true,
  helperVersion: '0.3.0',
  helperError: null,
  blocker: null,
  wakePresent: true,
  picking: false,
  pickRemainingMs: 0,
  mice: 1,
}

const SETTINGS_03 = {
  ...ANSWER.settings,
  mouseOff: 'idle',
  mouseOffAfterMs: 3000,
  wakeDevice: 'VID_044F&PID_B10A',
  wakeDeviceName: 'T.16000M',
  wakeButton: 3,
}

function parsed03(mouse: Partial<CloakMouse> = {}, settings: Partial<CloakSettings> = {}) {
  const status = parseCloakStatus({
    ...ANSWER,
    settings: { ...SETTINGS_03, ...settings },
    mouse: { ...MOUSE, ...mouse },
  })
  if (!status?.mouse) throw new Error('fixture')
  return { settings: status.settings, mouse: status.mouse }
}

describe('turning the mouse off', () => {
  it('reads the mouse part, and leaves it out for an app before 0.3.0', () => {
    const { settings, mouse } = parsed03()
    expect(settings.mouseOff).toBe('idle')
    expect(settings.wakeButton).toBe(3)
    expect(mouse.helper).toBe('ready')
    expect(parseCloakStatus(ANSWER)?.mouse).toBeUndefined()
    expect(parseCloakStatus(ANSWER)?.settings.mouseOff).toBe('never')
  })

  it('reads an unknown mode as never and an unknown helper state as unused', () => {
    const { settings, mouse } = parsed03(
      { helper: 'dancing' as CloakMouse['helper'] },
      { mouseOff: 'sometimes' as CloakSettings['mouseOff'] },
    )
    expect(settings.mouseOff).toBe('never')
    expect(mouse.helper).toBe('unused')
  })

  it('says whether the mouse is on or off, and why it stays on', () => {
    const ready = parsed03()
    expect(mouseNowView(ready.settings, ready.mouse).description).toContain('after 3 s')
    const off = parsed03({ off: true })
    expect(mouseNowView(off.settings, off.mouse)).toMatchObject({
      tone: 'warning',
      label: 'Mouse off',
    })
    const blocked = parsed03({ blocker: 'Waits for MSFS to be the window in front.' })
    expect(mouseNowView(blocked.settings, blocked.mouse).description).toBe(
      'It stays on: Waits for MSFS to be the window in front.',
    )
    const never = parsed03({}, { mouseOff: 'never' })
    expect(mouseNowView(never.settings, never.mouse).description).toBe(
      'The mouse is never turned off.',
    )
  })

  it('names the wake button, and counts down while picking', () => {
    const { settings, mouse } = parsed03()
    expect(wakeButtonText(settings, mouse)).toBe('T.16000M: button 3')
    expect(wakeButtonText(settings, { ...mouse, wakePresent: false })).toBe(
      'T.16000M: button 3 (not connected)',
    )
    expect(pickLabel(settings, mouse)).toBe('Change')
    expect(pickLabel(settings, { ...mouse, picking: true, pickRemainingMs: 8200 })).toBe(
      'Listening… 9 s',
    )
    expect(pickLabel({ ...settings, wakeButton: 0 }, mouse)).toBe('Pick')
  })

  it('points to the desktop for the admin setup', () => {
    expect(helperNotice(parsed03().mouse)).toBeUndefined()
    expect(helperNotice(parsed03({ helperInstalled: false }).mouse)).toContain('Set up')
    expect(helperNotice(parsed03({ helper: 'failed', helperError: 'timeout' }).mouse)).toContain(
      'timeout',
    )
  })
})
