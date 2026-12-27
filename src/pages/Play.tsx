import { ActItOut } from '../play/ActItOut.tsx'
import { Director } from '../play/Director.tsx'
import { EarGame } from '../play/EarGame.tsx'
import { SiteFoot } from '../site/Foot.tsx'
import { Header } from '../site/Header.tsx'
import '../ui/ask-letters.css'
import '../play/play.css'

export function Play() {
  return (
    <div className="site">
      <Header here="/play" />
      <main>
        <EarGame />
        <ActItOut />
        <Director />
      </main>
      <SiteFoot short />
    </div>
  )
}
