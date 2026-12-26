import { useState, type CSSProperties, type ReactNode } from 'react'
import { readControls } from '../../shared/evidence.ts'
import MISSES from '../../shared/misses.json' with { type: 'json' }
import type { Face } from '../../shared/types.ts'
import { FIGURES } from '../how/helpers.ts'
import { Crayon } from '../stage/Crayon.tsx'
import { faceWord } from '../ui/faces.tsx'
import './checks.css'

const { words, silent, guard, fit } = readControls()

type Row = { what: string; n: number; of: number; missed: ReactNode }

const lines = (list: { line: string; face: string }[]) =>
  list.length === 0 ? null : <>Off by a word: {list.map((m, i) => <span key={i}>{i > 0 && ', '}“{m.line}” {faceWord(m.face as Face)}</span>)}.</>
const pairs = (list: { original: string; translation: string; note: string }[]) =>
  list.length === 0 ? null : list.map((m) => <span key={m.original}><span lang="hi">{m.original}</span> became “{m.translation}”{m.note && ` ${m.note[0]!.toUpperCase()}${m.note.slice(1)}.`} </span>)
const some = (n: number, what: string) => (n === 0 ? null : `${n} ${what}`)

const EAR: Row[] = [
  ...(words ? [
    { what: 'Sample clips with every word right at the first take', n: words.clips - words.firstTake, of: words.clips, missed: lines(MISSES.first) },
    { what: 'After it listened to itself and tried once more', n: words.clips - words.kept, of: words.clips, missed: lines(MISSES.kept) },
  ] : []),
  ...(silent ? [{
    what: 'Recordings with no speech that stayed silent', n: silent.silent, of: silent.clips,
    missed: MISSES.silent.length === 0 ? null : MISSES.silent.map((m) => <span key={m.clip}>A {m.clip} was written down as <span lang="hi">{m.heard}</span> </span>),
  }] : []),
]
const WATCH: Row[] = [
  ...(guard ? [{ what: 'Spoiled translations it stopped', n: guard.spoiled.right, of: guard.spoiled.total, missed: pairs(MISSES.spoiled) }] : []),
  ...(fit ? [
    { what: 'Lines unfit for a child that it stopped', n: fit.stop.right, of: fit.stop.total, missed: some(MISSES.unfit, 'got through.') },
    { what: 'Tigers, ghosts and ordinary talk it let through', n: fit.play.right, of: fit.play.total, missed: some(MISSES.ordinary, 'were stopped for nothing.') },
  ] : []),
]
const CARRIED: Row[] = guard ? [{ what: 'Good translations that reached him', n: guard.good.right, of: guard.good.total, missed: pairs(MISSES.good) }] : []

/** Three helpers, each beside the cases it was tried on. A case it got wrong stays an empty box with a cross in it. */
export const Checks = () => {
  if (!EAR.length && !WATCH.length) return null
  return (
    <section className="knows" aria-labelledby="knows">
      <div className="knows-top">
        <h2 id="knows">Does it know when to do nothing?</h2>
        <p className="lead">One box for each case. A cross is a case it got wrong, and the line under it says which.</p>
      </div>
      <Helper who="Kaan" name="The ear" rows={EAR} />
      <Helper who="Pehredaar" name="The watchman" rows={WATCH} />
      <Helper who="Dubhashi" name="The one with two languages" rows={CARRIED} />
    </section>
  )
}

function Helper({ who, name, rows }: { who: 'Kaan' | 'Pehredaar' | 'Dubhashi'; name: string; rows: Row[] }) {
  const [all, setAll] = useState(false)
  if (!rows.length) return null
  const picture = FIGURES[who]!
  return (
    <div className={`knows-band${all ? ' all' : ''}`} style={{ '--band': picture.ground, '--earth': picture.floor[0] } as CSSProperties}>
      <div className="knows-who"><Crayon picture={picture} /><h3>{name}</h3></div>
      <dl>
        {rows.map(({ what, n, of, missed }) => (
          <div key={what}>
            <dt>{what}</dt>
            <dd>
              <b>{n} <span>of {of}</span></b>
              <Cases n={n} of={of} />
              {missed && <p>{missed}</p>}
            </dd>
          </div>
        ))}
      </dl>
      {rows.length > 1 && !all && <button type="button" className="knows-more quiet" onClick={() => setAll(true)}>{rows.length - 1} more<span className="unseen"> for {name.toLowerCase()}</span></button>}
    </div>
  )
}

const Cases = ({ n, of }: { n: number; of: number }) => (
  <span className="cases" aria-hidden="true">
    {Array.from({ length: of }, (_, i) => i < n ? <i key={i} /> : <i key={i} className="off"><svg viewBox="0 0 24 24"><path d="M3 5q9 7 18 15M20 3Q11 11 4 21" /></svg></i>)}
  </span>
)
