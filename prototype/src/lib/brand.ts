// SEIskolar's own brand colours, and the stand-in colours a school portal falls back to
// when a school has not set valid ones (FR-ADM-003). The stylesheet's source of truth for
// the DOST console colour is --primary in src/index.css; these constants are for the places
// where JavaScript sets or draws a colour itself: the per-portal --primary swap in
// StoreContext, the header's portal dot, the marks in Icons.jsx and portal settings.
// DESIGN.md names them: Ledger Navy and Marigold.

/** Ledger Navy: the DOST console's colour on the sign-in screens, and the SEIskolar mark's ink. */
export const SEISKOLAR_NAVY = '#16365c'
/** Marigold: the SEIskolar mark only, never fills, text or status. */
export const SEISKOLAR_MARIGOLD = '#f2b705'
/** A school portal's primary colour when the school has none (the CIT-U stand-in). */
export const SCHOOL_PRIMARY_FALLBACK = '#800000'
/** A school portal's secondary colour when the school has none. */
export const SCHOOL_ACCENT_FALLBACK = '#F2C200'
