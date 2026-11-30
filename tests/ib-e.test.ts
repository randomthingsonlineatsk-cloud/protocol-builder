// Phase IB-E: the IB leaves the Protocol Builder.
import { describe, expect, test } from 'vitest'
import { exampleProject } from '../src/domain/project'
import { ibFile, dsurInputs, ibHandoff, ibCertificate, ibPassportRecord, IB_REQUIRED } from '../src/domain/ibconnect'
import { ostreviaEd4 } from '../src/domain/ostrevia4'
import { applicationBundle } from '../src/domain/bundle'
import { hash } from '../src/domain/certificate'
import { IB_BANK, IB_LESSONS } from '../src/domain/ibmissions'
import type { Project } from '../src/domain/types'

describe('files for the other apps', () => {
  test('the IB file: placement, edition, findings and the document', () => {
    const f = ibFile(exampleProject('HRP-301'))
    expect(f.adr[0].study).toBe('HRP-201'); expect(f.adr[0].rows.map((r) => r.pt)).toEqual(expect.arrayContaining(['Upper respiratory tract infection', 'Alanine aminotransferase increased']))
    expect(f.format).toBe('protocol-builder/ib')
    expect(f.ectd).toMatchObject({ region: 'US', section: '1.14.4.1' })
    expect(f.edition).toBe(3)
    expect(f.citedBy).toEqual({ protocol: 'HRP-301', edition: 3 })
    expect(f.findings.high).toBeGreaterThan(0) // edition 3's non-serious RSI term
    expect(f.html).toContain('Reference safety information')
  })
  test('the application bundle carries the IB', () => {
    const b = applicationBundle(exampleProject('HRP-301'))
    expect(b.ib).toMatchObject({ basis: 'ib', edition: 3, citedEdition: 3 })
    expect(b.ib!.rsiTerms).toContain('Alanine aminotransferase increased')
  })
  test('DSUR inputs for year 3: the RSI at the start, the changes, exposure and the SAR table', () => {
    const d = dsurInputs(ostreviaEd4(), 3)
    expect(d.period).toEqual({ year: 3, start: '2025-09-12', dataLockPoint: '2026-09-11', reportDue: '2026-11-10' })
    expect(d.rsiAtStart.EU!.edition).toBe(2)
    expect(d.rsiChangesDuringPeriod.map((c) => `${c.region}:${c.edition}:${c.from}`)).toEqual(['US:3:2025-11-15', 'EU:3:2026-01-20', 'IN:3:2026-02-10'])
    expect(d.exposure.cumulative).toBe(620)
    expect(d.cumulativeSeriousAdverseReactions.find((r) => r.pt === 'Deep vein thrombosis')!.total).toBe(4)
  })
  test('the journey hand-off: edition 3 has a high RSI finding; edition 4 with the amended protocol is clean', () => {
    const p = exampleProject('HRP-301')
    expect(ibHandoff(p).checks.rsiHigh).toBe(1)
    p.ib = ostreviaEd4()
    const d = p.versions[0].data
    d.narrative['9.2'] = d.narrative['9.2'].replace('edition 3', 'edition 4')
    d.narrative['2.2.1'] += ' Deep vein thrombosis, seen in the first cohorts, is a risk.'
    const h = ibHandoff(p)
    expect(h.checks).toMatchObject({ rsiHigh: 0, rsiNotInRisks: [], doseAboveIb: false, editionMismatch: false })
    expect(h.protocol.citesEdition).toBe(4)
    expect(h.rsiFile.versions.map((v) => v.edition)).toEqual([2, 3, 4])
  })
})

describe('the badge', () => {
  const run = (id: string, score: number, level: string) => ({ mission: { id, submittedUtc: '2026-11-30T00:00:00Z', score, level } }) as unknown as Project
  const learner = { name: 'Khan Gulrez Shagufa Fazal Ahmed', userId: 'U-1' }
  const quiz = Object.fromEntries(IB_LESSONS.map((l) => [l.id, true]))
  test('M16 to M19 and the lessons earn it; M20, M21 and the drill give distinction', () => {
    const four = IB_REQUIRED.map((id) => run(id, 90, 'pass'))
    expect(ibCertificate(four, {}, null, learner).eligible).toBe(false)
    const c = ibCertificate(four, quiz, 70, learner)
    expect([c.eligible, c.distinction]).toEqual([true, false])
    const d = ibCertificate([...four, run('M20', 100, 'expert'), run('M21', 85, 'pass')], quiz, 83, learner)
    expect(d.distinction).toBe(true)
    expect(d.code).toMatch(/^IBW-[0-9A-F]{5}-[0-9A-F]{5}$/)
  })
  test('the passport record: the hub recomputes the code and the seal with cyrb53', () => {
    const c = ibCertificate(IB_REQUIRED.map((id) => run(id, 90, 'pass')), quiz, 80, learner), rec = ibPassportRecord(c, learner, '2026-11-30')
    const h = hash(rec.basis).slice(-10).toUpperCase()
    expect(rec.code).toBe(`IBW-${h.slice(0, 5)}-${h.slice(5)}`)
    const { seal, ...rest } = rec
    expect(hash(JSON.stringify(rest))).toBe(seal)
    expect(rec.basis.startsWith(`${learner.name.toLowerCase()}|`) && rec.basis.endsWith('|U-1')).toBe(true)
    expect(rec.app).toBe('protocol-builder-ib')
  })
})

describe('the quiz bank', () => {
  test('about 25 questions across the three IB lessons, answers spread', () => {
    const all = Object.values(IB_BANK).flat()
    expect(all.length + IB_LESSONS.reduce((s, l) => s + l.quiz.length, 0)).toBeGreaterThanOrEqual(25)
    for (const q of all) expect(q.answer).toBeLessThan(q.options.length)
    expect(new Set(all.map((q) => q.answer)).size).toBeGreaterThan(1)
  })
})
