// The sim's flight plan as a positioned route, shared by the pages that show it: the pure
// route building (`domain/`, which page domains may import as `~/flightPlan/domain`) and
// the hook that loads it from the sim.
export * from './domain'
export * from './hooks'
