# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.17.0] - 2026-12-24

### Added

- **SimBrief**: set your SimBrief Pilot ID in Settings, and when the sim has no flight plan,
  SimTools uses your latest SimBrief plan (In flight's flight plan; on Info › Airport, Show FP
  and the airport field, which follows its departure and then its destination).
- **Info › Airport**: ILS and localizer frequencies in the wind graphic, written at each runway
  end.
- **Info › Airport**: around the aircraft, the picked airport's landing runway drawn to scale
  (with its ILS course, or its extended centreline without one, the airport's name, course and
  distance beside it) on a range ring with a faint ring halfway. The range is Auto (zooming in
  as you near), 5 to 320 nm, or Whole plan (the entire flight plan in view); the aircraft symbol
  grows and shrinks with it.
  Out of range, the airport's marker on the ring shows the way.
- **Info › Airport**: a Show FP switch draws the flight plan in the wind graphic, around the
  aircraft and around the airport: its legs and fixes, and the destination runway's ILS course
  in pink. Other ILS courses are grey.
- **Info › Airport**: the picked airport's QNH (hPa and inHg, from its METAR) beside the GPS and
  DME distances.
- **Info › Airport**: the airport list offers your most recent airports first, then the closest
  ones. While it's open the graphic steps aside, and the keyboard can be hidden to see the whole
  list (the button beside the field brings it back).
- **In flight › Flight plan**: change the cruise altitude when ATC or the weather gives you
  another level (or fill it from the aircraft's altitude); the profile, TOC and TOD follow it.

### Changed

- **In flight › Flight plan**: when the approach's first fix is "at or above" an altitude, the
  descent stays one straight line to the runway, crossing it higher, instead of levelling off at
  it (the TOD comes later).
- **In flight › Flight plan**: the descent is planned as flown for real: a continuous descent
  (CDO) that levels only for the last 2 nm before joining the glide path, at the final approach
  fix, instead of long level stretches; and the final approach at the 3° glide path.
- **In flight › Flight plan**: the descent is always planned at 3°, the standard VNAV path, so
  the TOD matches a GTN 750 / G1000 (it was the aircraft's own angle, e.g. 2.6° in the Caravan).
  The aircraft's descent speed is still the speed to hold.
- **Info › Airport**: a bigger wind graphic; the card fills the panel's height and the graphic
  grows with it.

### Fixed

- **In flight › Flight plan**: the descent V/S follows the drawn path: 0 over a level stretch
  (with "Level at 4,000 for 8 nm"), instead of a steady descent that took you below the path.

## [0.16.2] - 2026-12-13

### Changed

- **Apps menu**: CursorCloak has its new logo (the mouse, as in the Windows tray).
- **Tabs**: the Settings and apps icons are bigger, and the selected tab's line is thicker.

### Fixed

- **Tabs**: no gap between the tabs and the line under the tab bar in the sim; hovering a tab
  now fills the bar's full height.

## [0.16.1] - 2026-12-13

### Fixed

- **Mouse**: the page uses the full width of the panel, with the same margins as the other pages.

## [0.16.0] - 2026-12-13

### Added

- **Mouse**: for Nobs CursorCloak 0.5: *Grow the ring in turbulence* and *Steady aim* in the
  Filter card, and the diagram shows the ring in use when turbulence has grown it ("12 → 22 px").

### Fixed

- **Tabs**: the selected tab's line now sits on the bottom of the tab bar in the sim (0.15.1's
  fix still left it just under the label there). The apps button's line too.

## [0.15.3] - 2026-12-12

### Changed

- **Mouse**: for Nobs CursorCloak 0.4, which works only inside MSFS in VR: *Only while MSFS is in
  front* and *Filter inside MSFS (VR)* are gone, and the page says when it waits for MSFS in VR.

## [0.15.2] - 2026-12-12

### Added

- **Mouse**: *Filter inside MSFS (VR)*, the VR layer of Nobs CursorCloak 0.3.0, which holds the
  rig's vibration back inside the sim; its switch shows whether it is filtering.

### Fixed

- **Mouse**: with a large deadzone, its size ("50 px") was cut off under the diagram: it now
  moves inside the ring.

## [0.15.1] - 2026-12-11

### Fixed

- The panel no longer freezes when you open the apps menu or a help ("?") text: clicks reach
  them again, so you can pick an app and close the text with a tap outside.
- **Tabs**: the selected tab's line sits on the bottom of the tab bar in the sim (it sat just
  under the label).

## [0.15.0] - 2026-12-11

### Added

- **Apps menu** (the small grid button before Settings): companion apps by logo and name, like
  the taskbar's hidden icons in Windows. The first is **CursorCloak**, the Windows app that keeps
  a motion rig's vibration from waking the mouse cursor. Its page tunes it from the sim: a circle
  diagram of the mouse's movement with the deadzone as a ring you drag, Calibrate, and its
  settings; its badge shows what the filter does live. It opens while the app is running;
  otherwise it is greyed out.

### Changed

- **Tabs**: a lower tab bar, no gaps between the tabs so their labels fit instead of being cut
  short. The selected tab's line is a little thicker, sits on the bottom of the tab bar in the
  sim too, and no longer runs past an icon-only tab's icon.
- **Wider panel** by default (30 instead of 26). A panel you already resized keeps its size.

## [0.14.0] - 2026-12-06

### Added

- **Settings › Colour theme**: pick the colours of SimTools from round swatches: Plum (the
  default), Navy, Taupe or Brown.

### Changed

- **New look**: deep plum-navy with a pink accent, underlined tabs and a soft glow behind each
  page's main results. The Airport compass glows like a radar with a yellow wind arrow, and the
  flight plan profile is a thin white line over a soft shaded area.

### Removed

- The light theme: every colour theme is dark.

## [0.13.0] - 2026-12-05

### Added

- **Info › Airport**: each runway's length (in metres) written beside it on the airport
  picture, and each airport's longest runway in the airport list.

### Changed

- **Info**: split into two tabs, Aircraft (callsign, aircraft, QNH) and Airport (the nav
  display). The open tab is remembered.

## [0.12.0] - 2026-11-28

### Added

- **Info › Nav display**: the course to fly to the airport (magnetic, as on the heading bug) next to
  the airport or aircraft marker on the ring.
- **AzurPoly Rafale C**: recognised, with its takeoff speeds (130 kt clean, 155 kt heavy) on
  the Planning tab. The Info tab leaves out the aircraft card for it.

### Changed

- **Info**: the Wind card is now called Nav display, and comes before the barometric pressure.

## [0.11.2] - 2026-11-28

### Added

- **Info › Wind**: the distance to the picked airport under the graph, both over the
  ground (GPS) and the slant distance through the air (DME).

## [0.11.0] - 2026-11-28

### Added

- **Info › Wind**: the airport's runways can be shown heading up, turned as seen from the
  cockpit, with your aircraft on the ring on the side it's approaching from and its
  distance. The runway to land on has its centreline extended, to show where to line up.
- **Info › Wind**: with the aircraft's wind shown, the picked airport is marked on the ring
  with its distance, pointing the way to fly.

### Fixed

- **Info › Wind**: picking an airport could leave the sim's controls captured by SimTools
  until it was closed.
- The first flight plan load in a flight no longer asks the sim for every waypoint at once,
  which could make the sim stutter (e.g. a motion rig pausing).

## [0.10.2] - 2026-11-26

### Changed

- **In flight › Flight plan**: in the TBM 850 the recommended descent speed comes down to
  170 KIAS by the approach's first fix (the manual has the gear and approach flaps under
  178 kt), with a cue when to start slowing down.

## [0.10.1] - 2026-11-26

### Fixed

- Help ("?") texts: a tap outside closes them also when the sim only sends mouse presses,
  and a long one never covers the whole panel (it scrolls inside), so there's always an
  outside to tap.

## [0.10.0] - 2026-11-26

### Added

- **Info**: a "Heading up" switch on the wind graph: your heading at the top, the compass and
  the wind turning with you.

### Fixed

- **In flight › Flight plan**: the cruise altitude is read from the flight plan again (it
  showed FL100 "assumed" when the avionics' copy of the plan had none).
- Help ("?") texts close again with a tap outside them (in the sim they stayed open).

## [0.9.0] - 2026-11-26

### Added

- **Info**: the wind on a north-up compass, where you are (your aircraft and its heading) or
  at an airport from its METAR, with its runways and the one into the wind in green. Pick
  the airport from the ones near you, or find it by its code or name.
- **Info**: with a flight plan, the wind card follows it: the departure airport and runway
  at the start, the destination and its runway once you've left.

### Changed

- Each page opens where you left it scrolled, also after closing and reopening SimTools.

### Fixed

- **In flight › Flight plan**: the "Plan TOD to …" button on the lowest fixes in the side
  view did nothing in the sim.

## [0.8.0] - 2026-11-25

### Added

- **Info**: the barometric pressure (QNH) where you are, in hPa and inHg.
- **In flight › Flight plan**: in the descent, the speed to fly next to the vertical speed.

### Fixed

- **In flight › Flight plan**: the "Plan TOD to …" button on a fix in the side view did
  nothing in the sim.

## [0.7.0] - 2026-11-24

### Added

- **In flight › Flight plan**: tap a fix in the side view to plan the TOD to it.

### Changed

- **In flight › Flight plan**: in the climb, shows the vertical speed that holds the aircraft's
  recommended climb speed with your present power.
- **In flight › Flight plan**: in the descent, shows a live vertical speed to the TOD
  reference that corrects for wind and being high or low, with a cue when a
  speed limit ahead needs slowing down and a warning when you're too high.

- **In flight › TOD calculator**: one descent speed (the aircraft's by default) replaces the
  start and end speeds, the vertical speed follows your groundspeed live, and an optional
  level-off distance keeps room to slow down. Your saved calculator inputs are reset.

- **Info**: the 737-600 shows its descent speeds (280 kt, 250 kt below 10,000 ft), also used
  by the TOD calculator and the Flight plan.

### Fixed

- **Grand Caravan**: descent speed 155 kt (was 140 kt), matching its descent table.
- **In flight › TOD calculator**: you no longer reach the end altitude miles before the target.
- **In flight › Flight plan**: the TOD uses the aircraft's descent figures from cruise to the
  TOD reference, not all the way to sea level.
- **In flight › Flight plan**: fixes show the altitude set in the EFB flight plan and their
  exact charted limit, with no rounding and no calculated "planned" altitude.

## [0.6.0] - 2026-11-22

### Added

- **In flight › Flight plan**: tap a fix in the side view for its altitude and speed limits,
  planned altitude, distance and time to go.

### Changed

- **In flight › Flight plan**: the climb is planned from where you are, so TOC moves with
  you (a late or slower climb isn't "behind" anymore) and stays where you reach cruise.
- A page that crashes shows the error and what SimTools did just before, instead of a blank
  panel.

### Fixed

- **In flight › Flight plan**: opening it could crash the sim, or leave the panel blank.
- **In flight › Flight plan**: the airports and fixes of the plan sometimes never loaded.

## [0.5.0] - 2026-11-22

### Added

- **In flight › Flight plan**: the side view shows the departure and arrival runways
  (labelled like the FMS, e.g. RW01L), with the takeoff roll on the departure runway, names
  every fix, and flags the fix the TOD is planned to.

### Changed

- **In flight › Flight plan**: the waypoint list shows only what the sim gives (altitude and
  speed restrictions), with no calculated "Plan" column and no orange "missed" warning. How
  each fix is reached (SID, STAR, APP, airway, runway) has its own Via column. The side view
  no longer draws the restriction markers; they're in the waypoint list.

## [0.4.0] - 2026-11-22

### Added

- **Settings › Size**: a UI scale and a text size, for high-resolution VR headsets where
  SimTools looks small.
- **In flight › Flight plan**: tap the flag on a waypoint to plan the TOD to that fix.

### Changed

- **In flight › Flight plan**: the TOD is planned to the first approach fix with an altitude
  limit (usually the IAF) instead of the runway.
- **In flight › TOD calculator**: both speeds are groundspeed, and the Wind field is gone
  (groundspeed already includes the wind).
- **Settings**: the Control size setting is gone; use Size instead.

### Fixed

- **In flight › Flight plan**: a plan sent to the avionics or filed with ATC now shows, even
  when the EFB's route is empty.
- Settings are kept when the sim restarts.

## [0.3.0] - 2026-11-20

### Added

- **Info** tab: your callsign on an on-screen keypad, the aircraft loaded in the sim, and
  its climb, cruise, descent and approach speeds (Caravan, TBM 850, King Air 350, Q400,
  Dash 8).
- **In flight › Flight plan**: the sim's flight plan as a vertical profile, with climb,
  cruise and descent within the procedures' altitude limits and TOC / TOD worked out. It
  shows the number that matters now (to TOC, to TOD, or how far off the path you are), a
  side view and a waypoint list, and uses the aircraft's own climb and descent where
  SimTools has figures.
- **In flight › TOD calculator**: the descent.vercel.app top-of-descent calculator, with
  steppers and "fill from the sim" buttons.
- **Planning**: TBM 850 takeoff data.
- A "back to top" button on long pages.

### Changed

- **Planning** (was Takeoff) follows the aircraft loaded in the sim, with no picker. An
  aircraft without data says so instead of showing another aircraft's numbers.
- **Planning** only recommends the flaps, and shows whether the lever matches. Warnings
  have their own panels, the runway number comes from the heading, and weight and
  conditions are filled from the sim with one tap.
- The tabs are in flight order: Info, Planning, In flight (was Descent), Notes, Settings.
- The GS tool is hidden for now.
- Closing the panel stops SimTools completely, so it costs the sim nothing while closed.

### Fixed

- SimTools could not start in the sim.
- Lighter on the sim: fewer animations and fewer sim reads.

## [0.2.0] - 2026-11-14

### Added

- **Takeoff** tab: V1 / VR / V2, flaps and trim from weight, CG, temperature and pressure
  altitude, for the Caravan, King Air 350, Dash 8-100 / 200 / 300, Q400 and 737-400 / 600.
  With a runway picture, a flap and trim side view, and warnings.

### Fixed

- Notes drawing was very slow in the sim.

## [0.1.0] - 2026-11-14

First release of **Nobs SimTools**, a toolbar panel for Microsoft Flight Simulator 2024 with
flight tools for VR and 2D. Install it with the setup `.exe`, or unzip `community.zip` into
your Community folder, then open SimTools from the sim's toolbar.

### Added

- **Notes**: freehand drawing, quick ATC entry (ATIS, runway, frequency, squawk, altitude,
  heading, speed, QNH) and free text with an on-screen keyboard.
- **Descent**: a top-of-descent calculator and a glideslope view with an ILS-style dot scale.
- **Settings**: dark or light theme, control size and drag-to-scroll direction.
- Scrolling made for VR: a draggable scrollbar, and drag anywhere on a page to scroll.
- SimTools remembers where you left off, also after closing the sim.
- Windows installer with an uninstaller.
