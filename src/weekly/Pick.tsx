import { useId, type MouseEvent } from 'react'
import { calendarFile, firstOn, googleLink } from '../../shared/weekly.ts'
import { useLang, useText, weekdayIn } from '../text/index.tsx'
import { Icon } from '../ui/icons.tsx'
import './weekly.css'

export type When = { day: number; time: string }
export const SUNDAY_EVENING: When = { day: 0, time: '18:00' }
type Props = { when: When; onWhen(when: When): void; who?: string }

/** A day, an hour, and two ways into the family's own calendar. Nothing goes to a server of ours. */
export function Pick({ when, onWhen, who = '' }: Props) {
  const t = useText()
  const lang = useLang()
  const group = useId()
  const first = firstOn(when.day, when.time, new Date())
  const url = `${location.origin}/make`

  /** The file is written at the tap, so that its first date is still ahead. */
  const save = (e: MouseEvent<HTMLAnchorElement>) => {
    const now = new Date(), start = firstOn(when.day, when.time, now)
    if (!start) return e.preventDefault()
    const title = who ? `${who}: ${t.storyTime}` : t.storyTime
    const file = URL.createObjectURL(new Blob([calendarFile({ title, url, first: start }, now, crypto.randomUUID())], { type: 'text/calendar;charset=utf-8' }))
    e.currentTarget.href = file
    setTimeout(() => URL.revokeObjectURL(file), 60_000)
  }

  return (
    <div className="pick-week">
      <fieldset className="week-days">
        <legend>{t.whichDay}</legend>
        {Array.from({ length: 7 }, (_, day) => (
          <label key={day}>
            <input type="radio" name={group} aria-label={weekdayIn(lang, day, 'long')} checked={when.day === day} onChange={() => onWhen({ ...when, day })} />
            <span aria-hidden="true">{weekdayIn(lang, day, 'short')}</span>
          </label>
        ))}
      </fieldset>
      <label className="week-hour"><span>{t.whatTime}</span><input type="time" value={when.time} required onChange={(e) => onWhen({ ...when, time: e.target.value })} /></label>
      {first && (
        <div className="row">
          <a className="button" href="#week" download="teen-dabbe.ics" onClick={save}><Icon name="calendar" /> {t.toCalendar}</a>
          <a className="quiet" href={googleLink({ title: t.storyTime, url, first })} target="_blank" rel="noreferrer" lang="en">Google Calendar</a>
        </div>
      )}
      <p className="hint">{t.weeklyHere}</p>
    </div>
  )
}
