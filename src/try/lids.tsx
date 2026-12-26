import type { ReactNode } from 'react'

/** One plain picture for the lid of each matchbox. The colours come from the lid. */
const Lid = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 160 120" aria-hidden="true"><circle cx="80" cy="60" r="55" className="sun" />{children}</svg>

export const HORN = <Lid><path d="M50 46h20l34-26v80L70 74H50z" className="fill" /><path d="M70 46v28M116 46q10 14 0 28M128 36q18 24 0 48" /></Lid>

const EAR = 'M64 92c-10 4-19-3-19-13 0-8-9-15-9-29 0-18 12-30 26-30 12 0 20 8 20 19'
const IN_EAR = 'M52 57c-3-13 1-22 11-22 6 0 8 5 6 10-2 6-9 7-8 14 0 5 5 6 4 11'
export const EARS = <Lid>
  {[undefined, 'translate(160 0) scale(-1 1)'].map((side) => <g key={side ?? 'left'} transform={side}><path d={`${EAR}C74 60 76 86 64 92z`} className="fill" /><path d={IN_EAR} /></g>)}
</Lid>

export const TWO_SLIPS = <Lid>
  <g transform="rotate(-7 52 56)"><path d="M22 26h54v62H22z" className="fill" /><text x="49" y="71">अ</text></g>
  <g transform="rotate(6 108 66)"><path d="M84 34h54v62H84z" className="paper" /><text x="111" y="80">A</text></g>
</Lid>

export const CUP = <Lid><path d="M60 26h40l16 66H44z" className="fill" /><path d="M56 42h48M28 92h104" /><text x="80" y="82">?</text></Lid>

export const CLOCK = <Lid>
  <path d="M56 92l-10 14M104 92l10 14M44 38a15 15 0 0 1 22-15M94 23a15 15 0 0 1 22 15" />
  <circle cx="80" cy="64" r="36" className="fill" /><path d="M80 42v23l15 9" />
</Lid>
