import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Lang } from '../../shared/types.ts'
import type { SaidKey, SaidList } from '../../shared/page-voice.ts'
import { isQuiet, loadFile, wake, type Playing } from '../sound.ts'
import { keep, kept } from '../store.ts'
import { useLang, useText } from '../text/index.tsx'
import { Icon } from './icons.tsx'

/** A question is not read out twice in a row when only the panel under it changes. */
const SAME_AGAIN = 20_000
/** Long enough to see the new step first. */
const BREATH = 350

let files: SaidList['files'] = {}
let asked: Promise<void> | null = null
let known = false
/** Without the list there are no stored voices, and the page stays as quiet as before. */
const getList = () => (asked ??= fetch('/say/list.json').then((r) => r.json() as Promise<SaidList>).then((l) => void (files = l.files), () => {}).then(() => void (known = true)))

// ---------- on or off, for every page in this browser ----------

const KEY = 'td.aloud'
const watchers = new Set<() => void>()
const isOn = () => kept(KEY) !== 'no'
const flip = () => {
  keep(KEY, isOn() ? 'no' : 'yes')
  watchers.forEach((w) => w())
}
const watch = (w: () => void) => {
  watchers.add(w)
  return () => void watchers.delete(w)
}
export const useAloud = () => useSyncExternalStore(watch, isOn)

/** `null` until the list is here. */
function useHas(lang: Lang): boolean | null {
  const [has, setHas] = useState(known ? !!files[lang] : null)
  useEffect(() => {
    let gone = false
    void getList().then(() => !gone && setHas(!!files[lang]))
    return () => {
      gone = true
    }
  }, [lang])
  return has
}

/** Turns the reading voice on and off. It looks like a switch, so nobody takes it for the button that reads one question. */
export function Aloud() {
  const t = useText()
  const on = useAloud()
  if (!useHas(useLang())) return null
  return <button type="button" className="aloud" aria-pressed={on} onClick={flip}><Icon name={on ? 'voice' : 'mute'} /><span>{t.aloud}</span><i aria-hidden="true" /></button>
}

// ---------- one question ----------

let last: { key: string; at: number } | null = null

type Props = {
  /** The words on the page. */
  of: SaidKey
  /** What is read out when it comes up, if not the same. `null` waits. */
  first?: SaidKey | null
  as?: 'h1' | 'p'
  /** The heading that names the step. */
  id?: string
  /** The first sentence large, the rest below it. */
  big?: boolean
}

/** A heading that can be heard. It is read out once by itself, if the page may make a sound and nothing else is playing. */
export function Ask({ of, first = of, as: Tag = 'h1', id = 'step', big = false }: Props) {
  const t = useText()
  const lang = useLang()
  const has = useHas(lang)
  const on = useAloud()
  const [playing, setPlaying] = useState<Playing | null>(null)
  const mine = useRef<Playing | null>(null)
  /** Counts the steps, so a question that was still loading when she moved on is not read out over the next one. */
  const step = useRef(0)

  const say = useCallback(async (key: SaidKey, asked: boolean) => {
    const file = files[lang]?.[key]
    if (!file) return
    const then = step.current
    const clip = await loadFile(file).catch(() => null)
    if (!clip || step.current !== then || (!asked && !isQuiet())) return
    last = { key: `${lang} ${key}`, at: Date.now() }
    const now = clip.play()
    mine.current = now
    setPlaying(now)
    await now.done
    setPlaying((p) => (p === now ? null : p))
  }, [lang])

  useEffect(() => {
    if (!has || !on || !first) return
    let timer: ReturnType<typeof setTimeout>
    const soon = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        const again = last && last.key === `${lang} ${first}` && Date.now() - last.at < SAME_AGAIN
        if (isQuiet() && !again) void say(first, false)
      }, BREATH)
    }
    soon()
    // Browsers keep a page silent until the first touch. Then the question on it is read out.
    const touched = () => { wake(); soon() }
    addEventListener('click', touched, { once: true })
    return () => {
      clearTimeout(timer)
      removeEventListener('click', touched)
      step.current++
      mine.current?.stop()
    }
  }, [has, on, first, lang, say])

  const [head, rest] = big ? (/^(.*?[.।])\s+(.+)$/.exec(t[of])?.slice(1) ?? [t[of]]) : [t[of]]
  return (
    <div className={`ask${rest ? ' in-two' : ''}`}>
      <Tag {...(Tag === 'h1' ? { id } : { className: 'big' })}>{rest ? <><b>{head}</b> {rest}</> : head}</Tag>{'\u00a0'}
      {has === null && <span className="say" style={{ visibility: 'hidden' }} aria-hidden="true" />}
      {has && (
        <button type="button" className={`say${playing ? ' on' : ''}`} aria-label={`${t.hearThis}: ${t[of]}`} onClick={() => { wake(); void say(of, true) }}>
          <Icon name="voice" />
        </button>
      )}
    </div>
  )
}
