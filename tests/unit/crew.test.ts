import { describe, expect, it } from 'vitest'
import { MOMENTS } from '../../shared/moments.ts'
import { PRODUCTS } from '../../shared/products.ts'
import { SLIPS } from '../../src/builders/slip.ts'
import { FIGURES } from '../../src/how/helpers.ts'

describe('the helpers and their models', () => {
  it('every helper of a model has a figure, and the pages draw nobody else', () => {
    for (const p of PRODUCTS) for (const who of p.who) expect(Object.keys(FIGURES), p.product).toContain(who)
  })
  it.each(MOMENTS)('$when: one slip of paper before the first call and one after each', ({ id, calls }) => {
    expect(SLIPS[id]).toHaveLength(calls.length + 1)
    for (const c of calls) {
      const [model, code] = [c.to, c.by ?? c.to].map((is) => PRODUCTS.find((p) => p.id === is)!)
      // The helper drawn on the box is one of those who work with this model.
      expect(model!.who).toContain(code!.who[0])
    }
  })
})
