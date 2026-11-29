// Phase IB-A: the Investigator's Brochure as a document.
import { describe, expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { exampleProject, current } from '../src/domain/project'
import { ibFindings, hrpIb, ibFromLibrary } from '../src/domain/ib'
import { PRODUCTS } from '../src/domain/examples'
import { margins, hed, LUMIRAVOSTAT_NC, TIRELOVANT_NC, readNcRecords } from '../src/domain/nonclinical'
import { ibDocFindings, ibMargins, readStudyOutputs, adrRows, cioms, addLink, staleLinks, refreshLinks, renderText, summaryLength, ibHtml, ibOutline } from '../src/domain/ibdoc'
import { ibDocxBuffer } from '../src/domain/ibdocx'
import { startMission, grade, submit, MISSIONS, IB_MISSIONS, missionById } from '../src/domain/missions'
import { IB_LESSONS } from '../src/domain/ibmissions'
import { findings } from '../src/domain/rules'
import { sizeFromFacts } from '../src/domain/stats'
import { LESSONS } from '../src/domain/learn'

const rules = (fs: { rule: string }[]) => [...new Set(fs.map((f) => f.rule))].sort()

describe('exposure margins', () => {
  test('human equivalent dose by body surface area', () => {
    expect(hed(20, 'rat')).toBeCloseTo(3.243, 3)
    expect(hed(10, 'dog')).toBeCloseTo(5.405, 3)
    expect(hed(10, 'in vitro')).toBeNull()
  })
  test('lumiravostat: HED, AUC and effect-level margins against 25 mg', () => {
    const m = margins(LUMIRAVOSTAT_NC.studies, { dose: 25, unit: 'mg', auc: 1450, cmax: 160, basis: 'x' }, 25)
    const rat = m.rows.find((r) => r.study === 'HRP-NC-T11')!, dog = m.rows.find((r) => r.study === 'HRP-NC-T12')!, efd = m.rows.find((r) => r.study === 'HRP-NC-R01')!
    expect([rat.hedMg, rat.aucMargin, dog.aucMargin, efd.effectAucMargin]).toEqual([195, 12, 13, 8])
    expect(m.mrsd).toBe(19.5)
  })
  test('tirelovant: the dog is the most sensitive species and the MRSD is 32.4 mg', () => {
    const m = margins(TIRELOVANT_NC.studies, null, 300)
    expect(m.mostSensitive).toMatch(/dog/)
    expect(m.mrsd).toBe(32.4)
    expect(m.rows.every((r) => r.aucMargin === null)).toBe(true)
  })
  test('the records file reads back, and a wrong file is refused', () => {
    expect(readNcRecords(JSON.stringify(TIRELOVANT_NC)).studies).toHaveLength(TIRELOVANT_NC.studies.length)
    expect(() => readNcRecords('{"format":"x"}')).toThrow(/nonclinical records/)
  })
})

describe('Ostrevia edition 3, reworked', () => {
  test('front matter, records, linked numbers and ADR table; no document findings', () => {
    const p = exampleProject('HRP-301'), ib = p.ib!
    expect(ib.front).toMatchObject({ editionReplaced: 2, dataCutoff: '2025-09-30', code: 'HRP-4417' })
    expect(ib.nonclinical!.length).toBeGreaterThan(10)
    expect(staleLinks(ib, 25)).toEqual([])
    expect(renderText(ib, ib.sections.rsiIntro)).toMatch(/180 participants/)
    expect(ibDocFindings(ib, current(p))).toEqual([])
    expect(ibFindings(p)).toEqual([])
  })
  test('edition 3 keeps its non-serious RSI term as written (decision 3)', () => {
    expect(hrpIb().rsi.map((t) => t.term)).toContain('Upper respiratory tract infection')
  })
  test('the ADR table gives n (%) and a CIOMS frequency, with counts at low exposure', () => {
    const t = hrpIb().adr![0], rows = adrRows(t)
    expect(rows.map((r) => r.pt)).toEqual(['Upper respiratory tract infection', 'Alanine aminotransferase increased']) // by system organ class: Infections, then Investigations
    expect(rows.find((r) => r.pt.startsWith('Upper'))!.category).toBe('Very common (22 of 180)')
    expect([cioms(12), cioms(3), cioms(0.5), cioms(0.05), cioms(0.001)]).toEqual(['Very common', 'Common', 'Uncommon', 'Rare', 'Very rare'])
  })
})

describe('the document checks', () => {
  test('each rule fires on a planted problem', () => {
    const p = exampleProject('HRP-301'), ib = p.ib!, d = current(p)
    ib.front!.dataCutoff = ''
    ib.sections.summary = Array(1000).fill('word').join(' ')
    ib.sections['tox-geno'] = ''; ib.sections.tox = 'Doses up to 60 mg/kg/day were studied.'; ib.sections['tox-repeat'] = 'The NOAEL was 20 mg/kg/day in rats and {{LF-1}} in dogs.'; ib.sections['tox-repro'] = 'Fetal loss at 30 mg/kg/day.'
    ib.nonclinical!.find((s) => s.id === 'HRP-NC-T11')!.noaelAuc = 20000
    expect(rules(ibDocFindings(ib, d))).toEqual(['IB-D01', 'IB-D02', 'IB-D03', 'IB-D04', 'IB-D05'])
    ib.sections.tox += ' Exposure at the NOAEL was 60 times the human exposure.'
    expect(ibDocFindings(ib, d).some((f) => f.id === 'IB-C03:stated-60')).toBe(true)
  })
  test('summary length in words and pages', () => {
    const ib = hrpIb()
    expect(summaryLength(ib).words).toBeGreaterThan(80)
    ib.sections.summary = Array(900).fill('w').join(' ')
    expect(summaryLength(ib).pages).toBe(2)
  })
  test('linked numbers go stale when the source changes, and refresh', () => {
    const ib = hrpIb()
    const tok = addLink(ib, 'Dog NOAEL', { kind: 'nc', study: 'HRP-NC-T12', field: 'noael' }, 25)
    ib.sections['tox-repeat'] += ` Dog NOAEL ${tok} mg/kg/day.`
    expect(renderText(ib, ib.sections['tox-repeat'])).toMatch(/Dog NOAEL 6 mg/)
    ib.nonclinical!.find((s) => s.id === 'HRP-NC-T12')!.noael = 4
    expect(staleLinks(ib, 25).map((l) => l.label)).toEqual(['Dog NOAEL'])
    refreshLinks(ib, 25)
    expect(staleLinks(ib, 25)).toEqual([])
    expect(renderText(ib, ib.sections['tox-repeat'])).toMatch(/Dog NOAEL 4 mg/)
  })
  test('a first-in-human IB must say there are no human data, and none expected in section 7', () => {
    const ib = ibFromLibrary(PRODUCTS.find((x) => x.id === 'tirelovant')!)
    expect(ib.stage).toBe('fih')
    const ids = ibDocFindings(ib).filter((f) => f.rule === 'IB-D06').map((f) => f.id)
    expect(ids).toEqual(['IB-D06:humanpk', 'IB-D06:humansafety', 'IB-D06:rsi'])
  })
})

describe('study outputs import', () => {
  test('the CSR Studio file for HRP-301 gives an AE table by SOC and PT with group sizes', () => {
    const [t] = readStudyOutputs(readFileSync('tests/fixtures/hrp-301-study-outputs.json', 'utf8'), 'chronic hand eczema')
    expect(t.study).toBe('HRP-301')
    expect(t.groups.map((g) => g.N)).toEqual([15, 14, 16])
    expect(t.rows.find((r) => r.pt === 'Head pain')!.n[0]).toBe(4)
    t.adr = ['Head pain']
    expect(adrRows(t)[0].pooled).toMatch(/\/30 /)
    expect(() => readStudyOutputs('{"format":"other"}')).toThrow(/study outputs/)
  })
})

describe('output', () => {
  test('HTML: title page, contents, toxicology headings with tables, margins and the boxed RSI', () => {
    const p = exampleProject('HRP-301'), html = ibHtml(p.ib!, current(p))
    for (const s of ['Edition replaced', 'Data cut-off date', '4.3.2 Repeated-dose toxicity', 'Exposure margins', 'class="rsi"', 'Adverse drug reactions in HRP-201', 'Very common (22 of 180)', 'J Fict Dermatol Res']) expect(html).toContain(s)
    expect(html).not.toContain('{{LF-')
    expect(ibOutline(p.ib!, current(p)).map((o) => o.num)).toContain('4.3.5')
  })
  test('Word file', async () => {
    const p = exampleProject('HRP-301')
    expect((await ibDocxBuffer(p.ib!, current(p))).length).toBeGreaterThan(8000)
  })
})

describe('M16 and lesson IB 1', () => {
  test('IB missions and lessons sit apart from the certificate lists', () => {
    expect(MISSIONS.some((m) => m.id === 'M16')).toBe(false)
    expect(IB_MISSIONS.map((m) => m.id)).toEqual(['M16'])
    expect(missionById('M16').title).toMatch(/first-in-human/)
    expect(LESSONS.some((l) => l.id === 'ib1')).toBe(false)
    for (const l of IB_LESSONS) for (const q of l.quiz) expect(q.answer).toBeLessThan(q.options.length)
  })
  test('M16 starts with the starting dose above the MRSD and a low score', () => {
    const p = startMission('M16'), d = current(p)
    expect(ibDocFindings(p.ib!, d).some((f) => f.id === 'IB-C03:start')).toBe(true)
    expect(ibMargins(p.ib!, d).mrsd).toBe(32.4)
    expect(grade(p).score).toBeLessThan(30)
    expect(findings(d)).toEqual([]) // the protocol itself is complete and consistent
  })
  test('changing the dose in 6.1 but not the arm costs the consistency line', () => {
    const p = startMission('M16'), d = current(p)
    d.interventions[0].doseValue = 30
    expect(findings(d).map((f) => f.rule)).toEqual(['PB-I01'])
  })
  test('a phase 1 study needs no power calculation', () => {
    const d = current(startMission('M16'))
    expect(() => sizeFromFacts(d.facts)).toThrow(/No formal calculation/)
  })
  test('a complete answer scores 100', () => {
    const p = startMission('M16'), ib = p.ib!, d = current(p)
    d.interventions[0].doseValue = 30; d.interventions[0].dose = '30 mg'; d.interventions[0].name = 'Tirelovant 30 mg (cohort 1)'
    d.arms[0].intervention = 'Tirelovant 30 mg or placebo (6:2), single oral dose'
    ib.date = '2026-12-01'; ib.front!.dataCutoff = '2026-10-31'
    const mr = addLink(ib, 'MRSD', { kind: 'mrsd' }, 300)
    Object.assign(ib.sections, {
      summary: 'Tirelovant (TLV-207) is an oral inhibitor of the PFS4 inflammasome sensor for the prevention of gout flares. It reduced urate-crystal arthritis in rats. In 4-week studies the NOAELs were 50 mg/kg/day in rats and 10 mg/kg/day in dogs; it was not genotoxic. It has not yet been given to humans.',
      intro: 'Tirelovant is the nonproprietary name of TLV-207. It is the first PFS4 inhibitor in development. The anticipated indication is the prevention of gout flares in adults starting urate-lowering therapy.',
      tox: 'The programme supports single doses in healthy adults (ICH M3(R2)). Margins are by human equivalent dose: there is no human exposure yet.',
      'tox-single': 'A single oral dose of up to 500 mg/kg caused no deaths in rats; transient sedation occurred at 500 mg/kg.',
      'tox-repeat': 'In 4-week studies, rats showed minimal reversible hepatocellular hypertrophy and mild ALT increases at 150 mg/kg/day, and dogs vomiting, lower weight gain and neutrophil decreases at 30 mg/kg/day. The NOAELs were 50 and 10 mg/kg/day.',
      'tox-geno': 'Tirelovant was negative in the Ames test and in the in vitro micronucleus test in human lymphocytes.',
      'tox-repro': 'Embryo-fetal development studies are planned before trials that enrol women of childbearing potential; TLV-207-101 enrols men and women of non-childbearing potential.',
      humanpk: 'No clinical studies have been done: tirelovant has not yet been given to humans. TLV-207-101 will give the first data.',
      humansafety: 'No clinical studies have been done: tirelovant has not yet been given to humans.',
      guidance: `The most sensitive species is the dog (NOAEL 10 mg/kg/day, human equivalent dose 324 mg for 60 kg). With a safety factor of 10 the maximum recommended starting dose is ${mr} mg; the starting dose of 30 mg is below it. Monitor liver tests and the neutrophil count after each dose.`,
      rsiIntro: 'Tirelovant has not been given to humans: no serious adverse reactions are considered expected.',
    })
    expect(findings(d)).toEqual([])
    const g = grade(p)
    expect(g.detail.filter((x) => x.got < x.of)).toEqual([])
    expect(g.score).toBe(100)
    expect(submit(p).score).toBe(100)
  })
})
