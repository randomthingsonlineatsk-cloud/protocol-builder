// Phase IB-C: the IB against its data and the protocol.
import { describe, expect, test } from 'vitest'
import { exampleProject, current } from '../src/domain/project'
import { consistencyFindings, namesOf, C_RULES } from '../src/domain/consistency'
import { glvIb, m19Ib, M19_PLANTED, glydeForIb, GLYVANTRA_NC } from '../src/domain/glyvantra'
import { ibDocFindings } from '../src/domain/ibdoc'
import { rsiFindings } from '../src/domain/rsi'
import { ibFindings } from '../src/domain/ib'
import { startMission, grade, IB_MISSIONS, MISSIONS } from '../src/domain/missions'
import { EXAMPLES } from '../src/domain/examples'

const ids = (fs: { id: string }[]) => fs.map((f) => f.id).sort()

describe('the worked examples are consistent', () => {
  test('Ostrevia edition 3 with VERDANT-1', () => {
    const p = exampleProject('HRP-301')
    expect(consistencyFindings(p.ib!, current(p))).toEqual([])
  })
  test('Glyvantra edition 4 with GLYDE-3: no finding of any kind', () => {
    const ib = glvIb(), d = glydeForIb()
    expect([...consistencyFindings(ib, d), ...ibDocFindings(ib, d), ...rsiFindings(ib, d)]).toEqual([])
    const p = startMission('M19'); p.ib = glvIb()
    expect(ibFindings(p)).toEqual([])
  })
  test('the M16 answer stays consistent', () => {
    const p = startMission('M16')
    expect(consistencyFindings(p.ib!, current(p))).toEqual([])
  })
})

describe('each rule fires on a planted mismatch', () => {
  test('M19 plants exactly nine', () => {
    expect(ids(consistencyFindings(m19Ib(), glydeForIb()).concat(ibDocFindings(m19Ib(), glydeForIb()).filter((f) => f.rule === 'IB-C03')))).toEqual([...M19_PLANTED].sort())
  })
  test('IB-C07: a protocol dose above the margins', () => {
    const d = glydeForIb(); d.interventions[1].doseValue = 300
    expect(ids(consistencyFindings(glvIb(), d))).toContain('IB-C07:dose')
  })
  test('IB-C08: children without paediatric data, and hepatic impairment not excluded', () => {
    const d = glydeForIb(); d.facts.ageMin = 12
    const ib = glvIb(); ib.sections.humanpk = ib.sections.humanpk.replace(/Exposure doubled.*$/, '')
    expect(ids(consistencyFindings(ib, d))).toEqual(expect.arrayContaining(['IB-C08:children', 'IB-C08:hepatic']))
  })
  test('IB-C04 compares only sentences at the reference dose', () => {
    const ib = glvIb(); ib.sections.humanpk += ' At 20 mg, Cmax was 430 ng/mL.'
    expect(consistencyFindings(ib, glydeForIb())).toEqual([])
  })
  test('prose names: "increased ALT", "raised ALT" and synonyms count as the term', () => {
    expect(namesOf('Alanine aminotransferase increased')).toEqual(expect.arrayContaining(['increased alanine aminotransferase', 'alt', 'liver enzymes raised']))
    expect(namesOf('Syncope')).toContain('fainting')
  })
  test('eleven rules', () => { expect(C_RULES.map((r) => r.id)).toEqual(Array.from({ length: 11 }, (_, i) => `IB-C${String(i + 1).padStart(2, '0')}`)) })
  test('the Glyvantra records cover the programme', () => { expect(GLYVANTRA_NC.studies.filter((s) => s.type === 'repeat').map((s) => s.duration)).toEqual(['26 weeks', '39 weeks']) })
})

describe('M19', () => {
  test('an IB mission outside the certificate, starting at 10', () => {
    expect(IB_MISSIONS.map((m) => m.id)).toEqual(expect.arrayContaining(['M16', 'M17', 'M19']))
    expect(MISSIONS.some((m) => m.id === 'M19')).toBe(false)
    expect(grade(startMission('M19')).score).toBe(10)
  })
  test('the right corrections score 100', () => {
    const p = startMission('M19'), ib = p.ib!, ok = glvIb()
    for (const k of ['tox', 'tox-repeat', 'humanpk', 'humansafety', 'guidance']) ib.sections[k] = ok.sections[k]
    ib.maxHumanDose = ok.maxHumanDose
    const g = grade(p)
    expect(g.detail.filter((x) => x.got < x.of)).toEqual([])
    expect(g.score).toBe(100)
  })
  test('adding potassium to the protocol instead also fixes IB-C09', () => {
    const p = startMission('M19'), d = p.versions.at(-1)!.data
    d.procedures.find((x) => x.id === 'P08')!.name += ', potassium'
    expect(grade(p).detail.find((x) => x.label.startsWith('IB-C09'))!.got).toBe(10)
  })
  test('the GLV-12-301 example itself is unchanged', () => {
    expect(EXAMPLES['GLV-12-301'].data().narrative['9.2']).not.toMatch(/Glyvantra Investigator/)
  })
})
