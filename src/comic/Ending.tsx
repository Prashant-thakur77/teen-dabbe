import type { ReactNode } from 'react'
import { webLang } from '../../shared/languages.ts'
import type { Names } from '../../shared/names.ts'
import type { HiddenBox } from '../../shared/types.ts'
import { bothNames } from '../../shared/names.ts'
import { Rays } from '../print/Label.tsx'
import { Felt } from '../stage/Felt.tsx'
import { fill, useText } from '../text/index.tsx'
import { Ask } from '../ui/Ask.tsx'
import { FaceIcon } from '../ui/faces.tsx'
import { PlayAll } from '../ui/PlayAll.tsx'
import { Burst, Stamp } from '../ui/Reveal.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import type { useShow } from '../useShow.ts'
import './ending.css'

type Props = {
  boxes: HiddenBox[]
  names: Names | undefined
  show: ReturnType<typeof useShow>
  /** How many faces were heard right. */
  count: string | false
  /** The way on. */
  children: ReactNode
  /** To keep: the film, the print and the weekly evening. */
  keep: ReactNode
}

/** The comic is whole: a poster with the four boxes, who picked and who heard which face, and the two names under it. */
export function Ending({ boxes, names, show: { now, ends, playing, show, ...rest }, count, children, keep }: Props) {
  const t = useText()
  return (
    <div className="ending">
      <div className="poster">
        <Rays />
        {names && <p className="unseen">{bothNames(names)}</p>}
        <Ask key="whole" of="whole" />
        {count && <p className="big">{count}</p>}
        <div key={ends} className={`strip four${ends ? ' bow' : ''}`}>
          {boxes.map((b, i) => (
            <figure key={b.n} className={now === i ? 'speaks-now' : ''}>
              <button type="button" className="paper" aria-label={`${t.again}: ${fill(t.box, { n: b.n })}`} onClick={() => void show(i, true)}>
                <Burst face={b.truth?.meant ?? null} mouth={b.mouth} />
                <Felt atOnce drawing={b.drawing} mouth={b.mouth} face={b.truth?.meant ?? null} playing={now === i ? playing : null} />
                <Stamp face={b.truth?.meant ?? null} />
              </button>
              <figcaption {...(b.truth?.meant ? { className: `as-${b.truth.meant}` } : {})}>
                {b.truth && <SpokenLine line={b.truth.line} lang={b.truth.lang} beats={b.truth.beats} playing={now === i ? playing : null} />}
                {!b.truth && b.caption && <p lang={webLang(b.caption.lang)}>{b.caption.line}</p>}
                {b.plays === 'performed' ? <Pair box={b} names={names && (b.by === 'child' ? names : { from: names.to, to: names.from })} /> : <span>{b.plays === 'own' ? t.ownVoice : t.silent}</span>}
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="row">
          <PlayAll show={{ now, ends, playing, show, ...rest }} />
          {children}
        </div>
        <div className="grass" aria-hidden="true" />
      </div>
      <div className="poster-band" aria-hidden="true">
        <p>{names?.from && names.to ? <><b>{names.from}</b> <i>+</i> <b>{names.to}</b></> : <b>{names?.from || names?.to || t.threeBoxes}</b>}</p>
        <span>{boxes.map((b) => b.truth && b.plays === 'performed' && <FaceIcon key={b.n} face={b.truth.meant!} />)}</span>
      </div>
      <div className="keeps">{keep}</div>
    </div>
  )
}

/** The face that was picked beside the face that was heard. When they are the same, somebody has drawn a ring round them. */
function Pair({ box, names }: { box: HiddenBox; names: Names | undefined }) {
  const t = useText()
  const rows = [[t.picked, names?.from, box.truth?.meant], [t.heardAs, names?.to, box.guess?.face]] as const
  return (
    <dl className={`two-faces both${box.guess?.right ? ' same' : ''}`}>
      {rows.map(([did, name, face]) => (
        <div key={did}>
          <dt {...(name ? { className: 'named' } : {})}>{name ? <>{name}<span className="unseen">: {did}</span></> : did}</dt>
          <dd>{face ? <><FaceIcon face={face} /><span className="unseen">{t.faces[face]}</span></> : t.notYet}</dd>
        </div>
      ))}
      {box.guess?.right && <svg className="ring" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M52 10C98-2 172 4 190 34c14 34-34 58-92 60C40 96 4 78 8 48 12 18 62 4 126 9" /></svg>}
    </dl>
  )
}
