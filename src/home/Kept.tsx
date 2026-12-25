/** What the page keeps, and what it does not. Each line is true of the code, and /families says it at length. */
const FACTS = [
  ['Her voice', 'Written down, then gone. No recording of a person is stored, copied or given to the voice that performs.'],
  ['Her comic', 'Behind a private link that nobody can look up. It deletes itself after 1, 7 or 30 days.'],
  ['The answer', 'The server holds the face until he has guessed. Looking at the page\'s source does not help.'],
  ['Her words', 'As she said them. Nothing is corrected, nothing is marked, and there is no score.'],
] as const

export function Kept() {
  return (
    <section className="kept" aria-labelledby="kept">
      <h2 id="kept">What stays hers</h2>
      <dl>
        {FACTS.map(([what, how]) => <div key={what}><dt>{what}</dt><dd>{how}</dd></div>)}
      </dl>
      <a className="second-way" href="/families">Everything a parent asks</a>
    </section>
  )
}
