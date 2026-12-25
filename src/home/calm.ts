/** Runs once the page has loaded and has nothing better to do. Gives back a way to call it off. */
export function whenCalm(then: () => void): () => void {
  let off = false
  const run = () => void (off || then())
  const wait = () => ('requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 2000 }) : setTimeout(run, 400))
  if (document.readyState === 'complete') wait()
  else addEventListener('load', wait, { once: true })
  return () => void (off = true)
}
