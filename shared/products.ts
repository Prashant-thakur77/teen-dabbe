import { ROWS } from './crew.ts'
import lines from './where.json' with { type: 'json' }

export const PRODUCTS = ROWS.map((r) => ({ ...r, line: (lines as Record<string, number>)[r.id]! }))

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven']
export const HOW_MANY = WORDS[PRODUCTS.length]!
