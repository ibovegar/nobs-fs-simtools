// In flight's pure maths, formatting and setup — no React. Unit-tested.

export {
  type AltitudeConstraint,
  type BuiltRoute,
  buildRoute,
  type CollectedRoute,
  collectRouteFixes,
  describeRoute,
  fixesToLoad,
  greatCircleNm,
  icaoKey,
  initialBearingDeg,
  isSamePlan,
  type LatLon,
  offsetLatLon,
  type PlanAirport,
  type PlanRoute,
  planCruiseFt,
  type RouteFix,
  type RouteIcao,
  type RoutePhase,
  type RouteWaypoint,
  type SpeedConstraint,
  THRESHOLD_HEIGHT_FT,
} from '~/flightPlan/domain'
export { type CalculatorProfile, calculatorProfile } from './calculatorProfile'
export {
  type ClimbAnchor,
  type ClimbAnchorInput,
  CRUISE_REACHED_FT,
  climbAnchor,
} from './climbAnchor'
export {
  addClimbSample,
  type ClimbSample,
  type ClimbTarget,
  climbRateToHold,
} from './climbTarget'
export {
  CRUISE_MAX_FT,
  CRUISE_MIN_FT,
  CRUISE_STEPS_FT,
  type CruiseFieldView,
  type CruiseLevel,
  type CruiseSource,
  cruiseField,
  cruiseFromAltitude,
  cruiseLevel,
  cruiseRouteText,
} from './cruiseLevel'
export { type DescentGuidance, descentGuidance } from './descentGuidance'
export { advanceDistance, FEET_PER_NM, MIN_GROUNDSPEED_KT, rateForAngle } from './descentMath'
export {
  canBeDescentReference,
  type DescentReference,
  type DescentReferenceSource,
  descentTarget,
  finalApproachFixIndex,
  referenceAltitudeFt,
  resolveDescentReference,
} from './descentReference'
export {
  altitudeLimitText,
  type FixTooltipInput,
  type FixTooltipModel,
  fixTooltip,
  speedLimitText,
} from './fixTooltip'
export {
  type FlightPlanMessageStatus,
  type FlightPlanMessageView,
  flightPlanMessage,
} from './flightPlanMessage'
export {
  type FlightPlanResults,
  flightPlanResults,
  planningText,
  type ResultValue,
} from './flightPlanResults'
export {
  CRUISE_TOLERANCE_FT,
  cruiseRateFpm,
  type FlightPlanStatus,
  type FlightProgress,
  flightProgress,
  ON_PATH_TOLERANCE_FT,
  positionOnRoute,
  type RoutePosition,
} from './flightProgress'
export {
  formatAltitude,
  formatAltitudeLimit,
  formatDistance,
  formatDuration,
  formatInteger,
  formatRate,
  formatSpeedLimit,
  TRANSITION_ALTITUDE_FT,
} from './format'
export {
  GLIDEPATH_DEG,
  GLIDEPATH_TABLE_SPEEDS,
  GLIDEPATH_TOLERANCE_DEG,
  type GlidepathReading,
  type GlidepathRow,
  glidepathReading,
  glidepathTable,
  type PathState,
  pathAngleDeg,
  pathState,
  RULE_OF_THUMB_FACTOR,
  ruleOfThumbText,
} from './glidepath'
export {
  aimPointOffsetNm,
  type DistanceTick,
  DOT_DEG,
  distanceTicks,
  FULL_SCALE_DOTS,
  GLIDESLOPE_ANGLES,
  type GlideslopeInputs,
  type GlideslopePosition,
  glideslopeHeightFt,
  glideslopePosition,
  ON_SLOPE_DOTS,
  profileRangeNm,
  type SlopeState,
  slopeState,
  THRESHOLD_CROSSING_HEIGHT_FT,
} from './glideslope'
export {
  DEFAULT_GLIDESLOPE_SETUP,
  type DistanceSource,
  type GlideslopeSetup,
} from './glideslopeSetup'
export {
  angleForGradientDeg,
  CLIMB_FT_PER_NM,
  DESCENT_FT_PER_NM,
  FINAL_APPROACH_DEG,
  FINAL_APPROACH_FT_PER_NM,
  GENERIC_PROFILE_BASIS,
  gradientFtPerNm,
  PROFILE_ASSUMPTIONS,
  type ProfileBasis,
  type ProfileView,
} from './profileAssumptions'
export {
  type AircraftOnRoute,
  type AltitudeScale,
  altitudeScale,
  type ChartWaypoint,
  chartLabel,
  clipProfile,
  inClimbWindow,
  type LabelBox,
  labelWidthPx,
  type NamePlacementOptions,
  type NameRequest,
  niceStep,
  type PlacedName,
  placeNames,
  ticks,
  trendEnd,
  trendLengthPx,
  type ViewRange,
  viewRange,
} from './profileChart'
export {
  angleForVerticalSpeed,
  DEFAULT_DESCENT_SPEED_KIAS,
  DEFAULT_TOP_OF_DESCENT_FIELDS,
  liveVerticalSpeedFpm,
  type TopOfDescentField,
  type TopOfDescentFields,
  type TopOfDescentResult,
  topOfDescent,
} from './topOfDescent'
export {
  altitudeAt,
  computeVerticalProfile,
  type DescentTarget,
  type PlannedWaypoint,
  type ProfileInputs,
  type ProfilePoint,
  planWaypoints,
  type VerticalProfile,
} from './verticalProfile'
export {
  missingRouteNote,
  type ReferenceFlagModel,
  referenceNote,
  viaLabel,
  type WaypointRowModel,
  type WaypointRowState,
  type WaypointTableInput,
  waypointRows,
  waypointSummary,
} from './waypointTable'
