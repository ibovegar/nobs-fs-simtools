import { Mouse2Outlined } from '@lineiconshq/free-icons'
import type { IconData } from '@nobs/ui'

/** The logo's rounded square (x 1, y 1, 26 × 26, corner radius 10), as a path. */
const SQUARE =
  'M11 1H17A10 10 0 0 1 27 11V17A10 10 0 0 1 17 27H11A10 10 0 0 1 1 17V11A10 10 0 0 1 11 1Z'

/** The logo's mouse: its outline, then the body and the two buttons inside it. */
const MOUSE =
  'M7.75005 12.2227C7.75005 8.77088 10.5483 5.97266 14.0001 5.97266C17.4519 5.97266 20.2501 8.77089 20.2501 12.2227V16.3893C20.2501 19.8411 17.4519 22.6393 14.0001 22.6393C10.5483 22.6393 7.75005 19.8411 7.75005 16.3893V12.8557C7.75002 12.853 7.75 12.8503 7.75 12.8477C7.75 12.845 7.75002 12.8422 7.75005 12.8396V12.2227Z' +
  'M9.00005 13.4727V16.3893C9.00005 19.1507 11.2386 21.3893 14.0001 21.3893C16.7615 21.3893 19.0001 19.1507 19.0001 16.3893V13.4727H9.00005Z' +
  'M13.3751 12.2227V7.26134C10.9086 7.5689 9.00007 9.67289 9.00005 12.2227H13.3751Z' +
  'M14.6251 12.2227H19.0001C19 9.67289 17.0915 7.5689 14.6251 7.26134V12.2227Z'

/**
 * The logo's gradient (gold to purple, top left to bottom right). A brand mark keeps its own
 * colours: the one place SimTools draws colours that are not theme tokens. The id is unique in
 * the panel (the icon is drawn once, on its tab).
 */
const GRADIENT_ID = 'nobs-cursorcloak-logo'
const GRADIENT = `<defs><linearGradient id="${GRADIENT_ID}" x1="-1.5" y1="2" x2="27" y2="27" gradientUnits="userSpaceOnUse"><stop stop-color="#E0A71F"/><stop offset="1" stop-color="#75117A"/></linearGradient></defs>`

/**
 * The Nobs CursorCloak logo, in full colour, for the Mouse tab: the gradient square and the
 * white mouse, the same on every tab state. The app's logo, which this copies (keep the paths
 * and colours in step): ../nobs-fs-cursorcloak/installer/assets/logo.svg.
 */
export const CursorCloakIcon: IconData = {
  ...Mouse2Outlined,
  name: 'CursorCloakIcon',
  viewBox: '0 0 28 28',
  svg:
    GRADIENT +
    `<path d="${SQUARE}" fill="url(#${GRADIENT_ID})"/>` +
    `<path d="${MOUSE}" fill="white" stroke="white" stroke-width="0.2"/>`,
}
