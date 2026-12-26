import { useCallback, useEffect, useMemo, useState } from 'react'
import { actorsIn } from '../../shared/figures.ts'
import { webLang } from '../../shared/languages.ts'
import type { Carried, StoredBox, View } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import { makeFourKey } from '../keep.ts'
import { Bench } from '../make/Bench.tsx'
import { clearFour, drawingOf, emptyBox, hasInk, loadFour, saveFour, type Box, type Question } from '../make/draft.ts'
import { nameOf } from '../make/TouchStep.tsx'
import { fill, sayFail, useText } from '../text/index.tsx'
import { Alert } from '../ui/Alert.tsx'
import { Icon } from '../ui/icons.tsx'

/** The last box, drawn by the one who has just guessed the other three. `onSent` hears if it is really there, or if somebody with the same link was first. */
export function BoxFour({ id, view, question, onSent }: { id: string; view: View; question: Question | undefined; onSent(mine: boolean): void }) {
  const t = useText()
  const [box, setBox] = useState<Box>(() => loadFour(id, view.elderLang) ?? { ...emptyBox(), voice: 'dost' })
  const [allow, setAllow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [say, setSay] = useState('')
  const change = useCallback((p: Partial<Box>) => setBox((b) => ({ ...b, ...p })), [])
  const own = box.plays === 'own'
  // One who never draws can let her figure answer.
  const cast = useMemo(() => actorsIn(view.boxes.filter((b) => b.by === 'child')), [view.boxes])
  useEffect(() => void saveFour(id, box), [id, box])
  useEffect(() => {
    if (question) setBox((b) => (hasInk(b) || b.asked ? b : { ...b, asked: question }))
  }, [question])

  const send = async () => {
    setBusy(true)
    setSay('')
    try {
      let carried: Carried | null = null
      if (box.plays === 'performed' && box.take && box.take.lang !== view.childLang) {
        const { line, lang, face, voice } = box.take
        carried = (await api.carry({ line, lang, face, voice }, view.childLang)).carried
      }
      const four: StoredBox = {
        n: 4, by: 'elder', drawing: drawingOf(box), ...(box.mouth ? { mouth: box.mouth } : {}), plays: box.plays, lang: box.lang ?? view.elderLang,
        ...(box.line ? { line: box.line } : {}), take: box.plays === 'performed' ? box.take : null, carried, own: own ? box.own : null,
      }
      const { yours } = await api.sendFour(id, four, allow, makeFourKey(id))
      if (yours) clearFour()
      onSent(yours)
    } catch (e) {
      setSay(sayFail(e instanceof ApiFail ? e : { code: 'server', message: t.broke }, t))
      setBusy(false)
    }
  }

  return (
    <Bench
      box={box}
      lang={view.elderLang}
      // A comic a grandparent made back is opened by a child, whose voice needs a parent's yes.
      adult={!view.back}
      title="draw"
      under={t.anyScribble}
      cast={cast}
      next={t.next}
      boardLabel={`${t.draw} ${box.strokes.length}`}
      onChange={change}
      onNext={() => {}}
      finished={
        <>
          <h1 id="step">{box.take ? fill(t.saidIt, { name: nameOf(box.voice, t) }) : t.yourTurn}</h1>
          {box.line && <blockquote className="line"><p lang={webLang(box.lang ?? view.elderLang)}>{box.line}</p>{box.face && <p className="second">{t.faces[box.face]}</p>}</blockquote>}
          {own && <label className="tick"><input type="checkbox" checked={allow} onChange={(e) => setAllow(e.target.checked)} /> <span>{t.ownTick}</span></label>}
          <div className="row">
            <button type="button" className="button" aria-busy={busy} disabled={busy || (own && !allow)} onClick={() => void send()}>{busy ? t.sending : t.send} {!busy && <Icon name="next" />}</button>
            {!busy && <button type="button" className="quiet" onClick={() => change({ step: box.plays === 'silent' ? 'draw' : 'hear' })}>{t.fix}</button>}
          </div>
          {say && <Alert>{say}</Alert>}
        </>
      }
    />
  )
}
