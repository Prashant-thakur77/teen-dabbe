// Pages slide like trays where the browser can. When it leaves a slide out, that is no fault, so nobody has to hear about it.
// This runs before the first picture of a page, so it cannot wait for the rest of the script.
for (const when of ['pageswap', 'pagereveal']) {
  addEventListener(when, ({ viewTransition: t }) => {
    for (const p of [t?.ready, t?.finished, t?.updateCallbackDone]) p?.catch(() => {})
  })
}

// The family's screens have a night lamp. It has to be known before the first picture too, or a dark room would flash white.
const ownRooms = /^\/(make|paper|c\/)/
const wants = (() => { try { return localStorage.getItem('lamp') } catch { return null } })()
if (ownRooms.test(location.pathname) && (wants ? wants === 'on' : matchMedia('(prefers-color-scheme: dark)').matches)) {
  document.documentElement.dataset.night = ''
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', '#0b1243')
}
