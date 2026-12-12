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
  simOnly: boolean
  /** The deadzone ring's radius, px of mouse movement. */
  radiusPx: number
  hideAfterMs: number
  recentreMs: number
  passWhileButtonHeld: boolean
  startWithWindows: boolean
  /** Filter inside MSFS too, with the app's OpenXR layer (VR). */
  vrLayer: boolean
}

/**
 * The app's VR layer (CursorCloak 0.3.0 and later): off (the setting), waiting (MSFS isn't in VR
 * yet), filtering (inside MSFS), failed (loaded, but it couldn't reach the sim's mouse input).
 */
export type VrLayerState = 'off' | 'waiting' | 'filtering' | 'failed'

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
  /** The largest shake of the last ~2 s while holding, px. */
  vibrationPx: number
  calibrating: boolean
  calibrationRemainingMs: number
  calibrationResult: string | null
  settings: CloakSettings
  limits: CloakLimits
  /** Oldest first. */
  trail: TrailPoint[]
  /** Undefined from an app without the VR layer (before 0.3.0). */
  vrLayer: VrLayerState | undefined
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
const VR_LAYER_STATES: readonly VrLayerState[] = ['off', 'waiting', 'filtering', 'failed']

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
      vrLayer: bool(s.vrLayer, false),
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
    vrLayer: VR_LAYER_STATES.find((x) => x === json.vrLayer),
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

/** The VR layer's switch hint: what it does now (as in the CursorCloak window). */
export function vrLayerHint(state: VrLayerState): string {
  switch (state) {
    case 'filtering':
      return 'Filtering inside MSFS: the sim gets only what passes the ring.'
    case 'failed':
      return "Loaded in MSFS, but it couldn't reach the sim's mouse input (see the app's log)."
    case 'off':
      return 'Off: in VR, MSFS sees every movement.'
    default:
      return "Starts with MSFS's VR (an OpenXR layer). Restart MSFS after turning it on."
  }
}

/** The calibrate button's label: the countdown while it measures. */
export function calibrateLabel(status: CloakStatus): string {
  if (!status.calibrating) return 'Calibrate (5 s, hands off the mouse)'
  const seconds = Math.max(1, Math.ceil(status.calibrationRemainingMs / 1000))
  return `Measuring… ${seconds} s, hands off`
}
