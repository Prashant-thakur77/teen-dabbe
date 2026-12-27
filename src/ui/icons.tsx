const PATHS = {
  play: 'M8 5l12 7-12 7z',
  again: 'M5 12a7 7 0 1 0 2.4-5.3M5 4v4.5h4.5',
  mic: 'M12 4a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3zM6 11.5a6 6 0 0 0 12 0M12 17.5V21',
  type: 'M3.5 7h17v10h-17zM7 10.5h.1M10.300 10.5h.1M13.700 10.5h.1M17 10.500h.1M8.500 14h7',
  undo: 'M9 6L4.500 10.500 9 15M5 10.500h9a5 5 0 0 1 0 9.500h-3',
  bin: 'M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13',
  stop: 'M7 7h10v10H7z',
  photo: 'M4 8h3.500l1.500-2.500h6L16.500 8H20v11H4zM12 10.200a3 3 0 1 0 .1 0z',
  voice: 'M4 9.500h3.500L12 6v12l-4.500-3.500H4zM15.500 9.300a4 4 0 0 1 0 5.400M18 7a7.300 7.300 0 0 1 0 10',
  mute: 'M4 9.500h3.500L12 6v12l-4.500-3.500H4zM16 9.500l5 5M21 9.500l-5 5',
  film: 'M4 6h16v12H4zM8 6v12M16 6v12M4 10h4M4 14h4M16 10h4M16 14h4',
  print: 'M7 9V4h10v5M7 16H4V9h16v7h-3M7 13h10v7H7z',
  yes: 'M5 12.5l4.500 4.500L19 7.500',
  no: 'M6 6.500c4 3.500 8 7.500 12 11.500M18 6c-4 4-8 8-11.500 12',
  copy: 'M8.500 8.500h11v11h-11zM5 15.500h-.500v-11h11V5',
  next: 'M5 12h13M12.500 6l6 6-6 6',
  calendar: 'M4.500 6.500h15v13h-15zM4.500 10.500h15M8.500 4v4M15.500 4v4M8.500 14h2.500v2.500H8.500z',
  scribble: 'M3.5 15c1.500-7 5-10 7-8s-3 9-1 10 5-10 7.500-9-3 8-.500 8.500c1.500.300 3-1.500 4-3.500',
  sticker: 'M5 5h14v8.500L13.500 19H5zM19 13.500h-5.500V19M9 9.500h.1M15 9.500h.1M9 13c1 1 2 1.300 3 1.300',
  lamp: 'M8 4h8l3.500 9h-15zM12 13v6M8 20h8M16 13v3',
} as const

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg viewBox="0 0 24 24" className={`icon icon-${name}`} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
