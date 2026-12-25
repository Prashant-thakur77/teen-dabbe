/**
 * A step that goes away takes the focus with it, and the next key press would start from the top of the page.
 * The heading of the new step gets it instead, which also makes a screen reader say where one is.
 */
export function keepFocus(): void {
  let last: Element | null = null
  addEventListener('focusin', (e) => (last = e.target as Element))
  new MutationObserver(() => {
    if (!last || last.isConnected || (document.activeElement && document.activeElement !== document.body)) return
    const heading = document.querySelector<HTMLElement>('#step, main h1')
    if (!heading) return
    last = null
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
  }).observe(document.body, { childList: true, subtree: true })
}
