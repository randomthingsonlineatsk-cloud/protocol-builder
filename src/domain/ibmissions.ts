// Investigator's Brochure missions (M16 onward) and lessons. They sit apart from M1 to M15 and the
// Protocol Builder lessons, so the Protocol Builder certificate stays as it was; they count for
// the separate "Investigator's Brochure writer" badge (Phase IB-E).
import type { Project, ProtocolData } from './types'
import { emptyData, PRODUCTS } from './examples'
import { ibFindings, ibFromLibrary, IB_SECTIONS } from './ib'
import { ibDocFindings, ibMargins, startingDose, TOX_HEADINGS, renderText } from './ibdoc'
import type { Lesson } from './learn'

const line = (label: string, ok: boolean | number, of: number) => ({ label, got: typeof ok === 'number' ? Math.round(ok * of) : ok ? of : 0, of })

/** TLV-207-101: the first-in-human single ascending dose study of tirelovant, as the sponsor first drafted it (starting dose too high). */
export function fihData(): ProtocolData {
  const d = emptyData()
  d.title = { ...d.title, 'Full Title': 'TLV-207-101: a randomised, double-blind, placebo-controlled, single ascending dose study of the safety, tolerability and pharmacokinetics of tirelovant in healthy adults', 'Sponsor Protocol Identifier': 'TLV-207-101', 'Trial Phase': 'Phase 1',
    "Sponsor's Investigational Product Code(s)": 'TLV-207', 'Investigational Product Name(s)': 'tirelovant', 'Sponsor Name and Address': 'Marlow Fen Therapeutics (fictional)' }
  d.design = { 'Intervention Model': 'Sequential', 'Control Type': 'Placebo', 'Population Type': 'Without Disease', 'Units of Age': 'Years', 'Trial Blind Schema': 'Double Blind', 'Number of Arms': '5', 'Master Protocol Indicator': 'No', 'Drug/Device Combination Product Indicator': 'No', 'Adaptive Trial Design Indicator': 'No' }
  const doses = [50, 100, 200, 300]
  d.interventions = [...doses.map((x, i) => ({ id: `INT${i + 1}`, name: `Tirelovant ${x} mg (cohort ${i + 1})`, role: 'Investigational' as const, dose: `${x} mg`, doseValue: x, doseUnit: 'mg', route: 'Oral', frequency: 'Single dose', durationWeeks: 0, form: 'Capsule' })),
    { id: 'INT5', name: 'Placebo', role: 'Placebo' as const, dose: 'matching capsules', doseValue: 0, doseUnit: 'mg', route: 'Oral', frequency: 'Single dose', durationWeeks: 0, form: 'Capsule' }]
  d.narrative = {
    '2.1': 'Tirelovant is a new oral inhibitor of the PFS4 inflammasome sensor (a fictional target) for the prevention of gout flares. This is the first study in humans.',
    '2.2.1': 'No human data yet. From the nonclinical studies: liver effects (hepatocellular hypertrophy and ALT increases in rats at 150 mg/kg/day) and vomiting and neutrophil decreases in dogs at 30 mg/kg/day. Mitigations: sentinel dosing, liver tests and full blood count before and after dosing, dose escalation only after review of each cohort.',
    '6.2': 'The starting dose of 50 mg and the escalation to 300 mg are based on the nonclinical studies in the Investigator\'s Brochure.',
    '9.2': 'The reference safety information is section 7 of the tirelovant Investigator\'s Brochure, edition 1.',
  }
  d.statements = { IB: 'Investigator\'s Brochure for tirelovant, edition 1.' }
  return structuredClone(d)
}

export function m16Start(newProject: (name: string, d: ProtocolData, s: Project['source'], phase?: string) => Project): Project {
  const p = newProject('M16: the tirelovant first-in-human IB', fihData(), 'mission', 'Phase 1')
  const pr = PRODUCTS.find((x) => x.id === 'tirelovant')!
  p.ib = ibFromLibrary(pr, { productId: pr.id, edition: 1, date: '', sections: {}, rsi: [], maxHumanDose: { value: 0, unit: 'mg', text: '' } })
  return p
}

export const IB_MISSION_DEFS = [
  { id: 'M16', title: 'Write a first-in-human Investigator’s Brochure', core: false, pass: 70, expert: 100,
    brief: 'Marlow Fen (fictional) will soon give tirelovant, a new oral inflammasome inhibitor, to people for the first time in TLV-207-101, a single ascending dose study in healthy adults. The IB has the product properties and pharmacology from the Drug Development Simulator\'s records and nothing else. Write it from the nonclinical records, check the exposure margins, and make sure the starting dose in the protocol is one the IB supports.',
    steps: ['Investigator’s brochure: fill the title page (release date and data cut-off) and read the nonclinical records and the margins table.', 'Write the summary, the introduction, 4.3 and its headings (single dose, repeated dose, genotoxicity, reproductive toxicity), citing at least one exposure margin as a number from the table or as a linked number.', 'Sections 5.1 and 5.2: say plainly that tirelovant has not yet been given to humans. Section 7: say that no serious adverse reactions are considered expected.', 'In section 6, justify the starting dose from the maximum recommended starting dose. If the protocol starts above it, lower the first cohort in Sections, 6.1, then submit.'] },
]

/** The score of an IB mission, or null when the mission is not one of these. */
export function gradeIbMission(p: Project, d: ProtocolData) {
  if (p.mission?.id !== 'M16') return null
  const ib = p.ib
  if (!ib) return [line('The IB exists', false, 100)]
  const df = ibDocFindings(ib, d), bf = ibFindings(p), m = ibMargins(ib, d)
  const req = [...IB_SECTIONS.filter((x) => x.required && x.id !== 'rsiIntro').map((x) => x.id), ...TOX_HEADINGS.filter((h) => ['tox-single', 'tox-repeat', 'tox-geno', 'tox-repro'].includes(h.id)).map((h) => h.id)]
  const written = req.filter((id) => (ib.sections[id] ?? '').trim().length >= 60).length
  const text = ['summary', 'tox', ...TOX_HEADINGS.map((h) => h.id), 'guidance'].map((id) => renderText(ib, ib.sections[id] ?? '')).join('\n')
  const cites = /(\d+(?:\.\d+)?)\s*(?:times|-fold|fold|×)\s+(?:the\s+)?(?:human|clinical|expected human|exposure)/i.test(text) || (ib.links ?? []).some((l) => l.source.kind === 'nc' || l.source.kind === 'mrsd')
  const start = startingDose(d), guide = renderText(ib, ib.sections.guidance ?? '')
  const justified = /starting dose/i.test(guide) && (/safety factor|MRSD|maximum recommended starting dose/i.test(guide)) && (m.mrsd !== null && (guide.includes(String(m.mrsd)) || guide.includes(String(Math.round(m.mrsd))) || (ib.links ?? []).some((l) => l.source.kind === 'mrsd' && guide.includes(`{{${l.id}}}`))))
  return [
    line(`Sections written (${written} of ${req.length}, at least 60 characters each)`, req.length ? written / req.length : 0, 30),
    line('Title page complete (IB-D01)', !df.some((f) => f.rule === 'IB-D01'), 5),
    line('At least one exposure margin cited, and every stated margin matches the records (IB-C03)', cites && !df.some((f) => f.id.startsWith('IB-C03:stated')), 15),
    line(`The protocol starts at or below the maximum recommended starting dose (${m.mrsd ?? '?'} mg; now ${start ?? 'none'} mg)`, start !== null && m.mrsd !== null && start <= m.mrsd, 15),
    line('Section 6 justifies the starting dose: names it, the MRSD (as a number) and the safety factor', justified, 10),
    line('Sections 5.1 and 5.2 say there are no human data yet (IB-D06)', !df.some((f) => f.rule === 'IB-D06' && f.id !== 'IB-D06:rsi' && f.id !== 'IB-D06:data'), 10),
    line('Section 7 says no serious adverse reactions are expected, and lists none (IB-D06, PB-B05)', !ib.rsi.length && !df.some((f) => f.id === 'IB-D06:rsi' || f.id === 'IB-D06:data') && !bf.some((f) => f.rule === 'PB-B05'), 5),
    line('No high findings in the IB checks', ![...df, ...bf].some((f) => f.severity === 'high'), 10),
  ]
}

export const IB_LESSONS: Lesson[] = [
  { id: 'ib1', title: 'IB 1: what an Investigator’s Brochure is for', sections: [],
    paras: [
      'The Investigator’s Brochure (IB) is the sponsor’s compilation of the clinical and nonclinical data on an investigational product that matter to people studying it in humans. ICH E6(R3) Appendix A says what it holds and why: enough for investigators to understand the rationale for the trial and the protocol’s key features (the dose, the frequency and interval, the method of administration, the safety monitoring), and to make their own unbiased assessment of the risks and benefits.',
      'The layout is fixed: a title page with the sponsor, the product, the edition, the edition it replaces, the release date and the data cut-off date; a table of contents; a summary of ideally no more than two pages; an introduction; the physical, chemical and pharmaceutical properties and formulation; nonclinical studies (pharmacology, pharmacokinetics and metabolism, toxicology); effects in humans (pharmacokinetics, safety and efficacy, marketing experience); and the summary of data and guidance for the investigator. India’s NDCT Rules, Third Schedule Table 7, give nearly the same list, and the US rule (21 CFR 312.23(a)(5)) asks for the same content in fewer words.',
      'Nonclinical results go in tables where possible: species, number and sex per group, dose, interval, route, duration, follow-up, and each finding with its severity, onset, reversibility and dose response. Comparisons to humans use exposure (AUC or Cmax) or the human equivalent dose, never mg/kg alone, because a mg/kg dose in a rat is not the same exposure as in a person.',
      'Before the first dose in humans, the IB has no human data, and says so plainly. The starting dose comes from the nonclinical NOAELs: convert each to a human equivalent dose by body surface area, take the most sensitive species, and divide by a safety factor (usually 10) to get the maximum recommended starting dose (FDA 2005). The reference safety information then states that no serious adverse reactions are considered expected yet.',
      'The IB is reviewed at least once a year under the sponsor’s written procedure, and revised when new information matters. When the product is authorised, the label (SmPC or package insert) may take its place, unless the trial studies a new use.',
    ],
    example: 'Tirelovant’s 4-week dog study has a NOAEL of 10 mg/kg/day. Its human equivalent dose is 10 × 20 / 37 = 5.4 mg/kg, or 324 mg for a 60 kg adult; the rat’s is 486 mg, so the dog is the more sensitive species. Divided by 10, the maximum recommended starting dose is 32 mg: a first cohort at 50 mg needs a reason the IB gives, or a lower dose.',
    quiz: [
      { q: 'A rat NOAEL is 30 mg/kg/day. What is the human equivalent dose (rat Km 6, human Km 37)?', options: ['About 4.9 mg/kg', '30 mg/kg', 'About 185 mg/kg'], answer: 0, why: 'HED = 30 × 6 / 37 ≈ 4.9 mg/kg: body surface area scaling divides the animal dose by about 6 for rats.' },
      { q: 'How should the IB compare a toxicology finding with the human dose?', options: ['By exposure (AUC or Cmax) or human equivalent dose', 'By mg/kg in both species', 'It need not compare them'], answer: 0, why: 'E6(R3) A.3.5 asks for comparisons by blood or tissue levels or human equivalent dose, not by mg/kg alone.' },
      { q: 'What does section 7 of a first-in-human IB say?', options: ['That no serious adverse reactions are considered expected yet', 'The adverse events seen in animals', 'Nothing: it is left out until there are human data'], answer: 0, why: 'With no human experience there are no expected serious adverse reactions; the section says so (CTR Q&A 7.15) and stays a separate section.' },
    ] },
]
