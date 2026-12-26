import { SITE } from '../../shared/repo.ts'
import { ROWS, SHEET } from '../../shared/sheet.ts'
import { FACES } from '../../shared/types.ts'
import { en } from '../text/en.ts'
import { FaceIcon, HINDI } from '../ui/faces.tsx'

/** Printed at home from a copy that runs on this computer, the sheet names the public address. */
const HOST = /^(localhost|127\.)/.test(location.host) ? SITE : location.host
const square = (x: number, y: number, size: number) => <rect key={`${x},${y}`} x={x - size / 2} y={y - size / 2} width={size} height={size} />

/** The page to print. The black squares let a photo of it be straightened. */
export function Sheet() {
  return (
    <svg className="sheet" viewBox={`0 0 ${SHEET.w} ${SHEET.h}`} role="img" aria-label="The sheet: three boxes to draw in. Beside each one, room to write what they say and four faces to circle.">
      <rect className="bare" width={SHEET.w} height={SHEET.h} />
      <g className="marks">
        {SHEET.corners.map(({ x, y }) => square(x, y, SHEET.corner))}
        {square(SHEET.up.x, SHEET.up.y, SHEET.up.size)}
      </g>
      <text x="196" y="60" className="head">Draw three boxes. Write what they say. Circle one face.</text>
      <text x="196" y="98" lang="hi">तीन डिब्बे बनाओ। वे क्या कहते हैं, लिखो। एक चेहरे पर गोला बनाओ।</text>
      {ROWS.map(({ draw, say, faces }, i) => (
        <g key={i}>
          <rect className="frame" x={draw.x} y={draw.y} width={draw.size} height={draw.size} />
          <text x={say.x} y={say.y - 20} className="head">{i + 1}. What do they say?</text>
          <text x={say.x + 300} y={say.y - 20} lang="hi">ये क्या कहते हैं?</text>
          <path className="ruled" d={[70, 130, 186].map((d) => `M${say.x} ${say.y + d}h${say.w}`).join('')} />
          {FACES.map((f, n) => {
            const x = faces.x[n]!
            return (
              <g key={f}>
                <FaceIcon face={f} place={{ x: x - faces.r, y: faces.y - faces.r, width: 2 * faces.r, height: 2 * faces.r }} />
                <text x={x} y={faces.y + 100} className="under-face">{en.faces[f]}</text>
                <text x={x} y={faces.y + 128} className="under-face" lang="hi">{HINDI[f]}</text>
              </g>
            )
          })}
        </g>
      ))}
      <text x={SHEET.w / 2} y="1698" className="under-face">Then take a photo of the whole sheet at {HOST}/paper</text>
    </svg>
  )
}
