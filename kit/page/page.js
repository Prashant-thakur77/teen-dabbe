const $ = (id) => document.getElementById(id)
const PERSON = 'listener'
const LISTEN_FIRST = 700
const post = async (path, body) => {
  const res = await fetch(path, { method: 'POST', body: JSON.stringify(body) })
  if (!res.ok) throw new Error(String(res.status))
  return res.status === 204 ? null : res.json()
}
const show = (id) => ['ask', 'test', 'end'].forEach((name) => ($(name).hidden = name !== id))
// randomUUID needs a secure page, and a phone in the same room opens this one over plain http.
const newPerson = () => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('')

let rounds = []
let total = 0
const player = new Audio()
let heardMs = 0
let began = 0
let opening = 0

async function start(understands) {
  const person = localStorage.getItem(PERSON) ?? newPerson()
  const seat = await post('/start', { person, understands })
  if (!seat) return
  localStorage.setItem(PERSON, person)
  rounds = seat.rounds
  total = seat.total
  $('feelings').replaceChildren(
    ...seat.feelings.map((f) => {
      const b = document.createElement('button')
      // The four feelings of this app have a face. Any other word stands alone.
      if (['angry', 'sad', 'laugh', 'whisper'].includes(f)) b.append(Object.assign(document.createElement('img'), { src: `/face/${f}.svg`, alt: '' }))
      b.append(f)
      b.onclick = () => guess(f)
      return b
    }),
  )
  next()
}

function next() {
  if (rounds.length === 0) return show('end')
  show('test')
  $('count').textContent = `Line ${total - rounds.length + 1} of ${total}`
  $('play').textContent = 'Play the line'
  heardMs = 0
  $('play').disabled = false
  lock(true)
}

/** The feelings open only after their own line has started. */
const lock = (on) => {
  clearTimeout(opening)
  $('feelings').querySelectorAll('button').forEach((b) => (b.disabled = on))
}

$('play').onclick = async () => {
  player.src = `/clip/${rounds[0]}`
  try {
    await player.play()
    began = Date.now()
    $('note').textContent = ''
    $('play').textContent = 'Play it again'
    clearTimeout(opening)
    opening = setTimeout(() => lock(false), LISTEN_FIRST)
  } catch (e) {
    // An answer that was given while the line was starting again.
    if (e.name === 'AbortError') return
    $('note').textContent = 'The sound did not start. Turn the volume up and tap again.'
  }
}

async function guess(heard) {
  lock(true)
  $('play').disabled = true
  heardMs = Date.now() - began
  player.pause()
  try {
    await post('/guess', { round: rounds[0], heard, heardMs })
    rounds.shift()
    next()
  } catch {
    $('note').textContent = 'That answer did not arrive. Tap it again.'
    $('play').disabled = false
    lock(false)
  }
}

document.querySelectorAll('[data-understands]').forEach((b) => {
  b.onclick = () => start(b.dataset.understands === '1').catch(() => ($('trouble').textContent = 'The test could not start. Is this phone in the same Wi-Fi?'))
})
$('again').onclick = () => {
  localStorage.removeItem(PERSON)
  show('ask')
}
// Goes on where this listener stopped, if this test knows them.
if (localStorage.getItem(PERSON)) start().catch(() => {})
