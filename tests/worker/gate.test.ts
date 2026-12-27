import { env } from 'cloudflare:workers'
import { runInDurableObject } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'
import { ALLOWED, CREDITS_A_DAY, household, KEPT } from '../../worker/gate.ts'

describe('the day at the gate', () => {
  it('cannot cost more than its credits', () => {
    const most = Object.values(ALLOWED).reduce((sum, a) => sum + a.everyone * a.credits, 0)
    expect(most).toBeLessThanOrEqual(CREDITS_A_DAY)
  })
  it('is not closed for everybody by a handful of people', () => {
    for (const a of Object.values(ALLOWED)) expect(a.everyone / a.you).toBeGreaterThanOrEqual(5)
  })
  it('keeps the last part of the day for people who come for the first time', async () => {
    const day = env.GATE.get(env.GATE.idFromName('a full day'))
    const used = (n: number) => runInDurableObject(day, async (_, state) => void state.storage.sql.exec("INSERT INTO used VALUES ('*', 'perform', ?) ON CONFLICT (who, action) DO UPDATE SET n = excluded.n", n))
    const { everyone, first } = ALLOWED.perform
    for (let i = 0; i < first!; i++) expect(await day.use('10.0.0.1', 'perform')).toBe('ok')
    await used(everyone * (1 - KEPT))
    expect(await day.use('10.0.0.1', 'perform')).toBe('everyone')
    expect(await day.use('10.0.0.2', 'perform')).toBe('ok')
    expect(await day.use('10.0.0.1', 'perform', 5, true), 'a judge').toBe('ok')
    await used(everyone)
    expect(await day.use('10.0.0.3', 'perform')).toBe('everyone')
  })
  it('counts one home once, however many addresses it has', () => {
    const home = household('2401:4900:1c2b:7d01:aaaa:bbbb:cccc:0001')
    expect(household('2401:4900:1c2b:7d01::9')).toBe(home)
    expect(household('2401:4900:1C2B:7D01:0:0:0:2')).toBe(home)
    expect(household('2401:4900:1c2b:7d02::9')).not.toBe(home)
    expect(household('2401:db8::1')).toBe('2401:db8:0:0')
    expect(household('::1')).toBe('0:0:0:0')
    expect(household('49.36.1.2')).toBe('49.36.1.2')
    expect(household('::ffff:49.36.1.2')).toBe('49.36.1.2')
    expect(household('local')).toBe('local')
  })
})
