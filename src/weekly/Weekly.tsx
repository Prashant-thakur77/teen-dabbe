import { useState } from 'react'
import { bothNames, type Names } from '../../shared/names.ts'
import { useText } from '../text/index.tsx'
import { Icon } from '../ui/icons.tsx'
import { Pick, SUNDAY_EVENING } from './Pick.tsx'

/** Under a finished comic: the same evening again next week, if they like. */
export function Weekly({ names }: { names: Names | undefined }) {
  const t = useText()
  const [when, setWhen] = useState(SUNDAY_EVENING)
  const [open, setOpen] = useState(false)
  return (
    <div className="weekly">
      <button type="button" className="quiet" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="calendar" /> {t.weekly}</button>
      {open && <Pick when={when} onWhen={setWhen} {...(names ? { who: bothNames(names) } : {})} />}
    </div>
  )
}
