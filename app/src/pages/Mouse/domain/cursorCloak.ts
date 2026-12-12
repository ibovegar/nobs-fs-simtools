// Nobs CursorCloak, the Windows app this page shows and tunes: its API's shapes, read
// defensively (it is another program, maybe another version), and the page's texts.
// The app: ../nobs-fs-cursorcloak (src/ApiServer.cs). It works without SimTools; this page is
// a convenience for tuning it from inside the sim.

import type { BadgeTone } from '@nobs/ui'

/** The app's API: on this PC only. */
export const CURSOR_CLOAK_URL = 'http://127.0.0.1:47815'

export type CloakState = 'off' | 'paused' | 'holding' | 'following'

/** When the app turns the mouse off: never, by the wake button, or also after idle time. */
export type MouseOffMode = 'never' | 'button' | 'idle'

export interface CloakSettings {
  enabled: boolean
  simOnly: boolean
  /** The deadzone ring's radius, px of mouse movement. */
  radiusPx: number
  hideAfterMs: number
  recentreMs: number
  passWhileButtonHeld: boolean
  startWithWindows: boolean
  mouseOff: MouseOffMode
  /** In 'idle' mode: off after this long without a deliberate move. */
  mouseOffAfterMs: number
  /** The wake button's controller, as the app knows it ("" for none). */
  wakeDeviceName: string
  /** The wake button's number on that controller, 0 for none. */
  wakeButton: number
}

/** The app's helper (admin rights, to turn the mouse off). */
export type HelperState = 'unused' | 'missing' | 'starting' | 'ready' | 'failed'

/** Turning the mouse off: what the app says (CursorCloak 0.3.0 and later). */
export interface CloakMouse {
  /** The mouse is turned off now. */
  off: boolean
  helper: HelperState
  /** The one-time admin setup was done (in the app's window). */
  helperInstalled: boolean
  helperError: string | null
  /** Why the mouse can't be turned off now; null when it can (or the feature is off). */
  blocker: string | null
  /** The wake button's controller is connected. */
  wakePresent: boolean
  /** Listening for the button to pick. */
  picking: boolean
  pickRemainingMs: number
}

export interface CloakLimits {
  radiusMin: number
  radiusMax: number
  /** The diagram's edge, px of mouse movement. */
  rangePx: number
  hideAfterMin: number
  hideAfterMax: number
  recentreMin: number
  recentreMax: number
  mouseOffAfterMin: number
  mouseOffAfterMax: number
}

/** A recent movement: its offset from the deadzone's centre (px), passed or held, age (ms). */
export interface TrailPoint {
  x: number
  y: number
  passed: boolean
  ageMs: number
}

export interface CloakStatus {
  version: string
  state: CloakState
  /** The largest shake of the last ~2 s while holding, px. */
  vibrationPx: number
  calibrating: boolean
  calibrationRemainingMs: number
  calibrationResult: string | null
  settings: CloakSettings
  limits: CloakLimits
  /** Oldest first. */
  trail: TrailPoint[]
  /** Undefined from an app that can't turn the mouse off (before 0.3.0). */
  mouse: CloakMouse | undefined
}

export type CloakConnection = 'connecting' | 'connected' | 'offline'

const DEFAULT_LIMITS: CloakLimits = {
  radiusMin: 1,
  radiusMax: 50,
  rangePx: 50,
  hideAfterMin: 200,
  hideAfterMax: 5000,
  recentreMin: 50,
  recentreMax: 2000,
  mouseOffAfterMin: 1000,
  mouseOffAfterMax: 30000,
}

const STATES: readonly CloakState[] = ['off', 'paused', 'holding', 'following']
const MOUSE_OFF_MODES: readonly MouseOffMode[] = ['never', 'button', 'idle']
const HELPER_STATES: readonly HelperState[] = ['unused', 'missing', 'starting', 'ready', 'failed']

type Json = Record<string, unknown>

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null
const num = (v: unknown, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback
const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback)
const str = (v: unknown, fallback: string) => (typeof v === 'string' ? v : fallback)
const strOrNull = (v: unknown) => (typeof v === 'string' && v !== '' ? v : null)

function parseMouse(value: unknown): CloakMouse | undefined {
  if (!isObject(value)) return undefined
  return {
    off: bool(value.off, false),
    helper: HELPER_STATES.find((x) => x === value.helper) ?? 'unused',
    helperInstalled: bool(value.helperInstalled, false),
    helperError: strOrNull(value.helperError),
    blocker: strOrNull(value.blocker),
    wakePresent: bool(value.wakePresent, false),
    picking: bool(value.picking, false),
    pickRemainingMs: num(value.pickRemainingMs, 0),
  }
}

function parseTrail(value: unknown): TrailPoint[] {
  if (!Array.isArray(value)) return []
  const points: TrailPoint[] = []
  for (const item of value) {
    if (!Array.isArray(item) || item.length < 4) continue
    const [x, y, passed, ageMs] = item
    if (typeof x !== 'number' || typeof y !== 'number') continue
    points.push({ x, y, passed: passed === 1, ageMs: num(ageMs, 0) })
  }
  return points
}

/** The app's status, or undefined when the answer isn't CursorCloak's. */
export function parseCloakStatus(json: unknown): CloakStatus | undefined {
  if (!isObject(json) || json.app !== 'nobs-cursorcloak' || !isObject(json.settings)) {
    return undefined
  }
  const s = json.settings
  const l = isObject(json.limits) ? json.limits : {}
  const state = STATES.find((x) => x === json.state) ?? 'off'
  return {
    version: typeof json.version === 'string' ? json.version : '',
    state,
    vibrationPx: num(json.vibrationPx, 0),
    calibrating: bool(json.calibrating, false),
    calibrationRemainingMs: num(json.calibrationRemainingMs, 0),
    calibrationResult: typeof json.calibrationResult === 'string' ? json.calibrationResult : null,
    settings: {
      enabled: bool(s.enabled, true),
      simOnly: bool(s.simOnly, true),
      radiusPx: num(s.radiusPx, 12),
      hideAfterMs: num(s.hideAfterMs, 800),
      recentreMs: num(s.recentreMs, 250),
      passWhileButtonHeld: bool(s.passWhileButtonHeld, true),
      startWithWindows: bool(s.startWithWindows, false),
      mouseOff: MOUSE_OFF_MODES.find((x) => x === s.mouseOff) ?? 'never',
      mouseOffAfterMs: num(s.mouseOffAfterMs, 3000),
      wakeDeviceName: str(s.wakeDeviceName, '') || str(s.wakeDevice, ''),
      wakeButton: num(s.wakeButton, 0),
    },
    limits: {
      radiusMin: num(l.radiusMin, DEFAULT_LIMITS.radiusMin),
      radiusMax: num(l.radiusMax, DEFAULT_LIMITS.radiusMax),
      rangePx: num(l.rangePx, DEFAULT_LIMITS.rangePx),
      hideAfterMin: num(l.hideAfterMin, DEFAULT_LIMITS.hideAfterMin),
      hideAfterMax: num(l.hideAfterMax, DEFAULT_LIMITS.hideAfterMax),
      recentreMin: num(l.recentreMin, DEFAULT_LIMITS.recentreMin),
      recentreMax: num(l.recentreMax, DEFAULT_LIMITS.recentreMax),
      mouseOffAfterMin: num(l.mouseOffAfterMin, DEFAULT_LIMITS.mouseOffAfterMin),
      mouseOffAfterMax: num(l.mouseOffAfterMax, DEFAULT_LIMITS.mouseOffAfterMax),
    },
    trail: parseTrail(json.trail),
    mouse: parseMouse(json.mouse),
  }
}

/** The status with a settings change already applied (shown before the app confirms it). */
export function withSettings(status: CloakStatus, patch: Partial<CloakSettings>): CloakStatus {
  return { ...status, settings: { ...status.settings, ...patch } }
}

export interface BadgeView {
  tone: BadgeTone
  label: string
}

/** The connected indicator: is the Windows app running? */
export function connectionBadge(connection: CloakConnection): BadgeView {
  switch (connection) {
    case 'connected':
      return { tone: 'success', label: 'Connected' }
    case 'connecting':
      return { tone: 'neutral', label: 'Looking for the app' }
    default:
      return { tone: 'warning', label: 'Not running' }
  }
}

export interface StateView extends BadgeView {
  description: string
}

/** What the filter is doing now, for the deadzone card's badge and line. */
export function stateView(state: CloakState): StateView {
  switch (state) {
    case 'holding':
      return {
        tone: 'success',
        label: 'Holding',
        description: 'The cursor is held still: the movement stays inside the ring.',
      }
    case 'following':
      return {
        tone: 'accent',
        label: 'Following',
        description: 'The cursor follows the mouse: it moved past the ring.',
      }
    case 'paused':
      return {
        tone: 'neutral',
        label: 'Waiting',
        description: 'Filtering starts when MSFS is the window in front.',
      }
    default:
      return {
        tone: 'neutral',
        label: 'Off',
        description: 'The filter is off: the mouse is never touched.',
      }
  }
}

/** The mouse-off card's badge and line: is the mouse on or off now, and why it stays on. */
export function mouseNowView(settings: CloakSettings, mouse: CloakMouse): StateView {
  if (mouse.off) {
    return {
      tone: 'warning',
      label: 'Mouse off',
      description: 'The mouse is off: MSFS sees no movement at all. The wake button turns it on.',
    }
  }
  if (settings.mouseOff === 'never') {
    return { tone: 'neutral', label: 'Mouse on', description: 'The mouse is never turned off.' }
  }
  if (mouse.blocker !== null) {
    return { tone: 'neutral', label: 'Mouse on', description: `It stays on: ${mouse.blocker}` }
  }
  const seconds = Math.round(settings.mouseOffAfterMs / 1000)
  return {
    tone: 'success',
    label: 'Mouse on',
    description:
      settings.mouseOff === 'idle'
        ? `Turns off after ${seconds} s without a deliberate move, or by the wake button.`
        : 'The wake button turns it off.',
  }
}

/** The wake button, as the pilot knows it. */
export function wakeButtonText(settings: CloakSettings, mouse: CloakMouse): string {
  if (mouse.picking) return 'Press the button on your controller now.'
  if (settings.wakeButton <= 0)
    return 'None yet: press Pick, then the button on your HOTAS or yoke.'
  const name = settings.wakeDeviceName || 'Controller'
  return `${name}: button ${settings.wakeButton}${mouse.wakePresent ? '' : ' (not connected)'}`
}

/** The pick button's label: the countdown while it listens. */
export function pickLabel(settings: CloakSettings, mouse: CloakMouse): string {
  if (mouse.picking) return `Listening… ${Math.max(1, Math.ceil(mouse.pickRemainingMs / 1000))} s`
  return settings.wakeButton > 0 ? 'Change' : 'Pick'
}

/** The admin helper, when it needs the pilot (else undefined): set up on the desktop. */
export function helperNotice(mouse: CloakMouse): string | undefined {
  if (!mouse.helperInstalled) {
    return 'Needs a one-time setup with admin rights: press Set up in the CursorCloak window on the desktop.'
  }
  if (mouse.helper === 'failed') {
    return `The helper didn't start${mouse.helperError ? `: ${mouse.helperError}` : ''}. See the CursorCloak window.`
  }
  return undefined
}

/** The calibrate button's label: the countdown while it measures. */
export function calibrateLabel(status: CloakStatus): string {
  if (!status.calibrating) return 'Calibrate (5 s, hands off the mouse)'
  const seconds = Math.max(1, Math.ceil(status.calibrationRemainingMs / 1000))
  return `Measuring… ${seconds} s, hands off`
}
