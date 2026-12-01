/**
 * Programme branding that is not a colour: names, alternative texts, and the paths of the
 * logo and graphic files. Colours are in tokens.css beside this file. Together the two files
 * are the only place that holds branding, so that it can be replaced in one folder.
 */
export const brand = {
  programmeName: 'פסגה',
  /** Alternative text of the programme logo, as the design system prescribes. */
  logoAlt: 'פסגה – המסע הניהולי',
  clientLogoAlt: 'מכבי שירותי בריאות',
  footerLine: 'תוכנית פסגה של מכבי שירותי בריאות',
  loginFooterLine: 'תוכנית של מכבי שירותי בריאות',

  logos: {
    /** Full colour. On white, mist or sky backgrounds only. */
    color: '/brand/logo-color.svg',
    /** White. On navy or darker backgrounds only. */
    white: '/brand/logo-white.svg',
    client: '/brand/maccabi-logo.png',
  },

  graphics: {
    /** The ridge from the logo: a decorative background, one per screen at most. */
    ridge: '/brand/ridge.svg',
    /** The brush stroke from the logo, with its gradient. */
    swoosh: '/brand/swoosh.svg',
  },
} as const;
