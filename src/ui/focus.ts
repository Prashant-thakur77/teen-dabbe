/**
 * A step that goes away takes the focus with it, and the next key press would start from the top of the page.
 * The heading of the new step gets it instead, which also makes a screen reader say where one is.
 * A small part that changes in place is marked with `data-keep`: there the next button gets it, and nobody leaves their place.
 */
export function keepFocus(): void {
  let last: Element | null = null
  let part: Element | null = null
  addEventListener('focusin', (e) => {
    last = e.target as Element
    part = last.closest('[data-keep]')
  })
  new MutationObserver(() => {
    if (!last || last.isConnected || (document.activeElement && document.activeElement !== document.body)) return
    const near = part?.isConnected && part.querySelector<HTMLElement>('button:not(:disabled), a[href]')
    if (near) return near.focus({ preventScroll: true })
    const heading = document.querySelector<HTMLElement>('#step, main h1')
    if (!heading) return
    last = null
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
  }).observe(document.body, { childList: true, subtree: true })
}
