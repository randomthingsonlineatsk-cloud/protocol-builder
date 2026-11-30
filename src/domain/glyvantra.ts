// Glyvantra (GLV-12): a late-phase IB built from GLV-12-301's study outputs (the CSR & Narrative
// Studio's file), the phase 2 study GLV-12-201 and the nonclinical records; and the M19 version
// with nine planted mismatches against them. GLV-12 is an oral glucokinase-regulator activator
// (a fictional target) for type 2 diabetes. Every number is fictional.
import type { Ib } from './ib'
import type { AdrTable } from './ibdoc'
import type { NcRecords, NcStudy } from './nonclinical'
import type { Project, ProtocolData } from './types'
import { EXAMPLES } from './examples'
import glv301 from './glv301-adr.json'

const S = (x: Partial<NcStudy> & Pick<NcStudy, 'id' | 'type' | 'title' | 'species'>): NcStudy => ({ strain: '', glp: true, status: 'complete', perGroup: '', doses: [], unit: 'mg/kg/day', interval: 'once daily', route: 'oral (gavage)', duration: '', recovery: '', findings: [], noael: null, noaelAuc: null, noaelCmax: null, loaelAuc: null, result: '', ...x })
const F = (finding: string, atDose: number, severity: NcStudy['findings'][number]['severity'], onset: string, reversible: NcStudy['findings'][number]['reversible']) => ({ finding, atDose, severity, onset, reversible, doseResponse: true })

export const GLYVANTRA_NC: NcRecords = { format: 'protocol-builder/nonclinical-records', schema: 1, productId: 'glyvantra', source: 'Glyvantra nonclinical study reports (Corvane Metabolics, fictional)', studies: [
  S({ id: 'GLV-NC-P01', type: 'primarypharm', title: 'Glucose-dependent insulin secretion in rat islets and the diabetic rat model', species: 'rat', glp: false, doses: [1, 3, 10], route: 'oral', duration: '4 weeks', result: 'Lowered fasting glucose by up to 30% from 3 mg/kg; no effect on insulin at normal glucose.' }),
  S({ id: 'GLV-NC-S01', type: 'safetypharm', title: 'hERG, dog cardiovascular telemetry, rat CNS and respiratory', species: 'dog', doses: [1, 3, 10], route: 'oral', duration: 'single dose', result: 'Orthostatic fall in blood pressure in dogs at 10 mg/kg; no hERG, ECG, CNS or respiratory effects.' }),
  S({ id: 'GLV-NC-T11', type: 'repeat', title: '26-week oral toxicity in rats', species: 'rat', strain: 'Sprague-Dawley', perGroup: '20M + 20F (recovery 10M + 10F)', doses: [3, 10, 30], duration: '26 weeks', recovery: '4 weeks', noael: 10, noaelAuc: 66000, noaelCmax: 5100,
    findings: [F('Hypoglycaemic clinical signs (lethargy, tremor)', 30, 'mild', 'Week 1', 'yes'), F('Pancreatic islet hypertrophy', 30, 'minimal', 'Week 26', 'yes')] }),
  S({ id: 'GLV-NC-T12', type: 'repeat', title: '39-week oral toxicity in dogs', species: 'dog', strain: 'Beagle', perGroup: '4M + 4F (recovery 2M + 2F)', doses: [1, 3, 10], route: 'oral (capsule)', duration: '39 weeks', recovery: '4 weeks', noael: 3, noaelAuc: 39750, noaelCmax: 2900,
    findings: [F('Hypoglycaemia after dosing', 10, 'moderate', 'Week 1', 'yes'), F('Orthostatic hypotension', 10, 'mild', 'Week 2', 'yes')] }),
  S({ id: 'GLV-NC-G01', type: 'geno', title: 'Bacterial reverse mutation (Ames)', species: 'in vitro', route: 'in vitro', interval: '', unit: 'µg/plate', doses: [5000], result: 'Negative.' }),
  S({ id: 'GLV-NC-G02', type: 'geno', title: 'In vivo micronucleus in rat bone marrow', species: 'rat', doses: [100, 300, 1000], unit: 'mg/kg', duration: '2 days', result: 'Negative.' }),
  S({ id: 'GLV-NC-C01', type: 'carc', title: '2-year carcinogenicity in rats', species: 'rat', doses: [3, 10, 30], duration: '104 weeks', result: 'No treatment-related tumours up to 30 mg/kg/day.' }),
  S({ id: 'GLV-NC-R01', type: 'repro', title: 'Embryo-fetal development in rats', species: 'rat', perGroup: '22F', doses: [10, 30, 100], interval: 'once daily, gestation days 6 to 17', duration: '12 days', noael: 30, result: 'Reduced fetal weight at 100 mg/kg/day with maternal hypoglycaemia.' }),
  S({ id: 'GLV-NC-R02', type: 'repro', title: 'Embryo-fetal development in rabbits', species: 'rabbit', perGroup: '20F', doses: [5, 20, 60], interval: 'once daily, gestation days 7 to 19', duration: '13 days', noael: 20, result: 'Maternal weight loss at 60 mg/kg/day; no fetal effects.' }),
] }

/** GLV-12-201, the 12-week phase 2 dose-ranging study (summary table from its report). */
const GLV201: AdrTable = { id: 'GLV-12-201-T14.3.1', study: 'GLV-12-201', output: 'T14.3.1', title: 'Table 14.3.1 of the GLV-12-201 report', population: 'Safety population', indication: 'type 2 diabetes',
  groups: [{ name: 'Placebo', N: 40 }, { name: 'GLV-12 5 mg', N: 40 }, { name: 'GLV-12 10 mg', N: 40 }, { name: 'GLV-12 20 mg', N: 40 }],
  rows: [{ soc: 'Nervous system disorders', pt: 'Dizziness', n: [2, 4, 6, 9] }, { soc: 'Nervous system disorders', pt: 'Syncope', n: [0, 0, 1, 2] }, { soc: 'Metabolism and nutrition disorders', pt: 'Hypoglycaemia', n: [0, 1, 1, 3] }, { soc: 'Nervous system disorders', pt: 'Headache', n: [3, 3, 4, 3] }],
  adr: ['Dizziness', 'Syncope', 'Hypoglycaemia'],
  sae: [{ pt: 'Syncope', arm: 'GLV-12 20 mg', related: true, severity: 'MODERATE', day: 9 }, { pt: 'Syncope', arm: 'GLV-12 20 mg', related: true, severity: 'MODERATE', day: 31 },
    { pt: 'Hypoglycaemia', arm: 'GLV-12 10 mg', related: true, severity: 'SEVERE', day: 44 }, { pt: 'Hypoglycaemia', arm: 'GLV-12 20 mg', related: true, severity: 'SEVERE', day: 17 }, { pt: 'Pneumonia', arm: 'Placebo', related: false, severity: 'SEVERE', day: 60 }] }

/** Glyvantra edition 4 (15 September 2026), consistent with its sources. */
export function glvIb(): Ib {
  return {
    productId: 'glyvantra', edition: 4, date: '2026-09-15', stage: 'late', productType: 'small',
    front: { sponsor: 'Corvane Metabolics (fictional)', productName: 'Glyvantra (GLV-12)', code: 'GLV-12', editionReplaced: 3, dataCutoff: '2026-08-31', confidentiality: '', signatory: null },
    maxHumanDose: { value: 40, unit: 'mg', text: 'Single doses up to 40 mg (GLV-12-101); repeated doses up to 20 mg for 12 weeks (GLV-12-201)' },
    human: { dose: 10, unit: 'mg', auc: 2650, cmax: 214, halfLife: 14, basis: 'GLV-12-102, steady state' },
    nonclinical: structuredClone(GLYVANTRA_NC.studies), ncSource: GLYVANTRA_NC.source,
    adr: [structuredClone(GLV201), structuredClone(glv301 as AdrTable)],
    effective: { US: '2026-09-15', EU: '2026-11-02', IN: '2026-11-20' },
    rsi: [
      { term: 'Hypoglycaemia', soc: 'Metabolism and nutrition disorders', frequency: 'Common (5 of 120)', aka: [], seriousCases: 2, exposed: 120, source: 'GLV-12-201, data cut 2025-10-31', note: 'severe episodes needing help from another person' },
      { term: 'Syncope', soc: 'Nervous system disorders', frequency: 'Common (4 of 173)', aka: ['Fainting'], seriousCases: 3, exposed: 173, source: 'GLV-12-201 and GLV-12-301, data cut 2026-08-31' },
    ],
    sections: {
      summary: 'Glyvantra (GLV-12) is an oral activator of glucokinase regulator 2 (a fictional target) that increases glucose-dependent insulin secretion. It is developed for adults with type 2 diabetes inadequately controlled on metformin. In 26-week and 39-week toxicity studies the findings came from its glucose-lowering action. In 173 patients on GLV-12 in GLV-12-201 and GLV-12-301, dizziness, syncope and hypoglycaemia were more frequent than with placebo; HbA1c fell by up to 0.9% more than with placebo at 26 weeks.',
      intro: 'GLV-12 is the code of glevantrin (fictional), proposed trade name Glyvantra. It is intended as add-on therapy to metformin in adults with type 2 diabetes.',
      physchem: 'A small molecule (fictional structure), white powder, freely soluble in water. Film-coated tablets of 5 and 10 mg; matching placebo tablets.',
      pharm: 'GLV-12 activates glucokinase regulator 2 in islet beta cells and hepatocytes, so insulin secretion rises only when glucose is raised. In dogs, 10 mg/kg caused an orthostatic fall in blood pressure; there were no hERG, ECG, CNS or respiratory effects.',
      animalpk: 'Oral bioavailability 70% in rats and 85% in dogs; half-life 6 hours in rats and 11 hours in dogs; metabolised by CYP2C8 and excreted in faeces.',
      tox: 'The programme supports chronic use: 26-week rat and 39-week dog studies, genotoxicity, a 2-year rat carcinogenicity study and embryo-fetal studies. The margins below compare the NOAELs with human exposure at 10 mg.',
      'tox-repeat': 'Findings were extensions of the glucose-lowering action: hypoglycaemic signs in rats and hypoglycaemia and orthostatic hypotension in dogs at the high doses, all reversible. The NOAELs were 10 mg/kg/day in rats and 3 mg/kg/day in dogs. The rat NOAEL gives 25 times the human exposure at 10 mg, and the dog NOAEL 15 times.',
      'tox-geno': 'Negative in the Ames test and the rat micronucleus test.',
      'tox-carc': 'No treatment-related tumours in the 2-year rat study up to 30 mg/kg/day.',
      'tox-repro': 'Fetal weight was reduced in rats at 100 mg/kg/day with maternal hypoglycaemia; the NOAEL was 30 mg/kg/day in rats and 20 mg/kg/day in rabbits.',
      humanpk: 'Tmax 1 hour; at 10 mg once daily at steady state, Cmax is 214 ng/mL and AUC 2650 ng·h/mL; half-life about 14 hours. Exposure doubled with moderate hepatic impairment (GLV-12-105), and patients with hepatic impairment were excluded from phase 3.',
      humansafety: 'GLV-12-101 to GLV-12-105 enrolled 112 healthy participants; GLV-12-201 (160 patients, 12 weeks) and GLV-12-301 (80 patients, 26 weeks) tested 5 to 20 mg. Across the two patient studies, dizziness occurred in 18% on GLV-12 against 7% on placebo, mostly on standing and dose-related. Syncope occurred in 4 patients on GLV-12, 3 of them serious. Severe hypoglycaemia occurred in 2 patients on 10 mg or more in GLV-12-201.',
      marketing: 'None: Glyvantra is not authorised in any country.',
      guidance: 'Dizziness and syncope come from the orthostatic fall in blood pressure: tell patients to stand up slowly, measure blood pressure sitting and standing at each visit, and interrupt dosing after syncope. Hypoglycaemia is expected with 10 mg or more and with sulfonylureas: teach patients to recognise and treat it, measure blood glucose when symptoms occur, and reduce the dose after a severe episode. Avoid strong CYP2C8 inhibitors. Benefit-risk: the HbA1c reduction outweighs these manageable reactions.',
      rsiIntro: 'The expected serious adverse reactions below are the reference safety information for trials of Glyvantra.',
    },
  }
}

/** M19's version: nine mismatches against the records, the study tables and the protocol. */
export function m19Ib(): Ib {
  const ib = glvIb(), s = ib.sections
  s['tox-repeat'] = s['tox-repeat'].replace('The NOAELs were 10 mg/kg/day in rats', 'The NOAELs were 20 mg/kg/day in rats').replace('gives 25 times the human exposure', 'gives 60 times the human exposure')
  s.tox = s.tox.replace('26-week rat and 39-week dog studies', '26-week rat and 13-week dog studies')
  s.humanpk = s.humanpk.replace('Cmax is 214 ng/mL', 'Cmax is 410 ng/mL')
  s.humansafety = s.humansafety.replace('dizziness occurred in 18% on GLV-12', 'dizziness occurred in 8% on GLV-12')
  ib.maxHumanDose = { value: 10, unit: 'mg', text: 'Repeated doses up to 10 mg' }
  s.guidance = 'Dizziness comes from the orthostatic fall in blood pressure: tell patients to stand up slowly and measure blood pressure sitting and standing at each visit. Check serum potassium at Week 4. Avoid strong CYP2C8 inhibitors. Hypoglycaemia can occur. Benefit-risk: the HbA1c reduction outweighs these manageable reactions.'
  return ib
}
export const M19_PLANTED = ['IB-C01:tox-repeat-20', 'IB-C02:tox-13week-dog', 'IB-C03:stated-60', 'IB-C04:humanpk-Cmax-410', 'IB-C05:humansafety-Dizziness-0', 'IB-C06:max', 'IB-C09:potassium', 'IB-C10:Syncope', 'IB-C11:Hypoglycaemia']

/** GLYDE-3 citing Glyvantra edition 4, with the IB's risks in 2.2.1. */
export function glydeForIb(): ProtocolData {
  const d = EXAMPLES['GLV-12-301'].data()
  d.narrative['2.2.1'] = 'Identified risks of GLV-12 from GLV-12-201 and the nonclinical programme: dizziness and syncope from an orthostatic fall in blood pressure, and hypoglycaemia, mainly at 10 mg or more. Mitigations: sitting and standing blood pressure at every visit (P05), fasting glucose (P08), exclusion of other glucose-lowering drugs (EX02), and education on recognising hypoglycaemia (P09).'
  d.narrative['9.2'] = `${d.narrative['9.2'] ?? ''} The reference safety information is section 7 of the Glyvantra Investigator's Brochure, edition 4.`.trim()
  return d
}
export function m19Start(newProject: (name: string, d: ProtocolData, s: Project['source'], phase?: string) => Project): Project {
  const p = newProject('M19: check the Glyvantra IB against the data', glydeForIb(), 'mission', 'Phase 3')
  p.ib = m19Ib()
  return p
}
