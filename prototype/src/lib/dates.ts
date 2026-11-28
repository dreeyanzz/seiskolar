// Dates for the prototype. The demo's "today" is fixed at 20 September 2026, so every role
// tells one story (the team chose this date; screens and seed data are written around it).
// Date inputs hold ISO strings ("2026-09-20"); the records and screens show the long form
// ("20 September 2026"), so these helpers convert between the two and work out the
// countdown text scholars and coordinators see ("10 days left", "2 days past").

export const DEMO_TODAY_ISO = '2026-09-20'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** "2026-09-30" → "30 September 2026". Returns '' for an empty or malformed value. */
export function isoToLong(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '')
  if (!m) return ''
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`
}

/** "30 September 2026" or "30 Sep 2026" → "2026-09-30". Returns '' when it is not a full date. */
export function longToIso(long: string): string {
  const m = /^(\d{1,2}) ([A-Za-z]+) (\d{4})$/.exec((long || '').trim())
  if (!m) return ''
  const month = MONTHS.findIndex(
    (name) =>
      name.toLowerCase() === m[2].toLowerCase() ||
      name.slice(0, 3).toLowerCase() === m[2].toLowerCase(),
  )
  if (month < 0) return ''
  return `${m[3]}-${String(month + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`
}

/** Whole days from the demo's today to the date (negative when it has passed). */
export function daysFromToday(iso: string): number {
  const day = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))
  return Math.round((day(iso) - day(DEMO_TODAY_ISO)) / 86_400_000)
}

/** The countdown under a deadline: "10 days left", "1 day left", "due today", "2 days past". */
export function countdownText(iso: string): string {
  const n = daysFromToday(iso)
  if (n === 0) return 'due today'
  const days = `${Math.abs(n)} ${Math.abs(n) === 1 ? 'day' : 'days'}`
  return n > 0 ? `${days} left` : `${days} past`
}

/** The short deadline line on term lists: "30 Sep · 10 days left". */
export function deadlineShortText(iso: string): string {
  const long = isoToLong(iso)
  if (!long) return ''
  const [d, month] = long.split(' ')
  return `${d} ${month.slice(0, 3)} · ${countdownText(iso)}`
}
