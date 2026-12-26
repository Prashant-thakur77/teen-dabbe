// Pages slide like trays where the browser can. When it leaves a slide out, that is no fault, so nobody has to hear about it.
// This runs before the first picture of a page, so it cannot wait for the rest of the script.
for (const when of ['pageswap', 'pagereveal']) {
  addEventListener(when, ({ viewTransition: t }) => {
    for (const p of [t?.ready, t?.finished, t?.updateCallbackDone]) p?.catch(() => {})
  })
}

// Each public page has a ground of its own. It is there before the page is, so the way from one to the next shows no other colour.
const GROUND = { how: '#f7dc1b', voices: '#0b1457', families: '#f0a0bd', builders: '#f4efdc', results: '#f58a07', try: '#0b1457', judges: '#0b1457' }
const first = location.pathname.split('/')[1]
if (!/^(make|paper|c|listen)$/.test(first)) {
  const ground = GROUND[first] ?? '#f7dc1b'
  document.documentElement.style.setProperty('--ground', ground)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', ground)
}

// The family's screens have a night lamp. It has to be known before the first picture too, or a dark room would flash white.
const ownRooms = /^\/(make|paper|c\/)/
const wants = (() => { try { return localStorage.getItem('lamp') } catch { return null } })()
if (ownRooms.test(location.pathname) && (wants ? wants === 'on' : matchMedia('(prefers-color-scheme: dark)').matches)) {
  document.documentElement.dataset.night = ''
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', '#0b1243')
}
