/** One story every week, in the family's own calendar. The file is made on the device and nobody else gets it. */
export const WEEKS = 52
const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const
/** The entry holds half an hour. */
const LASTS = 30

/** The next such day (0 is Sunday) and hour that is still ahead. */
export function firstOn(day: number, time: string, now: Date): Date | null {
  const [h, m] = /^(\d\d):(\d\d)/.exec(time)?.slice(1).map(Number) ?? []
  if (h === undefined || m === undefined || h > 23 || m > 59) return null
  const on = (ahead: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead, h, m)
  const ahead = (day - now.getDay() + 7) % 7
  return on(ahead) > now ? on(ahead) : on(ahead + 7)
}

/** The same hour on every such day for a year, clock changes or not. */
export const weeksFrom = (first: Date): Date[] =>
  Array.from({ length: WEEKS }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + 7 * i, first.getHours(), first.getMinutes()))

const two = (n: number) => String(n).padStart(2, '0')
/** Without a time zone: six o'clock is six o'clock wherever the phone is. */
const local = (d: Date) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`
const until = (d: Date) => new Date(d.getTime() + LASTS * 60_000)
const rule = (first: Date) => `RRULE:FREQ=WEEKLY;BYDAY=${DAYS[first.getDay()]};COUNT=${WEEKS}`

const plain = (s: string) => s.replace(/\\/g, '\\\\').replace(/[,;]/g, '\\$&').replace(/\r?\n/g, '\\n')
/** A line of the file may hold 75 bytes. A letter is never cut in two. */
function fold(line: string): string {
  const size = (s: string) => new TextEncoder().encode(s).length
  let out = '', row = ''
  for (const c of line) {
    if (size(row + c) > 75) { out += row + '\r\n'; row = ' ' }
    row += c
  }
  return out + row
}

export type Weekly = { title: string; url: string; first: Date }

export function calendarFile({ title, url, first }: Weekly, now: Date, id: string): string {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Teen Dabbe//Every week//EN', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:${id}@teen-dabbe`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${local(first)}`, `DTEND:${local(until(first))}`, rule(first),
    `SUMMARY:${plain(title)}`, `DESCRIPTION:${plain(url)}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0S', `DESCRIPTION:${plain(title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n')
}

/** Opens their own calendar with the entry filled in. An address is no place for a name, so there is none in it. */
export const googleLink = ({ title, url, first }: Weekly): string =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE', text: title, details: url, dates: `${local(first)}/${local(until(first))}`, recur: rule(first),
  })}`
