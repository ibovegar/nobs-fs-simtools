// Dassault Rafale C (AzurPoly's Rafale C F3-R for MSFS 2024).
//
// AzurPoly manual / docs.azurpoly.com/rafale (revision 8): "Takeoff speed (clean
// configuration) 130 kts", "(heavy configuration) 155 kts" (rotate there, "follow the fixed
// 13-degree pitch reference on the HUD"); max takeoff weight 24,500 kg, empty 9,350 kg,
// internal fuel 4,700 kg. No trailing-edge flaps (the slats are automatic); pitch and roll
// trim are managed by the flight controls. Takeoff: brakes on, full dry power, release, full
// afterburner.
//
// Laid out as 'single' (VR and the speed at 50 ft): a fighter has no V1 / V2. Estimates, as
// the manual gives none:
// - "clean or lightly loaded" taken as 14,500 kg (empty + full internal fuel + pilot, gun
//   and air-to-air missiles); "heavy" as the max takeoff weight.
// - The speed at 50 ft: 10 kt over VR (at full afterburner it accelerates at about 0.8 g,
//   the manual's HUD figure, so it is quickly past it).
// - Runway needed at max takeoff weight: about 750 m (ground roll to 155 kt at roughly
//   0.5 g with 2 × 75 kN afterburner thrust, plus the climb to 50 ft).
import type { AircraftProfile } from '../types'

export const rafaleC: AircraftProfile = {
  id: 'rafale-c',
  engines: 'single',
  maxTakeoffWeightKg: 24_500,
  weightUnit: 'kg',
  defaultFlapId: 'none',
  flaps: [
    {
      id: 'none',
      label: 'None',
      angleDeg: 0,
      fieldLengthM: 750,
      speeds: {
        kind: 'weight-table',
        points: [
          { weightKg: 14_500, vr: 130, v2: 140 },
          { weightKg: 24_500, vr: 155, v2: 165 },
        ],
      },
    },
  ],
  trim: {
    kind: 'advice',
    text: 'No pitch trim to set: the flight controls trim pitch and roll. Rudder trim neutral.',
  },
  notes: [
    'No flaps: the slats move by themselves.',
    'Brakes on, full dry power; release the brakes, then full afterburner.',
    'Rotate smoothly to the 13° pitch reference on the HUD; gear up once climbing.',
    'VR from AzurPoly (130 kt clean, 155 kt heavy); the 50 ft speed and runway are estimates.',
  ],
  sources: [
    'AzurPoly Rafale manual and docs.azurpoly.com/rafale: reference speeds, weights, takeoff procedure',
    'Estimated: the 50 ft speed and the runway needed (no published figures)',
  ],
}
