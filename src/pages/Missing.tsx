import { Brand, Foot } from '../ui/Foot.tsx'

export function Missing() {
  return (
    <div className="page">
      <header className="top"><Brand /></header>
      <main className="plain">
        <h1>This box is empty.</h1>
        <p>There is no page here. The king is on the first page.</p>
        <a className="button" href="/">Go to the king</a>
      </main>
      <Foot />
    </div>
  )
}
