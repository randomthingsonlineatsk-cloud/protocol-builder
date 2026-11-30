// Nonclinical study records for the Investigator's Brochure: the toxicology, pharmacology and
// animal PK studies, one record per study with the columns ICH E6(R3) A.3.5(c) asks for (species,
// number and sex per group, unit dose, interval, route, duration, follow-up, and each finding with
// its severity, onset, reversibility and dose response). The same records sit in the Drug
// Development Simulator (programmes HRP-4417 and TLV-207), which downloads them as a
// "protocol-builder/nonclinical-records" file; a copy is bundled here so the IB works offline.
//
// Exposure margins: the NOAEL converted to a human equivalent dose by body surface area (FDA,
// "Estimating the Maximum Safe Starting Dose in Initial Clinical Trials for Therapeutics in Adult
// Healthy Volunteers", 2005: HED = animal dose × animal Km / human Km), the maximum recommended
// starting dose (the most sensitive species' HED divided by a safety factor of 10), and AUC- or
// Cmax-based margins wherever the record has exposure. Every product and study is fictional.

export type NcType = 'safetypharm' | 'primarypharm' | 'pk' | 'single' | 'repeat' | 'geno' | 'carc' | 'repro' | 'local' | 'other'
export const NC_TYPES: { id: NcType; label: string; heading: string | null }[] = [
  { id: 'primarypharm', label: 'Primary pharmacodynamics', heading: null },
  { id: 'safetypharm', label: 'Safety pharmacology', heading: null },
  { id: 'pk', label: 'Pharmacokinetics and metabolism', heading: null },
  { id: 'single', label: 'Single-dose toxicity', heading: 'tox-single' },
  { id: 'repeat', label: 'Repeated-dose toxicity', heading: 'tox-repeat' },
  { id: 'geno', label: 'Genotoxicity', heading: 'tox-geno' },
  { id: 'carc', label: 'Carcinogenicity', heading: 'tox-carc' },
  { id: 'repro', label: 'Reproductive and developmental toxicity', heading: 'tox-repro' },
  { id: 'local', label: 'Local tolerance', heading: 'tox-local' },
  { id: 'other', label: 'Other toxicity studies', heading: 'tox-other' },
]

export interface NcFinding { finding: string; atDose: number | null; severity: 'minimal' | 'mild' | 'moderate' | 'marked' | 'severe' | ''; onset: string; reversible: 'yes' | 'partly' | 'no' | 'not tested' | ''; doseResponse: boolean }
export interface NcStudy {
  id: string; type: NcType; title: string; species: string; strain: string; glp: boolean
  status: 'complete' | 'ongoing' | 'planned'
  perGroup: string            // number and sex per group, e.g. "20M + 20F (recovery 10M + 10F)"
  doses: number[]; unit: string; interval: string; route: string; duration: string; recovery: string
  findings: NcFinding[]
  noael: number | null        // mg/kg/day
  noaelAuc: number | null     // ng·h/mL at the NOAEL
  noaelCmax: number | null    // ng/mL at the NOAEL
  loaelAuc: number | null     // ng·h/mL at the lowest dose with the finding the study is known for
  result: string              // one-line outcome for genotoxicity, safety pharmacology and so on
}
export interface NcRecords { format: 'protocol-builder/nonclinical-records'; schema: 1; productId: string; source: string; studies: NcStudy[] }

/** Body-surface conversion factors (Km, kg/m²), FDA 2005 Table 1. */
export const KM: Record<string, number> = { mouse: 3, hamster: 5, rat: 6, ferret: 7, 'guinea pig': 8, rabbit: 12, dog: 20, monkey: 12, 'cynomolgus monkey': 12, marmoset: 6, minipig: 35, human: 37 }
export const HUMAN_KG = 60
export const SAFETY_FACTOR = 10
const km = (species: string) => KM[species.toLowerCase()] ?? null

/** Human equivalent dose in mg/kg for an animal dose in mg/kg. */
export const hed = (dose: number, species: string) => { const k = km(species); return k ? (dose * k) / KM.human : null }
const r1 = (x: number) => (x >= 100 ? Math.round(x) : x >= 10 ? Math.round(x * 10) / 10 : Math.round(x * 100) / 100)

export interface HumanExposure { dose: number; unit: string; auc: number | null; cmax: number | null; basis: string; halfLife?: number | null }
export interface MarginRow { study: string; title: string; species: string; noael: number; hedMgKg: number; hedMg: number; doseMargin: number | null; aucMargin: number | null; cmaxMargin: number | null; effectAucMargin: number | null }
export interface Margins { rows: MarginRow[]; mrsd: number | null; mostSensitive: string | null; against: number | null; note: string }

/**
 * Margins of every completed study with a NOAEL, against the highest protocol dose (or the
 * human exposure's reference dose when there is no protocol). AUC and Cmax are scaled linearly
 * from the reference dose, which the note says.
 */
export function margins(studies: NcStudy[], human: HumanExposure | null, protocolDose: number | null, protein = false): Margins {
  const against = protocolDose ?? human?.dose ?? null
  const scale = human && against ? against / human.dose : 1
  const rows: MarginRow[] = []
  for (const s of studies) {
    if (s.status !== 'complete' || s.noael === null || !['single', 'repeat', 'repro'].includes(s.type)) continue
    // Proteins above 100 kDa scale by body weight, not body surface area (FDA 2005, section V.B)
    const h = protein ? (KM[s.species.toLowerCase()] ? s.noael : null) : hed(s.noael, s.species)
    if (h === null) continue
    const hedMg = h * HUMAN_KG
    const auc = human?.auc ? human.auc * scale : null, cmax = human?.cmax ? human.cmax * scale : null
    rows.push({ study: s.id, title: s.title, species: s.species, noael: s.noael, hedMgKg: r1(h), hedMg: r1(hedMg),
      doseMargin: against ? r1(hedMg / against) : null,
      aucMargin: auc && s.noaelAuc ? r1(s.noaelAuc / auc) : null,
      cmaxMargin: cmax && s.noaelCmax ? r1(s.noaelCmax / cmax) : null,
      effectAucMargin: auc && s.loaelAuc ? r1(s.loaelAuc / auc) : null })
  }
  const general = rows.filter((r) => studies.find((s) => s.id === r.study)?.type === 'repeat')
  const pool = general.length ? general : rows
  const low = pool.slice().sort((a, b) => a.hedMg - b.hedMg)[0]
  return { rows, mrsd: low ? r1(low.hedMg / SAFETY_FACTOR) : null, mostSensitive: low ? `${low.species} (${low.study})` : null, against,
    note: (protein ? 'A protein: human equivalent dose by body weight (mg/kg), not body surface area. ' : '') + (human?.auc ? `Human AUC and Cmax from ${human.basis} at ${human.dose} ${human.unit}${scale !== 1 ? `, scaled linearly to ${against} ${human.unit}` : ''}.` : 'No human exposure yet: margins by human equivalent dose only.') }
}

/** Reads a nonclinical records file. */
export function readNcRecords(text: string): NcRecords {
  let j: NcRecords
  try { j = JSON.parse(text) } catch { throw new Error('The file is not JSON.') }
  if (j?.format !== 'protocol-builder/nonclinical-records' || !Array.isArray(j.studies)) throw new Error('This is not a nonclinical records file (format "protocol-builder/nonclinical-records").')
  for (const s of j.studies) if (!s.id || !s.type || !NC_TYPES.some((t) => t.id === s.type)) throw new Error(`Study ${s.id ?? '(no id)'} has no recognised type.`)
  return j
}

const F = (finding: string, atDose: number | null, severity: NcFinding['severity'], onset: string, reversible: NcFinding['reversible'], doseResponse = true): NcFinding => ({ finding, atDose, severity, onset, reversible, doseResponse })
const S = (x: Partial<NcStudy> & Pick<NcStudy, 'id' | 'type' | 'title' | 'species'>): NcStudy => ({ strain: '', glp: true, status: 'complete', perGroup: '', doses: [], unit: 'mg/kg/day', interval: 'once daily', route: 'oral (gavage)', duration: '', recovery: '', findings: [], noael: null, noaelAuc: null, noaelCmax: null, loaelAuc: null, result: '', ...x })

/** Lumiravostat (HRP-4417, Ostrevia): the programme behind IB edition 3. */
export const LUMIRAVOSTAT_NC: NcRecords = { format: 'protocol-builder/nonclinical-records', schema: 1, productId: 'lumiravostat', source: 'Drug Development Simulator, programme HRP-4417 (Halcyon Ridge, fictional)', studies: [
  S({ id: 'HRP-NC-P01', type: 'primarypharm', title: 'STRK1 inhibition and mouse contact dermatitis models', species: 'mouse', glp: false, doses: [1, 3, 10, 30], route: 'oral', duration: '7 days', result: 'IC50 4 nM; more than 100-fold selectivity; reduced ear swelling and scratching from 3 mg/kg.' }),
  S({ id: 'HRP-NC-S01', type: 'safetypharm', title: 'hERG current, dog cardiovascular telemetry, rat CNS and respiratory', species: 'dog', doses: [2, 6, 15], route: 'oral', duration: 'single dose', result: 'No hERG effect at 30 times the human Cmax at 25 mg; no effect on blood pressure, heart rate, ECG, behaviour or respiration.' }),
  S({ id: 'HRP-NC-K01', type: 'pk', title: 'ADME in rat and dog', species: 'rat', glp: false, doses: [5, 20], duration: 'single and 7 days', result: 'Bioavailability 60% (rat) and 75% (dog); half-life 6 h and 14 h; CYP3A; faecal excretion.' }),
  S({ id: 'HRP-NC-T01', type: 'single', title: 'Single-dose oral toxicity in rats', species: 'rat', strain: 'Sprague-Dawley', perGroup: '5M + 5F', doses: [250, 500, 1000], unit: 'mg/kg', interval: 'single dose', duration: '1 day', recovery: '14 days', noael: 500, findings: [F('Decreased activity on the day of dosing', 1000, 'mild', 'Day 1', 'yes')], result: 'No deaths up to 1000 mg/kg.' }),
  S({ id: 'HRP-NC-T11', type: 'repeat', title: '26-week oral toxicity in rats', species: 'rat', strain: 'Sprague-Dawley', perGroup: '20M + 20F (recovery 10M + 10F)', doses: [5, 20, 60], duration: '26 weeks', recovery: '8 weeks', noael: 20, noaelAuc: 17400, noaelCmax: 1650,
    findings: [F('Decreased lymphocyte count', 60, 'mild', 'Week 4', 'yes'), F('Reduced thymus weight with lymphoid depletion', 60, 'minimal', 'Week 26', 'yes')] }),
  S({ id: 'HRP-NC-T12', type: 'repeat', title: '39-week oral toxicity in dogs', species: 'dog', strain: 'Beagle', perGroup: '4M + 4F (recovery 2M + 2F)', doses: [2, 6, 15], route: 'oral (capsule)', duration: '39 weeks', recovery: '8 weeks', noael: 6, noaelAuc: 18900, noaelCmax: 1420,
    findings: [F('Decreased lymphocyte count', 15, 'mild', 'Week 2', 'yes'), F('Soft faeces', 15, 'minimal', 'Week 1', 'yes', false)] }),
  S({ id: 'HRP-NC-G01', type: 'geno', title: 'Bacterial reverse mutation (Ames)', species: 'in vitro', route: 'in vitro', interval: '', unit: 'µg/plate', doses: [5000], duration: '', result: 'Negative with and without metabolic activation.' }),
  S({ id: 'HRP-NC-G02', type: 'geno', title: 'In vitro micronucleus in human lymphocytes', species: 'in vitro', route: 'in vitro', interval: '', unit: 'µg/mL', doses: [250], duration: '', result: 'Negative.' }),
  S({ id: 'HRP-NC-G03', type: 'geno', title: 'In vivo micronucleus in rat bone marrow', species: 'rat', doses: [250, 500, 1000], unit: 'mg/kg', duration: '2 days', result: 'Negative.' }),
  S({ id: 'HRP-NC-R01', type: 'repro', title: 'Embryo-fetal development in rats', species: 'rat', strain: 'Sprague-Dawley', perGroup: '22F', doses: [3, 10, 30], interval: 'once daily, gestation days 6 to 17', duration: '12 days', noael: 10, noaelAuc: 3800, loaelAuc: 11600,
    findings: [F('Post-implantation loss', 30, 'moderate', 'Gestation', 'not tested'), F('Skeletal variations (supernumerary ribs)', 30, 'mild', 'Gestation', 'not tested')] }),
  S({ id: 'HRP-NC-R02', type: 'repro', title: 'Embryo-fetal development in rabbits', species: 'rabbit', strain: 'New Zealand White', perGroup: '20F', doses: [5, 15, 45], interval: 'once daily, gestation days 7 to 19', duration: '13 days', noael: 45, noaelAuc: 9100, result: 'No embryo-fetal effects at the highest dose.' }),
  S({ id: 'HRP-NC-R03', type: 'repro', title: 'Fertility and early embryonic development in rats', species: 'rat', perGroup: '22M + 22F', doses: [5, 20, 60], duration: 'from 4 weeks (M) and 2 weeks (F) before mating', noael: 60, result: 'No effect on fertility.' }),
  S({ id: 'HRP-NC-C01', type: 'carc', title: '2-year carcinogenicity in rats and 6-month study in transgenic mice', species: 'rat', status: 'ongoing', doses: [2, 6, 20], duration: '104 weeks', result: 'Ongoing; reports expected in 2027.' }),
] }

/** Tirelovant (TLV-207): a new molecule from the Drug Development Simulator, before first-in-human. */
export const TIRELOVANT_NC: NcRecords = { format: 'protocol-builder/nonclinical-records', schema: 1, productId: 'tirelovant', source: 'Drug Development Simulator, programme TLV-207 (Marlow Fen, fictional)', studies: [
  S({ id: 'TLV-NC-P01', type: 'primarypharm', title: 'PFS4 inflammasome inhibition and the rat urate-crystal arthritis model', species: 'rat', glp: false, doses: [3, 10, 30], route: 'oral', duration: 'single dose', result: 'IC50 12 nM for IL-1β release from human monocytes; joint swelling halved at 10 mg/kg.' }),
  S({ id: 'TLV-NC-S01', type: 'safetypharm', title: 'hERG current, dog cardiovascular telemetry, rat Irwin and respiratory studies', species: 'dog', doses: [3, 10, 30], route: 'oral', duration: 'single dose', result: 'hERG IC50 above 30 µM; no cardiovascular, CNS or respiratory effects up to 30 mg/kg in dogs and 150 mg/kg in rats.' }),
  S({ id: 'TLV-NC-K01', type: 'pk', title: 'ADME in rat and dog', species: 'rat', glp: false, doses: [10, 50], duration: 'single dose', result: 'Bioavailability 45% (rat) and 70% (dog); half-life 3 h and 9 h; metabolised by CYP2C9 and glucuronidation; renal and faecal excretion.' }),
  S({ id: 'TLV-NC-T01', type: 'single', title: 'Single-dose oral toxicity in rats', species: 'rat', strain: 'Wistar', perGroup: '5M + 5F', doses: [150, 500], unit: 'mg/kg', interval: 'single dose', duration: '1 day', recovery: '14 days', noael: 150, findings: [F('Transient sedation', 500, 'mild', 'Day 1', 'yes')], result: 'No deaths up to 500 mg/kg.' }),
  S({ id: 'TLV-NC-T11', type: 'repeat', title: '4-week oral toxicity in rats with 2-week recovery', species: 'rat', strain: 'Wistar', perGroup: '10M + 10F (recovery 5M + 5F)', doses: [10, 50, 150], duration: '4 weeks', recovery: '2 weeks', noael: 50, noaelAuc: 42000, noaelCmax: 5200,
    findings: [F('Increased liver weight with centrilobular hepatocellular hypertrophy', 150, 'minimal', 'Week 4', 'yes'), F('ALT increased (up to 2 times control)', 150, 'mild', 'Week 2', 'yes')] }),
  S({ id: 'TLV-NC-T12', type: 'repeat', title: '4-week oral toxicity in dogs with 2-week recovery', species: 'dog', strain: 'Beagle', perGroup: '3M + 3F (recovery 2M + 2F)', doses: [3, 10, 30], route: 'oral (capsule)', duration: '4 weeks', recovery: '2 weeks', noael: 10, noaelAuc: 21000, noaelCmax: 2300,
    findings: [F('Vomiting', 30, 'mild', 'Day 2', 'yes'), F('Decreased body weight gain', 30, 'mild', 'Week 2', 'yes'), F('Neutrophil count decreased', 30, 'mild', 'Week 4', 'yes')] }),
  S({ id: 'TLV-NC-G01', type: 'geno', title: 'Bacterial reverse mutation (Ames)', species: 'in vitro', route: 'in vitro', interval: '', unit: 'µg/plate', doses: [5000], duration: '', result: 'Negative with and without metabolic activation.' }),
  S({ id: 'TLV-NC-G02', type: 'geno', title: 'In vitro micronucleus in human lymphocytes', species: 'in vitro', route: 'in vitro', interval: '', unit: 'µg/mL', doses: [300], duration: '', result: 'Negative.' }),
  S({ id: 'TLV-NC-R01', type: 'repro', title: 'Embryo-fetal development (rat and rabbit)', species: 'rat and rabbit', status: 'planned', doses: [], interval: '', route: '', duration: '', result: 'Planned before trials that enrol women of childbearing potential (ICH M3(R2)).' }),
] }

/** Vexalumab (VXL-31): a biological, cynomolgus monkey the only relevant species (ICH S6(R1)). */
export const VEXALUMAB_NC: NcRecords = { format: 'protocol-builder/nonclinical-records', schema: 1, productId: 'vexalumab', source: 'Vexalumab nonclinical study reports (Tessaly Biologics, fictional)', studies: [
  S({ id: 'VXL-NC-P01', type: 'primarypharm', title: 'ST2 binding, IL-33 blockade and species cross-reactivity', species: 'in vitro', glp: false, route: 'in vitro', interval: '', unit: '', duration: '', result: 'KD 40 pM (human) and 55 pM (cynomolgus); no binding to rat or mouse ST2.' }),
  S({ id: 'VXL-NC-O01', type: 'other', title: 'Tissue cross-reactivity on human and cynomolgus tissues', species: 'in vitro', route: 'in vitro', interval: '', unit: '', duration: '', result: 'Expected membrane staining of mast cells and lymphocytes only.' }),
  S({ id: 'VXL-NC-T11', type: 'repeat', title: '4-week subcutaneous toxicity in cynomolgus monkeys with 8-week recovery', species: 'cynomolgus monkey', perGroup: '3M + 3F (recovery 2M + 2F)', doses: [10, 30, 100], unit: 'mg/kg/week', interval: 'once weekly', route: 'subcutaneous', duration: '4 weeks', recovery: '8 weeks', noael: 100, noaelAuc: 9800000, result: 'No adverse findings up to 100 mg/kg/week; injection-site inflammation, minimal and reversible.' }),
] }

export const BUNDLED_NC: Record<string, NcRecords> = { lumiravostat: LUMIRAVOSTAT_NC, tirelovant: TIRELOVANT_NC, vexalumab: VEXALUMAB_NC }

/** The E6(R3) nonclinical table for a set of studies. */
export function ncTableRows(studies: NcStudy[]): string[][] {
  return studies.map((s) => [
    `${s.id}${s.glp ? '' : ' (non-GLP)'}${s.status !== 'complete' ? ` (${s.status})` : ''}\n${s.title}`,
    [s.species, s.strain].filter(Boolean).join(', '), s.perGroup,
    s.doses.length ? `${s.doses.join(', ')} ${s.unit}` : '', s.interval, s.route, s.duration, s.recovery,
    s.findings.length ? s.findings.map((f) => `${f.finding}${f.atDose !== null ? ` at ${f.atDose} ${s.unit}` : ''}${f.severity ? `; ${f.severity}` : ''}${f.onset ? `; onset ${f.onset}` : ''}${f.reversible ? `; reversible: ${f.reversible}` : ''}${f.doseResponse ? '; dose-related' : ''}`).join('\n') : s.result,
    s.noael !== null ? `${s.noael} ${s.unit}` : '',
  ])
}
export const NC_HEAD = ['Study', 'Species', 'Number and sex per group', 'Doses', 'Interval', 'Route', 'Duration', 'Follow-up', 'Findings (severity, onset, reversibility, dose response)', 'NOAEL']
