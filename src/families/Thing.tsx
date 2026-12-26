import { Crayon } from '../stage/Crayon.tsx'
import { FaceIcon } from '../ui/faces.tsx'
import { picture, type How, type What } from './things.ts'

/** The thing itself, drawn small in crayon, and what holds it. The face is printed, as it is everywhere else, and the words are type. */
export function Thing({ what, how }: { what: What; how: How }) {
  return (
    <span className={`thing h-${how} w-${what}`} aria-hidden="true">
      {what === 'face' && <svg viewBox="0 0 64 64" className="t-face"><FaceIcon face="laugh" place={{ x: 2, y: 2, width: 60, height: 60 }} /></svg>}
      {!(what === 'face' && how === 'yes') && <Crayon picture={picture(what, how)} share={0.2} />}
      {what === 'words' && <span lang="hi" className="print t-words">मेरा{how !== 'later' && <>{' '}<br />आम</>}</span>}
    </span>
  )
}
