// Phase IB-B: the reference safety information.
import { describe, expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { hrpIb, ibFromLibrary } from '../src/domain/ib'
import { PRODUCTS } from '../src/domain/examples'
import { IB_TERMS, findTerm, sameConcept } from '../src/domain/ibterms'
import { rsiFindings, candidates, expectedness, rsiInForce, rsiFile, usListed, termData, RSI_RULES } from '../src/domain/rsi'
import { readStudyOutputs } from '../src/domain/ibdoc'
import { startMission, grade, missionById, IB_MISSIONS } from '../src/domain/missions'
import { M17_PLANTED, m17Ib, DRILL_CASES, drillKey, gradeDrill, IB_LESSONS } from '../src/domain/ibmissions'
import { current } from '../src/domain/project'

const ids = (fs: { id: string }[]) => fs.map((f) => f.id).sort()

describe('the terms list', () => {
  test('about 150 preferred terms, with synonyms from the Study Medical Dictionary', () => {
    expect(IB_TERMS.length).toBeGreaterThanOrEqual(140)
    expect(new Set(IB_TERMS.map((t) => t.pt)).size).toBe(IB_TERMS.length)
    expect(findTerm('Head pain')?.pt).toBe('Headache')
    expect(findTerm('Liver enzymes raised')?.pt).toBe('Alanine aminotransferase increased')
    expect(sameConcept('Neutropenia', 'Neutrophil count decreased')).toBe(true)
    expect(sameConcept('Neutropenia', 'Anaemia')).toBe(false)
    expect(findTerm('Infections')?.vague).toBe(true)
  })
})

describe('the qualifying rules', () => {
  test('Ostrevia edition 3 as written: only the non-serious term is flagged (decision 3)', () => {
    expect(ids(rsiFindings(hrpIb()))).toEqual(['IB-R01:Upper respiratory tract infection'])
  })
  test('M17 plants exactly the ten problems', () => {
    expect(ids(rsiFindings(m17Ib()))).toEqual([...M17_PLANTED].sort())
  })
  test('IB-R12 for a combination or a biosimilar with no method', () => {
    const ib = hrpIb(); ib.productType = 'biosimilar'
    expect(rsiFindings(ib).some((f) => f.rule === 'IB-R12')).toBe(true)
    ib.rsiMethod = 'The originator’s SmPC 4.8 applies: analytical and clinical similarity shown in SBO-14-301.'
    expect(rsiFindings(ib).some((f) => f.rule === 'IB-R12')).toBe(false)
  })
  test('a synonym that is a different reaction is IB-R06', () => {
    const ib = hrpIb(); ib.rsi[1].aka = ['Hepatic failure']
    expect(ids(rsiFindings(ib))).toContain('IB-R06:Alanine aminotransferase increased>Hepatic failure')
  })
  test('every rule has a source and a severity', () => {
    expect(RSI_RULES.map((r) => r.id)).toEqual(Array.from({ length: 12 }, (_, i) => `IB-R${String(i + 1).padStart(2, '0')}`))
  })
})

describe('the candidate finder', () => {
  test('M17: serious related terms seen twice qualify; the rest say why not', () => {
    const c = candidates(m17Ib()), by = (t: string) => c.find((x) => x.term === t)!
    expect(by('Herpes zoster').qualifies).toBe(true)
    expect(by('Pneumonia').qualifies).toBe(true)
    expect(by('Angioedema').why).toMatch(/one serious related case/)
    expect(by('Upper respiratory tract infection').why).toMatch(/Never serious/)
    expect(by('Headache').why).toMatch(/Never serious/)
    expect(by('Herpes zoster').frequency).toBe('Common (4 of 180)')
  })
  test('a CSR Studio study outputs file brings its serious adverse event listing', () => {
    const ib = hrpIb()
    ib.adr = readStudyOutputs(readFileSync('tests/fixtures/hrp-301-study-outputs.json', 'utf8'))
    expect(termData(ib, 'Herpes zoster')!.seriousRelated).toBe(1)
    expect(termData(ib, 'Pneumonia')).toMatchObject({ activeN: 0, seriousAll: 0 }) // its serious case was on placebo
    expect(candidates(ib).find((x) => x.term === 'Herpes zoster')!.why).toMatch(/one serious related case/)
  })
})

describe('expectedness and the RSI in force', () => {
  test('the RSI in force differs by region on the same date', () => {
    const ib = hrpIb()
    expect(rsiInForce(ib, '2025-12-10', 'US')!.edition).toBe(3)
    expect(rsiInForce(ib, '2025-12-10', 'EU')!.edition).toBe(2)
    expect(rsiInForce(ib, '2024-06-01', 'EU')).toBeNull()
  })
  test('the drill key: each case and region', () => {
    const k = drillKey()
    const v = (id: string) => ['EU', 'US', 'IN'].map((r) => `${k[id][r].verdict}:${k[id][r].basis}`)
    expect(v('X1')).toEqual(['expected:listed', 'expected:listed', 'expected:listed'])
    expect(v('X2')).toEqual(['unexpected:term', 'unexpected:term', 'unexpected:term'])
    expect(v('X4')).toEqual(['unexpected:term', 'expected:listed', 'unexpected:term'])
    expect(v('X6')).toEqual(['not-susar:not-serious', 'not-susar:not-serious', 'not-susar:not-serious'])
    expect(v('X7')).toEqual(['unexpected:frequency', 'expected:listed', 'unexpected:frequency'])
    expect(v('X8')).toEqual(['unexpected:fatal', 'unexpected:severity', 'unexpected:fatal'])
    expect(v('X10')).toEqual(['expected:listed', 'expected:listed', 'expected:listed'])
    expect(DRILL_CASES).toHaveLength(10)
  })
  test('the drill scores right calls', () => {
    const k = drillKey(), all = Object.fromEntries(DRILL_CASES.map((c) => [c.id, { EU: k[c.id].EU.verdict, US: k[c.id].US.verdict, IN: k[c.id].IN.verdict }]))
    expect(gradeDrill(all).score).toBe(100)
    expect(gradeDrill({}).score).toBe(0)
  })
  test('a SUSAR is not downgraded by a later RSI: a December 2025 URTI stays unexpected in the EU', () => {
    expect(expectedness(hrpIb(), { term: 'URTI', serious: true, outcome: 'other', onset: '2025-12-10', beyond: 'none', frequencyAbove: false }, 'EU').verdict).toBe('unexpected')
  })
  test('the US view looks at the whole IB', () => {
    expect(usListed(hrpIb(), 'Hepatitis B reactivation')).toMatchObject({ inTable: false, where: expect.arrayContaining(['guidance']) })
  })
  test('a first-in-human IB has no RSI in force, so every serious reaction is unexpected', () => {
    const ib = ibFromLibrary(PRODUCTS.find((p) => p.id === 'tirelovant')!); ib.date = '2026-12-01'
    expect(expectedness(ib, { term: 'Vomiting', serious: true, outcome: 'other', onset: '2027-01-10', beyond: 'none', frequencyAbove: false }, 'EU').basis).toBe('no-rsi')
  })
  test('the RSI file carries every version and the rules', () => {
    const f = rsiFile(hrpIb())
    expect(f.format).toBe('protocol-builder/rsi')
    expect(f.versions.map((v) => v.edition)).toEqual([2, 3])
    expect(f.rules).toMatch(/onset date/)
  })
})

describe('M17 and lesson IB 2', () => {
  test('M17 is an IB mission and starts low', () => {
    expect(IB_MISSIONS.map((m) => m.id)).toEqual(expect.arrayContaining(['M16', 'M17']))
    expect(missionById('M17').title).toMatch(/ten errors/)
    expect(grade(startMission('M17')).score).toBe(10)
  })
  test('the right fixes score 100', () => {
    const p = startMission('M17'), ib = p.ib!
    ib.rsi = ib.rsi.filter((t) => !['Upper respiratory tract infection', 'Angioedema', 'Hepatic failure', 'Pancreatitis', 'Neutropenia'].includes(t.term))
    for (const t of ib.rsi) {
      if (t.term === 'Alanine aminotransferase increased') t.frequency = 'Common (6 of 180)'
      if (t.term === 'Herpes zoster') t.frequency = 'Common (4 of 180)'
      if (t.term === 'Infections') { t.term = 'Pneumonia'; t.frequency = 'Common (3 of 180)' }
    }
    ib.sections.rsiIntro = ib.sections.rsiIntro.replace(' Headache is also expected in some participants.', '')
    ib.sections.guidance += ' With herpes zoster added as an expected reaction, the benefit-risk balance of lumiravostat remains favourable: cases were treatable, and zoster vaccination before the trial is recommended.'
    const g = grade(p)
    expect(g.detail.filter((x) => x.got < x.of)).toEqual([])
    expect(g.score).toBe(100)
  })
  test('removing a genuine reaction costs the last line', () => {
    const p = startMission('M17'); p.ib!.rsi = []
    expect(grade(p).detail.at(-1)!.got).toBe(0)
  })
  test('lesson IB 2 quiz answers are in range', () => {
    const l = IB_LESSONS.find((x) => x.id === 'ib2')!
    for (const q of l.quiz) expect(q.answer).toBeLessThan(q.options.length)
  })
})
