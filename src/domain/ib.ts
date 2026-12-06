// The Investigator's Brochure (IB) section set, ICH E6(R3) Appendix A: summary, introduction,
// physical, chemical and pharmaceutical properties and formulation, nonclinical studies, effects
// in humans, and the summary of data and guidance for the investigator, with the reference safety
// information (RSI) in its own clearly marked section, as the EU Clinical Trials Coordination Group
// asks. The IB belongs to the product; the protocol cites the edition that holds the RSI. The
// checks read the IB against protocol sections 2.2 (risks), 6 (doses) and 9 (safety reporting).
import type { Project, ProtocolData, Finding } from './types'
import { PRODUCTS, type LibraryProduct } from './examples'
import { BUNDLED_NC, type NcStudy, type HumanExposure } from './nonclinical'
import type { IbFront, AdrTable, LinkedField, IbRef, IbStage } from './ibdoc'
import type { IbEdition, IbChange, Distribution, IbAddendum, SmpcBasis } from './ibversions'

export interface RsiTerm {
  term: string; soc: string; frequency: string; aka: string[]
  // Phase IB-B: the evidence behind each row (all optional for saved projects)
  seriousCases?: number                // serious cases judged related
  exposed?: number                     // participants exposed, for counts at low exposure
  source?: string                      // study and data cut the frequency comes from
  note?: string                        // seriousness note, e.g. "including 1 fatal case"
  added?: boolean                      // new in this edition
}
export type ProductType = 'small' | 'biologic' | 'vaccine' | 'atmp' | 'biosimilar' | 'combination'
/** The RSI of an edition and the date it took effect in each region (approved, not written). */
export interface RsiVersion { edition: number; effective: { US?: string; EU?: string; IN?: string }; terms: RsiTerm[] }
export interface Ib {
  productId: string; edition: number; date: string
  sections: Record<string, string>
  rsi: RsiTerm[]
  maxHumanDose: { value: number; unit: string; text: string }
  // Phase IB-A: the document. All optional so saved projects from before still open.
  front?: IbFront                      // title page and front matter (E6(R3) A.2)
  stage?: IbStage                      // first-in-human, late phase or authorised
  nonclinical?: NcStudy[]              // the study records behind section 4
  ncSource?: string
  human?: HumanExposure | null         // human exposure at a reference dose, for AUC and Cmax margins
  adr?: AdrTable[]                     // adverse reaction tables built from study outputs
  links?: LinkedField[]                // numbers inserted from their source
  refs?: IbRef[]                       // literature list per section (fictional)
  // Phase IB-B: the reference safety information
  productType?: ProductType
  rsiMethod?: string                   // combinations and biosimilars: how the RSI was built (Q7.19, Q7.20)
  effective?: { US?: string; EU?: string; IN?: string }   // when this edition's RSI took effect
  rsiHistory?: RsiVersion[]            // earlier editions' RSIs, for the RSI in force on a date
  // Phase IB-D: keeping it current
  dibd?: string                        // development international birth date (ICH E2F): the first trial authorisation anywhere
  dsurAnchor?: string                  // the date the DSUR reporting year follows, if not the DIBD: the IBD once the product is authorised (E2F allows it)
  editions?: IbEdition[]               // earlier editions, frozen
  changes?: IbChange[]                 // this edition's summary of changes
  reviews?: { date: string; outcome: string }[]   // annual reviews that found no need for a new edition
  distribution?: Distribution[]
  addenda?: IbAddendum[]
  smpc?: SmpcBasis                     // authorised products: the SmPC that may replace the IB
  basis?: 'ib' | 'smpc'                // what the trial relies on
  mabel?: { dose: number; unit: string; basis: string }   // biologicals: the minimal anticipated biological effect level
  // RSI change proposals imported from periodic safety reports (Aggregate Report Planner)
  pendingRsi?: import('./aggregate').RsiProposal[]
}
export interface IbSection { id: string; num: string; title: string; required: boolean; guidance: string }
export const IB_SECTIONS: IbSection[] = [
  { id: 'summary', num: '1', title: 'Summary', required: true, guidance: 'About two pages: the significant physical, chemical, pharmaceutical, pharmacological, toxicological, pharmacokinetic, metabolic and clinical information known for the stage of development.' },
  { id: 'intro', num: '2', title: 'Introduction', required: true, guidance: 'The chemical name, generic and trade names, active ingredients, pharmacological class and expected position in the class, the rationale for research, and the anticipated indications.' },
  { id: 'physchem', num: '3', title: 'Physical, chemical and pharmaceutical properties and formulation', required: true, guidance: 'The substance (formula, structure) and its relevant properties; the formulation with excipients; storage and handling.' },
  { id: 'pharm', num: '4.1', title: 'Nonclinical pharmacology', required: true, guidance: 'Primary and secondary pharmacodynamics and safety pharmacology, with the doses or concentrations studied.' },
  { id: 'animalpk', num: '4.2', title: 'Pharmacokinetics and product metabolism in animals', required: true, guidance: 'Absorption, distribution, metabolism and excretion in the species studied.' },
  { id: 'tox', num: '4.3', title: 'Toxicology', required: true, guidance: 'Single and repeated dose toxicity, carcinogenicity, genotoxicity, reproductive and developmental toxicity, local tolerance, with the species, doses and findings.' },
  { id: 'humanpk', num: '5.1', title: 'Pharmacokinetics and product metabolism in humans', required: true, guidance: 'Absorption, half-life, metabolism, interactions, special populations.' },
  { id: 'humansafety', num: '5.2', title: 'Safety and efficacy', required: true, guidance: 'The trials so far (by phase), the doses given (including the highest), adverse reactions with their frequency, and efficacy results.' },
  { id: 'marketing', num: '5.3', title: 'Marketing experience', required: false, guidance: 'Countries where the product is marketed or approved, and significant information from marketed use. For an unauthorised product: state that there is none.' },
  { id: 'guidance', num: '6', title: 'Summary of data and guidance for the investigator', required: true, guidance: 'An overall discussion of the nonclinical and clinical data; what the investigator should expect, look for and do: risks and adverse reactions anticipated, precautions, monitoring, overdose and its management.' },
  { id: 'rsiIntro', num: '7', title: 'Reference safety information', required: true, guidance: 'The expected serious adverse reactions used to decide whether a suspected serious adverse reaction is expected (and so not a SUSAR): a table by system organ class with their frequency, kept apart from the rest of the IB.' },
]

export const blankIb = (productId: string): Ib => ({ productId, edition: 1, date: '', sections: {}, rsi: [], maxHumanDose: { value: 0, unit: '', text: '' } })

/** Pre-fills the sections the library product's data can give; the summary, introduction and guidance stay with the writer. */
export function ibFromLibrary(pr: LibraryProduct, base: Ib = blankIb(pr.id)): Ib {
  const f = pr.ib
  if (!f) return base
  const nc = BUNDLED_NC[pr.id]
  return { ...base, productId: pr.id, sections: { ...base.sections, physchem: base.sections.physchem || f.physchem, pharm: base.sections.pharm || f.pharm, animalpk: base.sections.animalpk || f.animalPk, tox: base.sections.tox || f.tox, humanpk: base.sections.humanpk || f.humanPk, humansafety: base.sections.humansafety || f.safety, marketing: base.sections.marketing || 'None: the product is not authorised in any country.' },
    rsi: base.rsi.length ? base.rsi : structuredClone(f.rsi), maxHumanDose: base.maxHumanDose.value ? base.maxHumanDose : { ...f.maxHumanDose },
    front: base.front ?? { sponsor: pr.sponsor, productName: pr.name.toLowerCase() === pr.inn.toLowerCase() ? pr.inn : `${pr.inn} (${pr.name})`, code: pr.code, editionReplaced: null, dataCutoff: '', confidentiality: '', signatory: null },
    stage: base.stage ?? (f.maxHumanDose.value > 0 ? 'late' : 'fih'),
    ...(f.productType && !base.productType ? { productType: f.productType } : {}), ...(f.mabel && !base.mabel ? { mabel: { ...f.mabel } } : {}),
    ...(nc && !base.nonclinical ? { nonclinical: structuredClone(nc.studies), ncSource: nc.source } : {}) }
}

const blank = (s?: string) => !s || !s.trim()
const has = (text: string, t: RsiTerm) => [t.term, ...t.aka].some((x) => new RegExp(`\\b${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(text))
const numIn = (s: string) => Number(/(\d+(?:\.\d+)?)/.exec(s)?.[1] ?? NaN)

/** The edition of the IB the protocol cites as holding the reference safety information. */
export function citedEdition(d: ProtocolData): number | null {
  const t = [d.statements.IB ?? '', d.narrative['9.2'] ?? '', d.narrative['9.1'] ?? '', d.narrative['2.2.1'] ?? ''].join(' ')
  const m = /(?:investigator['’]s brochure|\bIB\b)[^.]{0,80}?edition\s*(\d+)|edition\s*(\d+)[^.]{0,40}?(?:investigator['’]s brochure|\bIB\b)/i.exec(t)
  return m ? Number(m[1] ?? m[2]) : null
}

/** Q7.15: with no expected serious adverse reactions, the RSI section says so. */
export const NONE_EXPECTED = /no (?:serious adverse reactions? (?:is|are) (?:considered )?expected|expected serious adverse reactions?)|none (?:is|are) (?:considered )?expected/i

export const IB_RULES = [
  { id: 'PB-B01', severity: 'high' as const, title: 'The protocol does not cite the IB edition that holds the reference safety information, or cites another edition' },
  { id: 'PB-B02', severity: 'high' as const, title: 'An expected adverse reaction in the reference safety information is not among the risks in section 2.2.1' },
  { id: 'PB-B03', severity: 'high' as const, title: 'The protocol gives a higher dose than any given to humans so far, as the IB states' },
  { id: 'PB-B04', severity: 'medium' as const, title: 'A required IB section is empty' },
  { id: 'PB-B05', severity: 'medium' as const, title: 'The reference safety information lists no expected adverse reactions and does not say that none are expected' },
]

export function ibFindings(p: Project): Finding[] {
  const ib = p.ib
  if (!ib) return []
  const d = p.versions[p.versions.length - 1].data, out: Finding[] = []
  const add = (rule: string, key: string, sections: string[], text: string, fix: string) => out.push({ id: `${rule}:${key}`, rule, severity: IB_RULES.find((r) => r.id === rule)!.severity, sections, text, fix })
  const ed = citedEdition(d)
  if (ed === null) add('PB-B01', 'none', ['9.2'], 'The protocol does not say which IB edition holds the reference safety information.', `State in 9.2 that the RSI is section 7 of the Investigator's Brochure, edition ${ib.edition}.`)
  else if (ed !== ib.edition) add('PB-B01', 'edition', ['9.2'], `The protocol cites IB edition ${ed}; the IB is edition ${ib.edition}.`, 'Cite the current edition, or amend the protocol when the IB changes.')
  const risks = d.narrative['2.2.1'] ?? ''
  for (const t of ib.rsi) if (!has(risks, t)) add('PB-B02', t.term, ['2.2.1', 'IB 7'], `${t.term} is an expected adverse reaction in the IB's reference safety information but section 2.2.1 does not name it as a risk.`, `Name ${t.term.toLowerCase()} in 2.2.1 with its mitigation.`)
  const maxP = Math.max(0, ...d.interventions.filter((i) => i.role === 'Investigational' && i.doseUnit === ib.maxHumanDose.unit).map((i) => i.doseValue))
  if (ib.maxHumanDose.value > 0 && maxP > ib.maxHumanDose.value) add('PB-B03', 'dose', ['6.1', 'IB 5.2'], `The protocol gives up to ${maxP} ${ib.maxHumanDose.unit}; the IB's highest dose in humans is ${ib.maxHumanDose.value} ${ib.maxHumanDose.unit}.`, 'Justify the dose in 6.2 with new data, or lower it.')
  for (const s of IB_SECTIONS.filter((x) => x.required && x.id !== 'rsiIntro')) if (blank(ib.sections[s.id])) add('PB-B04', s.id, [`IB ${s.num}`], `IB section ${s.num} ${s.title} is empty.`, 'Write the section; the guidance beside it lists what it holds.')
  if (!ib.rsi.length && !NONE_EXPECTED.test(ib.sections.rsiIntro ?? '')) add('PB-B05', 'rsi', ['IB 7'], 'The reference safety information lists no expected adverse reactions.', 'List the expected serious adverse reactions with their system organ class and frequency, or, if there are none yet, say so in section 7 (CTR Q&A 7.15).')
  return out
}

export { PRODUCTS }
export const numFromText = numIn

/**
 * VERDANT-1's IB: lumiravostat, edition 3 of 15 November 2025, as written. Its RSI still lists upper
 * respiratory tract infection, a non-serious reaction: the RSI checks (Phase IB-B) flag it, and
 * edition 4 is the corrected one.
 */
export function hrpIb(): Ib {
  const pr = PRODUCTS.find((x) => x.id === 'lumiravostat')!
  const ib = ibFromLibrary(pr, { ...blankIb(pr.id), edition: 3, date: '2025-11-15' })
  ib.front = { ...ib.front!, editionReplaced: 2, dataCutoff: '2025-09-30', confidentiality: 'Confidential: the information in this brochure is provided to investigators, ethics committees and regulators for the conduct of trials of lumiravostat and may not be disclosed without the sponsor\'s consent (fictional).', signatory: { name: 'Dr Imogen Saltash (fictional)', title: 'Head of Clinical Safety, Halcyon Ridge Pharmaceuticals', date: '2025-11-14' } }
  ib.human = { dose: 25, unit: 'mg', auc: 1450, cmax: 160, basis: 'HRP-102, steady state' }
  ib.sections.summary = 'Lumiravostat (HRP-4417, Ostrevia) is an oral, reversible inhibitor of the STRK1 kinase (a fictional target) developed for moderate to severe chronic hand eczema. Nonclinical studies showed anti-inflammatory activity in models of contact dermatitis, no genotoxicity, and embryo-fetal toxicity in rats. In 148 healthy participants and 240 patients with chronic hand eczema, it was well tolerated at doses up to 50 mg a day; upper respiratory tract infections and reversible ALT increases were more frequent than with placebo. In HRP-201, 10 and 25 mg once daily improved IGA-CHE success at Week 12.'
  ib.sections.intro = 'Lumiravostat is the nonproprietary name of HRP-4417; Ostrevia is the proposed trade name. It is the first STRK1 inhibitor in clinical development. Chronic hand eczema that does not respond to topical corticosteroids has few oral options; blocking STRK1 interrupts the cytokine signalling that drives the inflammation and itch. The anticipated indication is adults with moderate to severe chronic hand eczema inadequately controlled with topical corticosteroids.'
  ib.sections.tox = 'The toxicology programme follows ICH M3(R2) for a chronic oral treatment: single-dose and repeated-dose studies in rats and dogs, genotoxicity, and reproductive toxicity in rats and rabbits, all to GLP. The exposure margins below compare the NOAELs with the human exposure at 25 mg once daily.'
  ib.sections['tox-single'] = 'A single oral dose of up to 1000 mg/kg caused no deaths in rats; activity was decreased on the day of dosing at 1000 mg/kg.'
  ib.sections['tox-repeat'] = 'In the 26-week rat and 39-week dog studies the only findings were reversible decreases in lymphocytes (and, in rats, lymphoid depletion of the thymus) at the high doses. The NOAELs, 20 mg/kg/day in rats and 6 mg/kg/day in dogs, gave exposures {{LF-1}} and {{LF-2}} times the human exposure at 25 mg.'
  ib.sections['tox-geno'] = 'Lumiravostat was negative in the bacterial reverse mutation test, the in vitro micronucleus test in human lymphocytes and the rat bone marrow micronucleus test.'
  ib.sections['tox-carc'] = 'A 2-year rat study and a 6-month study in transgenic mice are ongoing.'
  ib.sections['tox-repro'] = 'Fertility was unaffected in rats. In rats, post-implantation loss and skeletal variations occurred at 30 mg/kg/day, 8 times the human exposure at 25 mg; the NOAEL for embryo-fetal development was 10 mg/kg/day. There were no embryo-fetal effects in rabbits up to 45 mg/kg/day.'
  ib.sections.guidance = 'Expected adverse reactions are upper respiratory tract infection and increased ALT (section 7). Investigators should monitor liver tests and stop the drug for ALT above 5 × ULN or above 3 × ULN with bilirubin above 2 × ULN. Hepatitis B reactivation is a potential risk of the class: screen for HBsAg and anti-HBc, exclude HBsAg-positive patients and monitor HBV DNA in anti-HBc-positive ones. Because of embryo-fetal toxicity in rats, participants of childbearing potential must use highly effective contraception until 4 weeks after the last dose. Avoid strong CYP3A inhibitors. There is no antidote; manage overdose symptomatically.'
  ib.sections.rsiIntro = 'The expected adverse reactions below are the reference safety information for assessing the expectedness of suspected serious adverse reactions in trials of lumiravostat. Frequencies are from HRP-201 (lumiravostat 5 to 25 mg, {{LF-3}} participants).'
  ib.adr = [{ id: 'HRP-201-T14.3.1', study: 'HRP-201', output: 'T14.3.1', title: 'Table 14.3.1 of the HRP-201 report', population: 'Safety population', indication: 'chronic hand eczema',
    groups: [{ name: 'Placebo', N: 60 }, { name: 'Lumiravostat 5 mg', N: 60 }, { name: 'Lumiravostat 10 mg', N: 60 }, { name: 'Lumiravostat 25 mg', N: 60 }],
    rows: [{ soc: 'Infections and infestations', pt: 'Upper respiratory tract infection', n: [4, 6, 7, 9] }, { soc: 'Investigations', pt: 'Alanine aminotransferase increased', n: [1, 1, 2, 3] }, { soc: 'Nervous system disorders', pt: 'Headache', n: [5, 5, 6, 5] }, { soc: 'Gastrointestinal disorders', pt: 'Nausea', n: [2, 3, 2, 3] }],
    adr: ['Upper respiratory tract infection', 'Alanine aminotransferase increased'] }]
  ib.links = [
    { id: 'LF-1', label: 'Rat NOAEL margin by AUC (HRP-NC-T11)', source: { kind: 'nc', study: 'HRP-NC-T11', field: 'aucMargin' }, value: '12' },
    { id: 'LF-2', label: 'Dog NOAEL margin by AUC (HRP-NC-T12)', source: { kind: 'nc', study: 'HRP-NC-T12', field: 'aucMargin' }, value: '13' },
    { id: 'LF-3', label: 'Participants on lumiravostat in HRP-201', source: { kind: 'exposed', table: 'HRP-201-T14.3.1' }, value: '180' },
  ]
  ib.productType = 'small'
  // The RSI as written: upper respiratory tract infection stays in it (decision 3), so IB-R01 flags it.
  ib.rsi = ib.rsi.map((t) => t.term === 'Alanine aminotransferase increased' ? { ...t, seriousCases: 2, exposed: 180, source: 'HRP-201, data cut 2025-09-30', note: '2 cases of ALT above 5 × ULN led to hospital admission for investigation; both resolved' } : { ...t, exposed: 180, source: 'HRP-201, data cut 2025-09-30' })
  ib.effective = { US: '2025-11-15', EU: '2026-01-20', IN: '2026-02-10' }
  ib.dibd = '2018-05-04'   // first trial authorisation anywhere (the 2018 phase 1 programme); the hand eczema programme began with HRP-101 on 12 September 2023
  ib.dsurAnchor = '2023-03-14'   // the DSUR follows the international birth date (US approval), as the Aggregate Report Planner does
  ib.reviews = [{ date: '2024-11-20', outcome: 'Edition 2 released' }]
  ib.distribution = [
    { id: 'D3-1', edition: 3, recipient: 'Dr Anya Kessler (fictional)', role: 'investigator', site: 'HRP-301 site 301, Leeds', sent: '2025-11-20', acknowledged: '2025-11-24' },
    { id: 'D3-2', edition: 3, recipient: 'Yorkshire Research Ethics Committee (fictional)', role: 'ethics committee', site: 'HRP-301', sent: '2025-11-20', acknowledged: '2025-12-02' },
  ]
  ib.rsiHistory = [{ edition: 2, effective: { US: '2024-11-20', EU: '2025-01-28', IN: '2025-02-14' }, terms: [{ term: 'Alanine aminotransferase increased', soc: 'Investigations', frequency: 'Common (2 of 64)', aka: ['ALT increased'], seriousCases: 2, exposed: 64, source: 'HRP-102 and HRP-103' }] }]
  ib.refs = [
    { id: 'R1', section: 'pharm', text: 'Okafor-Lind T, Ruiz P. STRK1 signalling in keratinocyte inflammation. J Fict Dermatol Res. 2022;14:211-9 (fictional).' },
    { id: 'R2', section: 'tox-repro', text: 'Halcyon Ridge study report HRP-NC-R01: embryo-fetal development study of HRP-4417 in rats. 2024 (fictional).' },
  ]
  return ib
}
