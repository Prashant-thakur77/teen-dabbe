import { useState } from 'react'
import ask from './pics/kit-1-wide.webp'
import askPhone from './pics/kit-1-phone.webp'
import play from './pics/kit-2-wide.webp'
import playPhone from './pics/kit-2-phone.webp'
import end from './pics/kit-3-wide.webp'
import endPhone from './pics/kit-3-phone.webp'

const SCREENS = [
  { name: 'Before', wide: ask, phone: askPhone, alt: 'The first screen of the kit: what will happen, and the question "Do you understand the language of the lines?" with Yes, start and Not really' },
  { name: 'Each line', wide: play, phone: playPhone, alt: 'Line 3 of 8: a red button plays the line again, and under it are four faces to choose from, angry, sad, laugh and whisper' },
  { name: 'After', wide: end, phone: endPhone, alt: 'The last screen: thank you, please do not tell the next person what you heard, and a button that hands it to the next listener' },
]

/** What a listener sees, one screen at a time and as large as on their phone. */
export function KitScreens() {
  const [at, setAt] = useState(1)
  const now = SCREENS[at]!
  return (
    <figure className="kit-screens">
      <picture key={at}>
        <source media="(max-width: 900px)" srcSet={now.phone} width={684} height={1280} />
        <img src={now.wide} width={1280} height={860} loading="lazy" alt={now.alt} />
      </picture>
      <figcaption role="group" aria-label="What a listener sees">
        {SCREENS.map((s, i) => <button key={s.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>{s.name}</button>)}
      </figcaption>
    </figure>
  )
}
