import { useCallback, useEffect, useMemo, useState } from 'react'
import { actorsIn } from '../../shared/figures.ts'
import { webLang } from '../../shared/languages.ts'
import type { StoredBox, View } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import { makeFourKey } from '../keep.ts'
import { Bench } from '../make/Bench.tsx'
import { clearFour, drawingOf, emptyBox, hasInk, loadFour, saveFour, type Box, type Question } from '../make/draft.ts'
import { toCarry, type Going } from '../make/going.ts'
import { andStill, Look, StillSame, type Carry } from '../make/Look.tsx'
import { nameOf } from '../make/TouchStep.tsx'
import { fill, sayFail, useText } from '../text/index.tsx'
import { Alert } from '../ui/Alert.tsx'
import { Icon } from '../ui/icons.tsx'
import { usePlayer } from '../usePlayer.ts'

/** The last box, drawn by the one who has just guessed the other three. `onSent` hears if it is really there, or if somebody with the same link was first. */
export function BoxFour({ id, view, question, onSent }: { id: string; view: View; question: Question | undefined; onSent(mine: boolean): void }) {
  const t = useText()
  const [box, setBox] = useState<Box>(() => loadFour(id, view.elderLang) ?? { ...emptyBox(), voice: 'dost' })
  const [allow, setAllow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [say, setSay] = useState('')
  const { play } = usePlayer()
  const [across, setAcross] = useState<Carry & { of: string } | null>(null)
  const [open, setOpen] = useState(false)
  /** A line that has to be carried into her language. It is looked at first, as a parent looks at hers. */
  const going = toCarry(box, 4, view.elderLang)
  const crossing = going && going.said.lang !== view.childLang ? going : null
  const got = crossing && across?.of === crossing.key ? across : null
  const change = useCallback((p: Partial<Box>) => { setSay(''); setBox((b) => ({ ...b, ...p })) }, [])
  const own = box.plays === 'own'
  // One who never draws can let her figure answer.
  const cast = useMemo(() => actorsIn(view.boxes.filter((b) => b.by === 'child')), [view.boxes])
  useEffect(() => void saveFour(id, box), [id, box])
  useEffect(() => {
    if (question) setBox((b) => (hasInk(b) || b.asked ? b : { ...b, asked: question }))
  }, [question])

  /** Says what went wrong, or nothing. */
  const trying = async (work: () => Promise<void>): Promise<string | null> => {
    try {
      await work()
      return null
    } catch (e) {
      return sayFail(e instanceof ApiFail ? e : { code: 'server', message: t.broke }, t)
    }
  }
  const carry = async ({ said, key }: Going, his?: string) => {
    const now = await api.carry(said, view.childLang, his)
    setAcross({ ...(his === undefined ? now : andStill(got, now, his)), of: key })
  }
  const look = async (x: Going) => {
    setBusy(true)
    setSay((await trying(() => carry(x))) ?? '')
    setBusy(false)
  }

  const send = async () => {
    setBusy(true)
    setSay('')
    const wrong = await trying(async () => {
      const carried = got?.carried ?? null
      const four: StoredBox = {
        n: 4, by: 'elder', drawing: drawingOf(box), ...(box.mouth ? { mouth: box.mouth } : {}), plays: box.plays, lang: box.lang ?? view.elderLang,
        ...(box.line ? { line: box.line } : {}), take: box.plays === 'performed' ? box.take : null, carried, own: own ? box.own : null,
      }
      const { yours } = await api.sendFour(id, four, allow, makeFourKey(id))
      if (yours) clearFour()
      onSent(yours)
    })
    if (!wrong) return
    setSay(wrong)
    setBusy(false)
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
          <h1 id="step">{box.take ? fill(t.saidIt, { name: nameOf(box.voice, t) }) : box.plays === 'silent' ? t.silent : t.boxReady.replace('{n}', '4')}</h1>
          {box.line && <blockquote className="line"><p lang={webLang(box.lang ?? view.elderLang)}>{box.line}</p>{box.face && <p className="second">{t.faces[box.face]}</p>}</blockquote>}
          {own && <label className="tick"><input type="checkbox" checked={allow} onChange={(e) => setAllow(e.target.checked)} /> <span>{t.ownTick}</span></label>}
          {got && (
            <section className="looks" aria-label={t.theyHear}>
              {(got.carried.guard.passed || got.maybe) && <StillSame />}
              <ol className="across" aria-live="polite">
                <Look key={got.carried.sig} n={4} said={crossing!.said} tape={own} got={got} theirs={view.childLang} mine play={play} onEditing={setOpen} onHis={(his) => trying(() => carry(crossing!, his))} />
              </ol>
            </section>
          )}
          {open && <p className="hint" role="status">{t.finishFirst}</p>}
          <div className="row">
            {crossing && !got
              ? <button type="button" className="button" aria-busy={busy} disabled={busy} onClick={() => void look(crossing)}>{busy ? t.working : t.lookSend} {!busy && <Icon name="next" />}</button>
              : <button type="button" className="button" aria-busy={busy} disabled={busy || open || (own && !allow)} onClick={() => void send()}>{busy ? t.sending : t.send} {!busy && <Icon name="next" />}</button>}
            {!busy && <button type="button" className="quiet" onClick={() => change({ step: box.plays === 'silent' ? 'draw' : 'hear' })}>{got ? t.openAgain : t.fix}</button>}
          </div>
          {say && <Alert>{say}</Alert>}
        </>
      }
    />
  )
}
