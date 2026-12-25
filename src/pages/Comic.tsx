import { useCallback, useEffect, useState } from 'react'
import { namesIn, readsInLink } from '../../shared/names.ts'
import type { View } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import { Guest } from '../comic/Guest.tsx'
import { Maker } from '../comic/Maker.tsx'
import { fourKeyOf, hersIsShown, keepReads, mineOf, readsIn, showHers } from '../keep.ts'
import { InLanguage, sayFail, useText } from '../text/index.tsx'
import { Brand } from '../ui/Brand.tsx'
import { PageLang } from '../ui/PageLang.tsx'

/**
 * A private comic. Its maker sees the guesses. Anyone else is the one who guesses.
 * `?look=1` shows the maker the other page without playing it. `?as=guest` plays it in the same browser.
 */
export function Comic({ id }: { id: string }) {
  const [{ own, look }] = useState(() => {
    const asked = new URLSearchParams(location.search)
    const own = asked.get('as') === 'guest' ? undefined : mineOf(id)
    return { own, look: !!own && asked.get('look') === '1' }
  })
  const [names] = useState(() => namesIn(location.hash) ?? own?.names)
  const [view, setView] = useState<View | null>(null)
  const [fail, setFail] = useState<ApiFail | null>(null)
  const [hers, setHers] = useState(false)
  const key = own?.ownerKey

  const load = useCallback(async () => {
    try {
      const v = await api.comic(id, key, look, fourKeyOf(id))
      if (v.mine) setHers(hersIsShown(v.childLang))
      else if (!look) keepReads(v.elderLang)
      setView(v)
      setFail(null)
    } catch (e) {
      setFail(e instanceof ApiFail ? e : new ApiFail('server', 'Something broke on our side.', true))
    }
  }, [id, key, look])
  useEffect(() => void load(), [load])

  if (!view) {
    return (
      <div className="page">
        <header className="top"><Brand /></header>
        <main className="plain">{fail && <InLanguage lang={readsInLink(location.hash) ?? readsIn()}><NoComic fail={fail} onAgain={() => void load()} /></InLanguage>}</main>
      </div>
    )
  }
  if (view.mine) {
    return (
      <InLanguage lang={hers ? view.childLang : 'en-IN'}>
        <Maker id={id} ownerKey={key!} view={view} names={names} reload={load} switcher={<PageLang lang={view.childLang} hers={hers} onHers={(yes) => { setHers(yes); showHers(yes) }} />} />
      </InLanguage>
    )
  }
  return <InLanguage lang={view.elderLang}><Guest id={id} view={view} names={names} look={look ? (hersIsShown(view.childLang) ? view.childLang : 'en-IN') : null} reload={load} /></InLanguage>
}

/** The link says which language its reader reads. The comic itself is no longer there to ask. */
function NoComic({ fail, onAgain }: { fail: ApiFail; onAgain(): void }) {
  const t = useText()
  return (
    <>
      <h1>{sayFail(fail, t)}</h1>
      {fail.retry ? <button type="button" className="button" onClick={onAgain}>{t.tryAgain}</button> : <a className="button" href="/make">{t.startNew}</a>}
    </>
  )
}
