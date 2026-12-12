// Nobs CursorCloak, the Windows app this page shows and tunes: its API's shapes, read
// defensively (it is another program, maybe another version), and the page's texts.
// The app: ../nobs-fs-cursorcloak (src/ApiServer.cs). It works without SimTools; this page is
// a convenience for tuning it from inside the sim.

import type { BadgeTone } from '@nobs/ui'

/** The app's API: on this PC only. */
export const CURSOR_CLOAK_URL = 'http://127.0.0.1:47815'

export type CloakState = 'off' | 'paused' | 'holding' | 'following'

export interface CloakSettings {
  enabled: boolean
  /** The deadzone ring's radius, px of mouse movement. */
  radiusPx: number
  hideAfterMs: number
  recentreMs: number
  passWhileButtonHeld: boolean
  startWithWindows: boolean
  /** The ring grows with turbulence (CursorCloak 0.5 and later). */
  adaptive: boolean
  /** Steady aim: 0 off, up to 100 %. */
  smoothingPct: number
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
  /** The ring in use now, px: the set one, or wider in turbulence. */
  radiusNowPx: number
  /** The app grows the ring and smooths the aim (CursorCloak 0.5 and later): show their settings. */
  turbulence: boolean
  /** The largest shake of the last ~2 s while holding, px. */
  vibrationPx: number
  calibrating: boolean
  calibrationRemainingMs: number
  calibrationResult: string | null
  settings: CloakSettings
  limits: CloakLimits
  /** Oldest first. */
  trail: TrailPoint[]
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
}

const STATES: readonly CloakState[] = ['off', 'paused', 'holding', 'following']

type Json = Record<string, unknown>

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null
const num = (v: unknown, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback
const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback)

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
    radiusNowPx: num(json.radiusNowPx, num(s.radiusPx, 12)),
    turbulence: typeof s.adaptive === 'boolean',
    calibrating: bool(json.calibrating, false),
    calibrationRemainingMs: num(json.calibrationRemainingMs, 0),
    calibrationResult: typeof json.calibrationResult === 'string' ? json.calibrationResult : null,
    settings: {
      enabled: bool(s.enabled, true),
      radiusPx: num(s.radiusPx, 12),
      hideAfterMs: num(s.hideAfterMs, 800),
      recentreMs: num(s.recentreMs, 250),
      passWhileButtonHeld: bool(s.passWhileButtonHeld, true),
      startWithWindows: bool(s.startWithWindows, false),
      adaptive: bool(s.adaptive, false),
      smoothingPct: num(s.smoothingPct, 0),
    },
    limits: {
      radiusMin: num(l.radiusMin, DEFAULT_LIMITS.radiusMin),
      radiusMax: num(l.radiusMax, DEFAULT_LIMITS.radiusMax),
      rangePx: num(l.rangePx, DEFAULT_LIMITS.rangePx),
      hideAfterMin: num(l.hideAfterMin, DEFAULT_LIMITS.hideAfterMin),
      hideAfterMax: num(l.hideAfterMax, DEFAULT_LIMITS.hideAfterMax),
      recentreMin: num(l.recentreMin, DEFAULT_LIMITS.recentreMin),
      recentreMax: num(l.recentreMax, DEFAULT_LIMITS.recentreMax),
    },
    trail: parseTrail(json.trail),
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
        description: 'Waiting for MSFS in VR: the filter works only inside the sim.',
      }
    default:
      return {
        tone: 'neutral',
        label: 'Off',
        description: 'The filter is off: the mouse is never touched.',
      }
  }
}

/** The calibrate button's label: the countdown while it measures. */
export function calibrateLabel(status: CloakStatus): string {
  if (!status.calibrating) return 'Calibrate (5 s, hands off the mouse)'
  const seconds = Math.max(1, Math.ceil(status.calibrationRemainingMs / 1000))
  return `Measuring… ${seconds} s, hands off`
}
