import { describe, expect, test } from 'vitest'
import { addToRsi, openProposals, parseRsiChange } from '../src/domain/aggregate'
import { hrpIb } from '../src/domain/ib'

const file = JSON.stringify({ format: 'aggregate/rsi-change', schema: 1, userId: 'u1', classId: null, product: { inn: 'lumiravostat', brand: 'Ostrevia' }, foundIn: { report: 'PBRER', dataLockPoint: '2026-03-13' }, change: { term: 'Venous thromboembolism', category: 'important identified risk', proposal: 'Review the RSI at the next annual IB update.' } })

describe('RSI change proposals from the Aggregate Report Planner', () => {
  test('parses, checks the product and rejects other files', () => {
    const { proposal, warnings } = parseRsiChange(file, 'Ostrevia (lumiravostat)')
    expect(proposal).toMatchObject({ term: 'Venous thromboembolism', status: 'open', foundIn: { dataLockPoint: '2026-03-13' } })
    expect(warnings).toEqual([])
    expect(parseRsiChange(file, 'Glyvantra (GLV-12)').warnings[0]).toMatch(/this IB is for Glyvantra/)
    expect(() => parseRsiChange('{"format":"protocol-builder/ib"}', '')).toThrow(/not an RSI change file/)
  })
  test('adding puts a row to complete in the RSI and closes the proposal', () => {
    const ib = hrpIb()
    ib.pendingRsi = [parseRsiChange(file, 'Ostrevia').proposal]
    const n = ib.rsi.length
    addToRsi(ib, ib.pendingRsi[0].id, 'Pulmonary embolism')
    expect(ib.rsi.length).toBe(n + (hrpIb().rsi.some((r) => r.term === 'Pulmonary embolism') ? 0 : 1))
    expect(openProposals(ib)).toEqual([])
  })
})
