import { describe, expect, it } from 'vitest'
import { calendarFile, firstOn, googleLink, WEEKS, weeksFrom } from '../../shared/weekly.ts'

const at = (s: string) => new Date(s)
/** Puts the folded lines of a calendar file back together. */
const lines = (file: string) => file.replace(/\r\n /g, '').split('\r\n')
const value = (file: string, key: string) => lines(file).find((l) => l.startsWith(`${key}:`))?.slice(key.length + 1)

describe('the first story', () => {
  it.each([
    ['a Sunday from a Saturday', 0, '18:00', '2026-12-26T05:00', '2026-12-27T18:00'],
    ['today, while the hour is still ahead', 6, '18:00', '2026-12-26T17:59', '2026-12-26T18:00'],
    ['next week, once the hour has struck', 6, '18:00', '2026-12-26T18:00', '2027-01-02T18:00'],
    ['over the new year', 5, '07:30', '2026-12-28T12:00', '2027-01-01T07:30'],
  ])('is %s', (_, day, time, now, first) => {
    expect(firstOn(day, time, at(now))).toEqual(at(first))
  })

  it('is nothing without a time', () => {
    for (const time of ['', '18', '25:00', '10:75', 'ten']) expect(firstOn(0, time, at('2026-12-26T05:00')), time).toBeNull()
  })

  it('is followed by 51 more on the same day at the same hour', () => {
    const all = weeksFrom(at('2026-12-27T18:00'))
    expect(all).toHaveLength(WEEKS)
    expect(all.every((d) => d.getDay() === 0 && d.getHours() === 18)).toBe(true)
    expect(all.at(-1)).toEqual(at('2027-12-19T18:00'))
  })
})

describe('the calendar file', () => {
  const first = at('2026-12-27T18:00'), url = 'https://teen-dabbe.example/make'
  const make = (title: string) => calendarFile({ title, url, first }, at('2026-12-26T05:00:00Z'), 'abc')

  it('repeats for a year, at the hour of the phone, and rings', () => {
    const file = make('Story time')
    expect(value(file, 'DTSTART')).toBe('20261227T180000')
    expect(value(file, 'DTEND')).toBe('20261227T183000')
    expect(value(file, 'DTSTAMP')).toBe('20261226T050000Z')
    expect(value(file, 'RRULE')).toBe('FREQ=WEEKLY;BYDAY=SU;COUNT=52')
    expect(value(file, 'URL')).toBe(url)
    expect(lines(file)).toContain('TRIGGER:PT0S')
    expect(file.startsWith('BEGIN:VCALENDAR\r\n') && file.endsWith('END:VCALENDAR\r\n')).toBe(true)
  })

  it('keeps odd names in one line and gives them back whole', () => {
    expect(value(make('Mithi, Nana; and \\ co\nBEGIN:VEVENT'), 'SUMMARY')).toBe('Mithi\\, Nana\\; and \\\\ co\\nBEGIN:VEVENT')
  })

  it('folds long lines at 75 bytes and cuts no letter', () => {
    const title = 'ମିଠି → ଅଜା: ଗପ ସମୟ '.repeat(6).trim(), file = make(title)
    for (const row of file.split('\r\n')) expect(new TextEncoder().encode(row).length).toBeLessThanOrEqual(75)
    expect(value(file, 'SUMMARY')).toBe(title)
  })
})

it('opens their own calendar with the same entry', () => {
  const q = new URL(googleLink({ title: 'கதை நேரம்', url: 'https://x.example/make', first: at('2027-01-01T07:30') })).searchParams
  expect(q.get('dates')).toBe('20270101T073000/20270101T080000')
  expect(q.get('recur')).toBe('RRULE:FREQ=WEEKLY;BYDAY=FR;COUNT=52')
  expect(q.get('text')).toBe('கதை நேரம்')
})
