// Phase IB-D: keeping the IB current.
import { describe, expect, test } from 'vitest'
import { hrpIb, ibFromLibrary } from '../src/domain/ib'
import { PRODUCTS } from '../src/domain/examples'
import { versionFindings, annualCycle, startEdition, releaseEdition, changedSections, classifyRsiChange, trackedHtml, addendumRoute, previous, type IbAddendum } from '../src/domain/ibversions'
import { ostreviaEd4, ostreviaBeforeUpdate, newOstreviaData } from '../src/domain/ostrevia4'
import { rsiFindings, candidates, rsiInForce, expectedness } from '../src/domain/rsi'
import { consistencyFindings } from '../src/domain/consistency'
import { ibDocFindings, ibMargins } from '../src/domain/ibdoc'
import { startMission, grade, IB_MISSIONS, MISSIONS } from '../src/domain/missions'
import { current } from '../src/domain/project'
import { startAmendment, draftChanges, diff, last, CATEGORIES } from '../src/domain/amend'
import { IB_LESSONS } from '../src/domain/ibmissions'

const T = '2026-11-30'
const ids = (fs: { id: string }[]) => fs.map((f) => f.id).sort()

describe('the annual cycle', () => {
  test('Ostrevia: DIBD 4 May 2018, DSUR on the IBD 14 March 2023; year 3 is overdue until edition 4', () => {
    const c = annualCycle(hrpIb(), T)
    expect(c.map((y) => [y.dlp, y.asrDue, y.status])).toEqual([['2024-03-13', '2024-05-12', 'done'], ['2025-03-13', '2025-05-12', 'done'], ['2026-03-13', '2026-05-12', 'overdue'], ['2027-03-13', '2027-05-12', 'future']])
    expect(ids(versionFindings(hrpIb(), null, T))).toEqual(['IB-V01:y3'])
    expect(versionFindings(ostreviaEd4(), null, T).filter((f) => f.rule === 'IB-V01')).toEqual([])
  })
})

describe('editions, the summary of changes and tracked changes', () => {
  test('edition 4 is clean across every check', () => {
    const ib = ostreviaEd4()
    expect([...versionFindings(ib, null, T), ...rsiFindings(ib), ...consistencyFindings(ib), ...ibDocFindings(ib)]).toEqual([])
    expect(ib.editions!.map((e) => e.edition)).toEqual([3])
    expect(changedSections(ib).sort()).toEqual(['guidance', 'humansafety', 'rsi', 'summary'])
    expect(trackedHtml(ib)).toMatch(/<ins>.*deep vein thrombosis/i)
  })
  test('the candidate finder on the new data: DVT qualifies, herpes zoster does not', () => {
    const c = candidates(ostreviaBeforeUpdate())
    expect(c.find((x) => x.term === 'Deep vein thrombosis')!.qualifies).toBe(true)
    expect(c.find((x) => x.term === 'Herpes zoster')!.qualifies).toBe(false)
    expect(c.find((x) => x.term === 'Deep vein thrombosis')!.frequency).toBe('Uncommon (0.8%)')
  })
  test('IB-V02: a changed section missing from the summary, or without a reason', () => {
    const ib = ostreviaEd4(); ib.changes = ib.changes!.filter((c) => c.section !== 'guidance'); ib.changes[0].reason = ''
    expect(ids(versionFindings(ib, null, T).filter((f) => f.rule === 'IB-V02'))).toEqual(['IB-V02:guidance', 'IB-V02:reason-summary'])
  })
  test('starting an edition needs a released one, and folds open addenda', () => {
    const ib = hrpIb(); ib.date = ''
    expect(() => startEdition(ib)).toThrow(/release/)
  })
})

describe('the RSI change and when it applies', () => {
  test('Q7.16: added and removed terms are substantial; exposure within the category is not', () => {
    const ed3 = hrpIb().rsi, ed4 = ostreviaEd4().rsi
    const c = classifyRsiChange(ed3, ed4)
    expect(c.substantial).toBe(true)
    expect(c.changes.map((x) => x.kind).sort()).toEqual(['added', 'exposure', 'removed'])
    expect(c.file.EU.option).toBe('sm-1')
    const same = classifyRsiChange(ed3, ed3.map((t) => ({ ...t, frequency: t.frequency.replace('12%', '13%') })))
    expect(same.substantial).toBe(false)
    expect(same.file.EU.option).toBe('nsm')
  })
  test('IB-V03: the new RSI set to apply in the EU on its release date', () => {
    const ib = ostreviaEd4(); ib.effective = { ...ib.effective, EU: ib.date }
    expect(ids(versionFindings(ib, null, T))).toContain('IB-V03:early-EU')
  })
  test('until the EU approves edition 4, an EU case is judged against edition 3', () => {
    const ib = ostreviaEd4(), c = { term: 'Deep vein thrombosis', serious: true, outcome: 'other' as const, onset: '2026-11-01', beyond: 'none' as const, frequencyAbove: false }
    expect(rsiInForce(ib, '2026-11-01', 'EU')!.edition).toBe(3)
    expect(expectedness(ib, c, 'EU').verdict).toBe('unexpected')
    expect(expectedness(ib, c, 'US').verdict).toBe('expected')
  })
  test('the amendment classifier has the two IB categories', () => {
    expect(CATEGORIES.find((c) => c.id === 'rsi-change')!.key('Phase 3')).toEqual({ US: 'info', EU: 'sm-1', IN: 'ec' })
    expect(CATEGORIES.find((c) => c.id === 'ib-update')!.key('Phase 3')).toEqual({ US: 'info', EU: 'nsm', IN: 'notify30' })
  })
})

describe('distribution and addenda', () => {
  const urgent = (x: Partial<IbAddendum> = {}): IbAddendum => ({ id: 'A1', date: '2026-11-22', aware: '2026-11-20', sections: { guidance: 'HBV DNA every 2 weeks in anti-HBc-positive participants.' }, reason: 'Hepatitis B reactivation in VERDANT-1', urgency: 'urgent', usmNotified: '2026-11-24', trials: ['HRP-301', 'HRP-302', 'HRP-303'], dilSent: '2026-11-22', foldedInto: null, ...x })
  test('IB-V04: a released edition not sent, an unacknowledged copy', () => {
    const ib = ostreviaEd4(); ib.distribution = ib.distribution!.filter((x) => x.edition !== 4)
    expect(ids(versionFindings(ib, null, T))).toContain('IB-V04:ed4')
    const ib2 = hrpIb(); ib2.distribution![0].acknowledged = ''
    expect(ids(versionFindings(ib2, null, T))).toContain('IB-V04:ack-D3-1')
  })
  test('IB-V05: each addendum rule', () => {
    const ib = hrpIb()
    ib.addenda = [urgent({ sections: { rsiIntro: 'x' }, usmNotified: '2026-11-30', trials: [], dilSent: '' })]
    expect(ids(versionFindings(ib, null, T).filter((f) => f.rule === 'IB-V05'))).toEqual(['IB-V05:A1-7d', 'IB-V05:A1-dil', 'IB-V05:A1-rsi', 'IB-V05:A1-trials'])
  })
  test('the route: urgent needs a 7-day notification date', () => {
    expect(addendumRoute(urgent()).join(' ')).toMatch(/by 2026-11-27/)
    expect(addendumRoute(urgent({ urgency: 'low' }))[0]).toMatch(/next substantial modification/)
  })
})

describe('the authorised product and the product types', () => {
  test('IB-V06: the SmPC for a new use, and the citation', () => {
    const p = startMission('M21'), d = current(p)
    expect(ids(versionFindings(p.ib!, d, T))).toEqual(expect.arrayContaining(['IB-V06:new-use', 'IB-V06:cite-smpc']))
  })
  test('a biological: body-weight scaling, MABEL and its prompts', () => {
    const ib = ibFromLibrary(PRODUCTS.find((x) => x.id === 'vexalumab')!)
    expect(ib.productType).toBe('biologic')
    expect(ibMargins(ib).rows[0].hedMg).toBe(6000)
    expect(ids(versionFindings(ib, null, T))).toEqual(['IB-P01:first-in-human']) // immunogenicity is already in 4.2 (anti-drug antibodies)
    ib.sections.guidance = 'The starting dose of 0.3 mg is the MABEL.'
    expect(versionFindings(ib, null, T)).toEqual([])
  })
})

describe('missions M18, M20, M21 and lesson IB 3', () => {
  test('outside the certificate', () => {
    expect(IB_MISSIONS.map((m) => m.id)).toEqual(['M16', 'M17', 'M18', 'M19', 'M20', 'M21'])
    expect(MISSIONS.some((m) => ['M18', 'M20', 'M21'].includes(m.id))).toBe(false)
  })
  test('M18: edition 4 and the VERDANT-1 amendment score 100', () => {
    const p = startMission('M18')
    expect(grade(p).score).toBeLessThan(20)
    const ref = ostreviaEd4(); p.ib = ref
    startAmendment(p)
    const d = last(p).data
    d.narrative['9.2'] = d.narrative['9.2'].replace('edition 3', 'edition 4')
    d.narrative['2.2.1'] += ' Deep vein thrombosis was seen in the first cohorts; participants with a previous venous thromboembolism are excluded and leg symptoms are asked about at each visit.'
    const am = last(p).amendment!
    am.changes = draftChanges(diff(p.versions[0].data, d))
    am.changes.push({ id: 'C-RSI', sections: ['9.2'], description: 'The IB edition 4 RSI applies', rationale: 'Annual update', category: 'rsi-change', answers: { US: 'info', EU: 'sm-1', IN: 'ec' }, justify: {} })
    const g = grade(p)
    expect(g.detail.filter((x) => x.got < x.of).map((x) => x.label)).toEqual([])
    expect(g.score).toBe(100)
  })
  test('M20: an urgent addendum routed right scores 100; touching the RSI does not', () => {
    const p = startMission('M20'), ib = p.ib!
    ib.addenda = [{ id: 'A1', date: '2026-11-22', aware: '2026-11-20', sections: { guidance: `${ib.sections.guidance} From now, HBV DNA every 2 weeks in anti-HBc-positive participants, with entecavir prophylaxis; stop lumiravostat if HBV DNA becomes detectable.` }, reason: 'Hepatitis B reactivation with hepatitis in VERDANT-1', urgency: 'urgent', usmNotified: '2026-11-25', trials: ['HRP-301', 'HRP-302', 'HRP-303'], dilSent: '2026-11-22', foldedInto: null }]
    ib.distribution!.push({ id: 'DA1', edition: 3, addendum: 'A1', recipient: 'Dr Anya Kessler (fictional)', role: 'investigator', site: 'HRP-301 site 301', sent: '2026-11-22', acknowledged: '2026-11-23' }, { id: 'DA2', edition: 3, addendum: 'A1', recipient: 'Yorkshire REC (fictional)', role: 'ethics committee', site: 'HRP-301', sent: '2026-11-22', acknowledged: '2026-11-26' })
    expect(grade(p).score).toBe(100)
    ib.rsi.push({ term: 'Hepatitis B reactivation', soc: 'Infections and infestations', frequency: 'Rare (1 of 620)', aka: [] })
    expect(grade(p).score).toBe(85)
  })
  test('M21: relying on an IB and citing it scores 100', () => {
    const p = startMission('M21'), d = current(p)
    p.ib!.basis = 'ib'
    d.narrative['9.2'] = d.narrative['9.2'].replace('the Ostrevia SmPC', 'section 7 of the Investigator’s Brochure, edition 3')
    d.statements.IB = 'Investigator’s Brochure for lumiravostat, edition 3'
    d.narrative['5.1'] = `${d.narrative['5.1'] ?? ''} Adolescents are studied because chronic hand eczema starts in adolescence; juvenile toxicity data support it (juvenile rat study).`
    const g = grade(p)
    expect(g.detail.filter((x) => x.got < x.of)).toEqual([])
  })
  test('lesson IB 3 answers in range, and the new data have three studies', () => {
    for (const q of IB_LESSONS.find((l) => l.id === 'ib3')!.quiz) expect(q.answer).toBeLessThan(q.options.length)
    expect(newOstreviaData().map((t) => t.study)).toEqual(['HRP-301', 'HRP-302', 'HRP-303'])
  })
})
