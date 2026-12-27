import { webLang } from '../../shared/languages.ts'
import type { Names } from '../../shared/names.ts'
import type { HiddenBox } from '../../shared/types.ts'
import { fill, useText } from '../text/index.tsx'
import { Felt } from '../stage/Felt.tsx'
import { FaceIcon } from '../ui/faces.tsx'
import { Burst } from '../ui/Reveal.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import type { useShow } from '../useShow.ts'

type Props = {
  boxes: HiddenBox[]
  names: Names | undefined
  /** Box four is still being thought about: its place is kept. */
  coming: boolean
  show: ReturnType<typeof useShow>
}

/** The boxes side by side, each with the face that was picked and the face that was heard. */
export function Strip({ boxes, names, coming, show: { now, ends, playing, show } }: Props) {
  const t = useText()
  return (
    <div key={ends} className={`strip four${ends ? ' bow' : ''}`}>
      {boxes.map((b, i) => (
        <figure key={b.n}>
          <button type="button" className={`paper${now === i ? ' speaking' : ''}`} aria-label={`${t.again}: ${fill(t.box, { n: b.n })}`} onClick={() => void show(i, true)}>
            <Burst face={b.truth?.meant ?? null} mouth={b.mouth} />
            <Felt atOnce drawing={b.drawing} mouth={b.mouth} face={b.truth?.meant ?? null} playing={now === i ? playing : null} />
          </button>
          <figcaption {...(b.truth?.meant ? { className: `as-${b.truth.meant}` } : {})}>
            {b.truth && <SpokenLine line={b.truth.line} lang={b.truth.lang} beats={b.truth.beats} playing={now === i ? playing : null} />}
            {!b.truth && b.caption && <p lang={webLang(b.caption.lang)}>{b.caption.line}</p>}
            {b.plays === 'performed' ? <TwoFaces row box={b} names={names && (b.by === 'child' ? names : { from: names.to, to: names.from })} /> : b.plays === 'own' ? t.ownVoice : t.silent}
          </figcaption>
        </figure>
      ))}
      {coming && <figure className="to-come" aria-hidden="true"><div>4</div><figcaption>{names?.to}</figcaption></figure>}
    </div>
  )
}

/** The face that was picked, and the face that was heard. */
export function TwoFaces({ box, names, row = false }: { box: HiddenBox; names?: Names | undefined; /** Under a small box: only the two faces, with a name below each. */ row?: boolean }) {
  const t = useText()
  const rows = [[t.picked, names?.from, box.truth?.meant], [t.heardAs, names?.to, box.guess?.face]] as const
  return (
    <dl className={`two-faces${row ? ' in-row' : ''}`}>
      {rows.map(([did, name, face]) => (
        <div key={did}>
          <dt>{name ? <>{name}<span className="unseen">: {did}</span></> : did}</dt>
          <dd>{face ? <><FaceIcon face={face} /> <span {...(row ? { className: 'unseen' } : {})}>{t.faces[face]}</span></> : <><i className="no-face" aria-hidden="true" /><span className="unseen">{t.notYet}</span></>}</dd>
        </div>
      ))}
    </dl>
  )
}
