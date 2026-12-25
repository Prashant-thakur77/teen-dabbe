// Pages slide like trays where the browser can. When it leaves a slide out, that is no fault, so nobody has to hear about it.
// This runs before the first picture of a page, so it cannot wait for the rest of the script.
for (const when of ['pageswap', 'pagereveal']) {
  addEventListener(when, ({ viewTransition: t }) => {
    for (const p of [t?.ready, t?.finished, t?.updateCallbackDone]) p?.catch(() => {})
  })
}
