import { SiteFoot } from '../site/Foot.tsx'
import { Header } from '../site/Header.tsx'
import { Scribble } from '../site/Scribble.tsx'

/** An address with nothing behind it is an empty box, and an empty box is there to be drawn in. */
export function Missing() {
  return (
    <div className="site">
      <Header />
      <main className="missing">
        <div>
          <h1>This box is empty</h1>
          <p className="lead">There is no page at this address. You can go <a href="/">back to the king</a>, or draw something in here yourself.</p>
        </div>
        <Scribble />
      </main>
      <SiteFoot bare />
    </div>
  )
}
