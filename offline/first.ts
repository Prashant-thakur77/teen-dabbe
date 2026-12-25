import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { Plugin } from 'vite'
import { FIRST_END, FIRST_START } from '../shared/pages.ts'
import { First } from '../src/pages/First.tsx'

/** Puts the top of the home page into the file. Every other address gets the file without it. */
export function first(): Plugin {
  return {
    name: 'teen-dabbe-first',
    apply: 'build',
    transformIndexHtml: (html) => html.replace('<div id="app"></div>', () => `<div id="app">${FIRST_START}${renderToStaticMarkup(createElement(First))}${FIRST_END}</div>`),
  }
}
