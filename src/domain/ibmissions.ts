// Investigator's Brochure missions (M16 onward) and lessons. They sit apart from M1 to M15 and the
// Protocol Builder lessons, so the Protocol Builder certificate stays as it was; they count for
// the separate "Investigator's Brochure writer" badge (Phase IB-E).
import type { Project, ProtocolData } from './types'
import { emptyData, PRODUCTS, EXAMPLES } from './examples'
import { ibFindings, ibFromLibrary, IB_SECTIONS, hrpIb, type Ib } from './ib'
import { consistencyFindings } from './consistency'
import { M19_PLANTED } from './glyvantra'
import { versionFindings, classifyRsiChange, previous } from './ibversions'
import { M20_AWARE } from './ostrevia4'
import { citedEdition } from './ib'
import { grade as gradeChange, last } from './amend'
import { rsiFindings, expectedness, type SafetyCase, type Region, type Verdict } from './rsi'
import { ibDocFindings, ibMargins, startingDose, TOX_HEADINGS, renderText } from './ibdoc'
import type { Lesson } from './learn'
import { findings } from './rules'

const line = (label: string, ok: boolean | number, of: number) => ({ label, got: typeof ok === 'number' ? Math.round(ok * of) : ok ? of : 0, of })

/**
 * TLV-207-101: the first-in-human single ascending dose study of tirelovant, written in full so the
 * protocol checks are clean, except for what M16 is about: the sponsor's first draft starts at
 * 50 mg, above the maximum recommended starting dose the nonclinical records support.
 */
export function fihData(): ProtocolData {
  const d = emptyData()
  d.title = { ...d.title, 'Full Title': 'TLV-207-101: a randomised, double-blind, placebo-controlled, phase 1 single ascending dose study of the safety, tolerability and pharmacokinetics of oral tirelovant in healthy adults', 'Short Title': 'First-in-human single ascending dose study of tirelovant',
    'Sponsor Protocol Identifier': 'TLV-207-101', 'Version Number': '1.0', 'Version Date': '2026-11-20', 'Trial Phase': 'Phase 1',
    "Sponsor's Investigational Product Code(s)": 'TLV-207', 'Investigational Product Name(s)': 'tirelovant', 'Sponsor Name and Address': 'Marlow Fen Therapeutics (fictional), Cambridge, United Kingdom', 'Sponsor Approval': '2026-11-20', 'Sponsor Signatory': 'Dr Rowan Pell (fictional), Medical Director' }
  d.design = { 'Intervention Model': 'Sequential', 'Population Type': 'Without Disease', 'Population Diagnosis or Condition': 'Healthy participants', 'Population Age (Minimum and Maximum)': '18 to 55', 'Units of Age': 'Years',
    'Control Type': 'Placebo', 'Control Description': 'Matching placebo capsules: 2 of the 8 participants in each cohort', 'Intervention Assignment Method': 'Randomisation',
    'Randomisation Type': 'Within each cohort, 6:2 to tirelovant or placebo; two sentinel participants (1:1) are dosed at least 24 hours before the other six.', 'Stratification Indicator': 'No',
    'Site Distribution': 'One phase 1 clinical unit', 'Site Geographic Scope': 'United Kingdom', 'Master Protocol Indicator': 'No', 'Drug/Device Combination Product Indicator': 'No', 'Adaptive Trial Design Indicator': 'No',
    'Number of Arms': '4', 'Trial Blind Schema': 'Double Blind', 'Blinded Roles': 'Participant, investigator, site staff and sponsor study team (the pharmacist who prepares the doses is unblinded)',
    'Target/Maximum Number of Participants': '32', 'Number of Participants Randomly Assigned': '32', 'Independent Committees': 'None', 'Other Committees': 'Safety review committee (investigator and sponsor) for each dose escalation decision' }
  d.facts = { ...d.facts, participants: 32, perArm: 8, dropoutPct: 0, treatmentWeeks: 0, followUpWeeks: 1, participationWeeks: 5, ageMin: 18, ageMax: 55, assumption: { kind: 'descriptive' } }
  const doses = [50, 100, 200, 300]
  d.arms = doses.map((x, i) => ({ id: `ARM${i + 1}`, name: `Cohort ${i + 1}`, type: 'Investigational' as const, intervention: `Tirelovant ${x} mg or placebo (6:2), single oral dose`, ratio: 1 }))
  d.interventions = [...doses.map((x, i) => ({ id: `INT${i + 1}`, name: `Tirelovant ${x} mg (cohort ${i + 1})`, role: 'Investigational' as const, dose: `${x} mg`, doseValue: x, doseUnit: 'mg', route: 'Oral', frequency: 'Single dose', durationWeeks: 0, form: 'Capsule' })),
    { id: 'INT5', name: 'Placebo', role: 'Placebo' as const, dose: 'matching capsules', doseValue: 0, doseUnit: 'mg', route: 'Oral', frequency: 'Single dose', durationWeeks: 0, form: 'Capsule' }]
  d.visits = [
    { id: 'SCR', name: 'Screening', day: -14, lo: -28, hi: -2, epoch: 'Screening', type: 'On site' },
    { id: 'DM1', name: 'Day -1 (admission)', day: -1, lo: -1, hi: -1, epoch: 'Treatment', type: 'On site' },
    { id: 'D1', name: 'Day 1 (dosing)', day: 1, lo: 1, hi: 1, epoch: 'Treatment', type: 'On site' },
    { id: 'D2', name: 'Day 2', day: 2, lo: 2, hi: 2, epoch: 'Treatment', type: 'On site' },
    { id: 'D3', name: 'Day 3 (discharge)', day: 3, lo: 3, hi: 3, epoch: 'Treatment', type: 'On site' },
    { id: 'FU', name: 'Follow-up (Day 8)', day: 8, lo: 7, hi: 10, epoch: 'Follow-up', type: 'On site' },
  ]
  const P = (id: string, name: string, section: string, concept: string, form: string, visits: string[] | 'continuous', purpose: ('endpoint' | 'safety' | 'eligibility' | 'conduct')[], extra: Record<string, unknown> = {}) => ({ id, name, section, concept, form, visits, purpose, ...extra })
  d.procedures = [
    P('P01', 'Informed consent', '11.3', 'Informed Consent Obtained', 'IC', ['SCR'], ['conduct']),
    P('P02', 'Demographics', '8.2', 'Demographics', 'DM', ['SCR'], ['conduct']),
    P('P03', 'Eligibility criteria', '5.2, 5.3', 'Eligibility Criteria Not Met', 'IE', ['SCR', 'DM1'], ['conduct']),
    P('P04', 'Medical history', '8.2', 'Medical History', 'MH', ['SCR'], ['conduct']),
    P('P05', 'Physical examination, height and weight', '8.4', 'Physical Examination', 'PE', ['SCR', 'DM1', 'D3', 'FU'], ['safety']),
    P('P06', 'Vital signs', '8.4', 'Vital Signs', 'VS', ['SCR', 'DM1', 'D1', 'D2', 'D3', 'FU'], ['safety', 'endpoint']),
    P('P07', '12-lead ECG', '8.4', 'Electrocardiogram', 'EG', ['SCR', 'D1', 'D2', 'FU'], ['safety', 'endpoint']),
    P('P08', 'Haematology and chemistry, including liver tests and neutrophil count', '8.4', 'Laboratory Test Results', 'LB', ['SCR', 'DM1', 'D2', 'D3', 'FU'], ['safety', 'endpoint']),
    P('P09', 'Serology (hepatitis B, hepatitis C, HIV)', '8.2', 'Laboratory Test Results', 'LB', ['SCR'], ['eligibility']),
    P('P10', 'Urine drug and alcohol screen', '8.2', 'Laboratory Test Results', 'LB', ['SCR', 'DM1'], ['eligibility']),
    P('P11', 'Pregnancy test and FSH (women)', '8.4', 'Pregnancy Test', 'LB', ['SCR', 'DM1'], ['safety', 'eligibility'], { footnote: 'a: serum β-hCG and FSH at screening; urine β-hCG on Day -1.' }),
    P('P12', 'Randomisation and dosing', '6.7', 'Exposure', 'EX', ['D1'], ['conduct']),
    P('P13', 'Pharmacokinetic blood sampling', '8.5', 'Pharmacokinetic Sampling', 'PC', ['D1', 'D2', 'D3'], ['endpoint'], { footnote: 'b: before the dose and 0.5, 1, 2, 3, 4, 6, 8, 12, 24 and 48 hours after it.' }),
    P('P14', 'Adverse events', '9.2', 'Adverse Event', 'AE', 'continuous', ['safety', 'endpoint'], { from: 'SCR' }),
    P('P15', 'Prior and concomitant medications', '6.10', 'Concomitant Medication', 'CM', 'continuous', ['conduct'], { from: 'SCR' }),
  ] as ProtocolData['procedures']
  d.objectives = [
    { id: 'OBJ1', level: 'Primary', kind: 'Safety', text: 'To assess the safety and tolerability of single ascending oral doses of tirelovant in healthy adults', endpointIds: ['END1', 'END2'] },
    { id: 'OBJ2', level: 'Secondary', kind: 'Pharmacokinetic', text: 'To characterise the pharmacokinetics of tirelovant after a single oral dose', endpointIds: ['END3'] },
  ]
  d.endpoints = [
    { id: 'END1', level: 'Primary', text: 'Participants with treatment-emergent adverse events from dosing to Day 8', variableType: 'binary', procedureIds: ['P14'], visitIds: ['FU'], purpose: 'Safety' },
    { id: 'END2', level: 'Primary', text: 'Change from baseline to Day 8 in vital signs, ECG intervals and laboratory values', variableType: 'continuous', procedureIds: ['P06', 'P07', 'P08'], visitIds: ['FU'], purpose: 'Safety' },
    { id: 'END3', level: 'Secondary', text: 'Cmax, Tmax, AUC0-inf and terminal half-life of tirelovant', variableType: 'continuous', procedureIds: ['P13'], visitIds: ['D1', 'D2', 'D3'], purpose: 'Pharmacokinetic' },
  ] as ProtocolData['endpoints']
  d.estimands = [{ id: 'EST1', objectiveId: 'OBJ1', endpointId: 'END1', population: 'Healthy adults aged 18 to 55', analysisSetId: 'SAF', treatment: 'A single oral dose of tirelovant at each dose level, compared with pooled placebo',
    intercurrentEvents: [{ id: 'EST1-IE1', name: 'Vomiting within 4 hours of dosing', strategy: 'Treatment policy', description: 'Adverse events are counted whatever the dose absorbed.' }],
    summary: 'Descriptive', estimator: 'Counts and percentages by dose level and for pooled placebo; no hypothesis testing.', missing: 'Participants who leave early contribute the events seen until they leave.', sensitivity: 'None.' }]
  d.analysisSets = [{ id: 'SAF', name: 'Safety set', text: 'All randomised participants who took the dose, analysed as treated.' }, { id: 'PKS', name: 'Pharmacokinetic set', text: 'Participants in the safety set who took tirelovant and have enough concentrations to estimate at least one parameter.' }]
  d.criteria = [
    { code: 'IN01', category: 'Inclusion', text: 'Aged 18 to 55 years when consent is signed', procedureIds: ['P02'] },
    { code: 'IN02', category: 'Inclusion', text: 'Body mass index 18.0 to 30.0 kg/m² and weight at least 50 kg', procedureIds: ['P05'] },
    { code: 'IN03', category: 'Inclusion', text: 'Healthy, as judged by medical history, physical examination, vital signs, ECG and laboratory tests at screening', procedureIds: ['P04', 'P05', 'P06', 'P07', 'P08'] },
    { code: 'IN04', category: 'Inclusion', text: 'Women of non-childbearing potential (postmenopausal, confirmed by FSH, or surgically sterile); men agree to use a condom until 90 days after the dose', procedureIds: ['P11'] },
    { code: 'EX01', category: 'Exclusion', text: 'Positive test for hepatitis B surface antigen, hepatitis C antibody or HIV', procedureIds: ['P09'] },
    { code: 'EX02', category: 'Exclusion', text: 'ALT or AST above the upper limit of normal, or neutrophil count below 1.5 × 10⁹/L, at screening', procedureIds: ['P08'] },
    { code: 'EX03', category: 'Exclusion', text: 'Positive drug or alcohol test at screening or on Day -1', procedureIds: ['P10'] },
    { code: 'EX04', category: 'Exclusion', text: 'QTcF above 450 ms in men or 470 ms in women at screening', procedureIds: ['P07'] },
    { code: 'EX05', category: 'Exclusion', text: 'Any prescription or non-prescription medicine within 14 days before the dose, other than paracetamol up to 2 g a day', procedureIds: ['P15'] },
  ]
  d.aeFrom = 'consent'; d.aeTo = 'FU'
  const N = (num: string, text: string) => { d.narrative[num] = text }
  N('2.1', 'Tirelovant (TLV-207) is a new oral inhibitor of the PFS4 inflammasome sensor (a fictional target) intended to prevent gout flares in people starting urate-lowering therapy. This is the first study in humans: it gives single doses to healthy adults to learn how well they are tolerated and how the body handles the drug, so later studies can choose their doses.')
  N('2.2.1', 'There are no human data yet. In the nonclinical studies, rats given 150 mg/kg/day for 4 weeks had minimal hepatocellular hypertrophy and mild ALT increases, and dogs given 30 mg/kg/day had vomiting, lower weight gain and lower neutrophil counts; all reversed. Mitigations: two sentinel participants dosed 24 hours before each cohort; liver tests and neutrophil counts before and after the dose (1.3); exclusion of people with abnormal liver tests or neutrophils (EX02); escalation only after the safety review committee reviews each cohort (4.3).')
  N('2.2.2', 'Healthy participants receive no therapeutic benefit. The study gives the safety and pharmacokinetic data needed to study tirelovant in people with gout.')
  N('2.2.3', 'The risks are limited by single dosing, a starting dose chosen from the nonclinical safety margins, sentinel dosing, close monitoring in the unit and stopping rules; they are acceptable for the knowledge gained.')
  N('4.1', 'A single-centre, randomised, double-blind, placebo-controlled, sequential-cohort single ascending dose study. Four cohorts of 8 participants each receive one oral dose of tirelovant (6) or placebo (2). Participants stay in the unit from Day -1 to Day 3 and return on Day 8.')
  N('4.2.1', 'The primary objective is safety, described rather than tested: the estimand counts participants with adverse events by dose, whatever happened after the dose.')
  N('4.2.2', 'Sequential cohorts let each dose be reviewed before a higher one is given, which is standard for a first-in-human study.')
  N('4.2.3', 'Placebo within each cohort keeps the study blind and separates drug effects from the background rate of events in a residential unit.')
  N('4.2.4', 'Eight days of follow-up covers more than five half-lives predicted from the animal data; the last visit checks that any change has resolved.')
  N('4.3', 'Dosing in a cohort stops, and escalation is not allowed, if one participant on tirelovant has a serious adverse reaction, or two have a severe adverse event of the same kind, or two have ALT above 3 × ULN or a neutrophil count below 1.0 × 10⁹/L. The safety review committee decides each escalation from the blinded data to Day 3.')
  N('4.4', 'The trial starts when the first participant signs consent and ends at the last participant\'s Day 8 visit.')
  N('4.5', 'None: tirelovant is not a treatment for healthy participants.')
  N('5.1', 'Healthy men, and women of non-childbearing potential, aged 18 to 55. Healthy participants allow the drug\'s own effects to be seen without the effects of disease or other medicines.')
  N('5.4', '5.4.1 Women must be of non-childbearing potential: postmenopausal (12 months without menses, confirmed by FSH) or surgically sterile. 5.4.2 Men with a partner of childbearing potential use a condom from the dose until 90 days after it.')
  N('5.6', 'A participant who fails screening may be rescreened once, after discussion with the sponsor\'s medical monitor.')
  N('6.1', 'Tirelovant capsules of 10, 50 and 100 mg and matching placebo capsules, taken by mouth with 240 mL of water after an overnight fast. Each cohort receives one dose level.')
  N('6.2', 'The starting dose of 50 mg and the escalation to 300 mg are based on the nonclinical studies in the Investigator\'s Brochure.')
  N('6.3', 'The dose is taken in the unit under supervision, after a 10-hour fast; food is allowed 4 hours later.')
  N('6.5', 'There is no antidote. An overdose is treated symptomatically, with monitoring of liver tests and the neutrophil count.')
  N('6.6', 'Capsules are stored below 25 °C in the pharmacy; the unblinded pharmacist prepares each dose from the randomisation list and records every capsule dispensed.')
  N('6.7', 'Within each cohort, participants are randomised 6:2 to tirelovant or placebo from a list prepared by an independent statistician; the first two (sentinels) are randomised 1:1. Capsules look identical.')
  N('6.8', 'Dosing is supervised and the mouth is checked afterwards.')
  N('6.10', 'No other medicines from 14 days before the dose to Day 8, except paracetamol up to 2 g a day; any medicine taken is recorded.')
  N('7.1', 'With a single dose there is no discontinuation of treatment; a participant who vomits after the dose is not redosed.')
  N('7.2', 'Participants may withdraw at any time; those who withdraw after dosing are asked to attend the follow-up visit.')
  N('7.3', 'The unit telephones a participant who misses the Day 8 visit at least three times and writes once before recording them as lost to follow-up.')
  N('8.1', 'The schedule of activities (1.3) gives the timing of every assessment; on Day 1 safety assessments come before pharmacokinetic samples when they fall at the same time.')
  N('8.2', 'At screening: demographics, medical history, serology, drug and alcohol screen and the tests that confirm eligibility.')
  N('8.3', 'None: the study has no efficacy assessments.')
  N('8.4', 'Physical examination, vital signs, 12-lead ECGs, haematology and chemistry (including liver tests and the neutrophil count), and pregnancy tests and FSH in women, as in 1.3.')
  N('9.1', 'Adverse events, serious adverse events and adverse reactions are defined as in ICH E2A; a treatment-emergent adverse event starts or worsens after the dose.')
  N('9.2', 'Adverse events are collected from the signing of informed consent to the Day 8 visit. The investigator reports a serious adverse event to the sponsor within 24 hours of becoming aware of it. The reference safety information is section 7 of the tirelovant Investigator\'s Brochure, edition 1.')
  N('9.3', 'A pregnancy in a participant\'s partner is reported within 24 hours and followed to its outcome, with the partner\'s consent.')
  N('10.1', 'All analyses are descriptive; no hypotheses are tested.')
  N('10.3', 'Demographics and baseline characteristics are summarised by dose level and for pooled placebo.')
  N('10.4', 'Treatment-emergent adverse events are counted by dose level and pooled placebo, by system organ class and preferred term, severity and relationship.')
  N('10.5', 'Pharmacokinetic parameters are estimated by non-compartmental analysis in the pharmacokinetic set and summarised by dose level; dose proportionality of Cmax and AUC is explored with a power model.')
  N('12.1', 'Haematology: haemoglobin, white cell count with differential (including neutrophils), platelets. Chemistry: ALT, AST, alkaline phosphatase, bilirubin, creatinine, urea, electrolytes, glucose, uric acid. Serology at screening. Serum β-hCG and FSH at screening and urine β-hCG on Day -1 in women.')
  N('10.7', 'Vital signs, ECG intervals and laboratory values are summarised by time point with changes from baseline; values outside the reference ranges are listed.')
  N('11.1', 'The study follows ICH E6(R3), the Declaration of Helsinki and the applicable law; the protocol is approved by an ethics committee and the regulator before it starts.')
  N('11.2', 'The sponsor monitors the study; the investigator is responsible for its conduct at the unit.')
  N('11.3', 'The investigator or a delegate explains the study and the participant signs the consent form before any study procedure.')
  N('11.4', 'A safety review committee (the investigator, the sponsor\'s medical monitor and a pharmacokineticist) reviews the blinded safety data of each cohort to Day 3 and decides whether to escalate, repeat or stop.')
  N('11.5', 'The sponsor holds clinical trial insurance covering participants.')
  N('11.6', 'Critical-to-quality factors are the safety of each cohort before escalation and the accuracy of dosing; the monitoring plan checks dosing records and escalation decisions at every cohort.')
  N('11.7', 'Data are entered in a validated electronic data capture system with an audit trail.')
  N('11.8', 'Participants are identified by number only; personal data are processed under the applicable data protection law.')
  N('11.9', 'Source records are the unit\'s medical records and the ECG and laboratory printouts.')
  N('11.10', 'Deviations are recorded and those affecting safety or the escalation decisions are reported to the sponsor within 24 hours.')
  N('11.11', 'The sponsor or the investigator may close the unit early for safety or conduct reasons, informing the ethics committee and the regulator.')
  N('11.12', 'Results are posted in the trial register within 12 months of the end of the trial and a lay summary is published.')
  N('13', 'AUC: area under the concentration-time curve. Cmax: maximum concentration. FSH: follicle-stimulating hormone. MRSD: maximum recommended starting dose. NOAEL: no observed adverse effect level. QTcF: QT interval corrected by Fridericia\'s formula.')
  N('14', 'Investigator\'s Brochure for tirelovant (fictional), edition 1. ICH M3(R2). FDA guidance on estimating the maximum safe starting dose in initial clinical trials (2005). EMA guideline on strategies to identify and mitigate risks for first-in-human and early clinical trials (2017).')
  d.statements = { IB: 'Investigator\'s Brochure for tirelovant, edition 1.', '10.11': '32 participants: 4 cohorts of 8 (6 on tirelovant and 2 on placebo in each). The size is not based on a formal calculation, as is usual in a first-in-human study; with 6 participants on each dose, an adverse effect that affects 30% of people is seen at least once with 88% probability.' }
  d.narrative['10.11'] = d.statements['10.11']
  d.narrative['10.2'] = 'Safety set: all randomised participants who took the dose, analysed as treated. Pharmacokinetic set: participants who took tirelovant and have enough concentrations to estimate a parameter.'
  return structuredClone(d)
}

export { m19Start } from './glyvantra'
export { m18Start, m20Start, m21Start } from './ostrevia4'
const m20Rsi = () => hrpIb().rsi.map((t) => [t.term, t.frequency])
export function m17Start(newProject: (name: string, d: ProtocolData, s: Project['source'], phase?: string) => Project): Project {
  const p = newProject('M17: fix the Ostrevia RSI', EXAMPLES['HRP-301'].data(), 'mission', 'Phase 3')
  p.ib = m17Ib()
  return p
}

export function m16Start(newProject: (name: string, d: ProtocolData, s: Project['source'], phase?: string) => Project): Project {
  const p = newProject('M16: the tirelovant first-in-human IB', fihData(), 'mission', 'Phase 1')
  const pr = PRODUCTS.find((x) => x.id === 'tirelovant')!
  p.ib = ibFromLibrary(pr, { productId: pr.id, edition: 1, date: '', sections: {}, rsi: [], maxHumanDose: { value: 0, unit: 'mg', text: '' } })
  return p
}

/** Ostrevia's RSI with ten planted problems, each one a finding an inspector has reported. */
export function m17Ib(): Ib {
  const ib = hrpIb()
  const t = ib.adr![0]
  t.rows.push({ soc: 'Infections and infestations', pt: 'Herpes zoster', n: [0, 1, 1, 2] }, { soc: 'Blood and lymphatic system disorders', pt: 'Neutrophil count decreased', n: [0, 1, 1, 2] },
    { soc: 'Infections and infestations', pt: 'Pneumonia', n: [0, 1, 1, 1] }, { soc: 'Immune system disorders', pt: 'Angioedema', n: [0, 0, 1, 0] })
  const S = (pt: string, arm: string, related = true, severity = 'SEVERE', day = 40) => ({ pt, arm, related, severity, day })
  t.sae = [S('Alanine aminotransferase increased', 'Lumiravostat 10 mg', true, 'MODERATE', 29), S('Alanine aminotransferase increased', 'Lumiravostat 25 mg', true, 'SEVERE', 57),
    S('Herpes zoster', 'Lumiravostat 10 mg', true, 'SEVERE', 64), S('Herpes zoster', 'Lumiravostat 25 mg', true, 'SEVERE', 38),
    S('Neutrophil count decreased', 'Lumiravostat 25 mg', true, 'SEVERE', 22), S('Neutrophil count decreased', 'Lumiravostat 25 mg', true, 'SEVERE', 50),
    S('Pneumonia', 'Lumiravostat 5 mg', true, 'SEVERE', 71), S('Pneumonia', 'Lumiravostat 10 mg', true, 'SEVERE', 33), S('Pneumonia', 'Lumiravostat 25 mg', true, 'SEVERE', 45),
    S('Angioedema', 'Lumiravostat 10 mg', true, 'MODERATE', 2), S('Wrist fracture', 'Placebo', false, 'MODERATE', 30)]
  t.adr = ['Upper respiratory tract infection', 'Alanine aminotransferase increased', 'Herpes zoster', 'Neutrophil count decreased', 'Pneumonia', 'Angioedema']
  const R = (term: string, soc: string, frequency: string, x: Partial<Ib['rsi'][number]> = {}) => ({ term, soc, frequency, aka: [], exposed: 180, source: 'HRP-201, data cut 2025-09-30', ...x })
  ib.rsi = [
    R('Upper respiratory tract infection', 'Infections and infestations', 'Very common (12%)'),
    R('Alanine aminotransferase increased', 'Investigations', 'Uncommon (0.5%)', { seriousCases: 2, aka: ['ALT increased'] }),
    R('Angioedema', 'Immune system disorders', 'Uncommon (1 of 180)', { seriousCases: 1 }),
    R('Hepatic failure', 'Hepatobiliary disorders', 'Uncommon (2 of 180)', { seriousCases: 2, note: 'including 1 fatal case' }),
    R('Herpes zoster', 'Infections and infestations', 'Unknown', { seriousCases: 2, added: true }),
    R('Infections', 'Infections and infestations', 'Common', { seriousCases: 3 }),
    R('Neutropenia', 'Blood and lymphatic system disorders', 'Common (4 of 180)', { seriousCases: 2 }),
    R('Neutrophil count decreased', 'Blood and lymphatic system disorders', 'Common (4 of 180)', { seriousCases: 2 }),
    R('Pancreatitis', 'Gastrointestinal disorders', 'Uncommon'),
  ]
  ib.sections.rsiIntro += ' Headache is also expected in some participants.'
  return ib
}
export const M17_PLANTED = ['IB-R01:Upper respiratory tract infection', 'IB-R08:Alanine aminotransferase increased', 'IB-R02:Angioedema', 'IB-R03:Hepatic failure', 'IB-R04:Herpes zoster', 'IB-R09:Herpes zoster', 'IB-R05:Infections', 'IB-R06:Neutropenia|Neutrophil count decreased', 'IB-R07:Pancreatitis', 'IB-R10:Headache']

export const IB_MISSION_DEFS = [
  { id: 'M16', title: 'Write a first-in-human Investigator’s Brochure', core: false, pass: 70, expert: 100,
    brief: 'Marlow Fen (fictional) will soon give tirelovant, a new oral inflammasome inhibitor, to people for the first time in TLV-207-101, a single ascending dose study in healthy adults. The IB has the product properties and pharmacology from the Drug Development Simulator\'s records and nothing else. Write it from the nonclinical records, check the exposure margins, and make sure the starting dose in the protocol is one the IB supports.',
    steps: ['Investigator’s brochure: fill the title page (release date and data cut-off) and read the nonclinical records and the margins table.', 'Write the summary, the introduction, 4.3 and its headings (single dose, repeated dose, genotoxicity, reproductive toxicity), citing at least one exposure margin as a number from the table or as a linked number.', 'Sections 5.1 and 5.2: say plainly that tirelovant has not yet been given to humans. Section 7: say that no serious adverse reactions are considered expected.', 'In section 6 of the IB, justify the starting dose from the maximum recommended starting dose. If the protocol starts above it, lower cohort 1 in the protocol (the intervention in 6.1 and the arm), and update 6.2, then submit.'] },
  { id: 'M17', title: 'Fix a reference safety information table with ten errors', core: false, pass: 70, expert: 100,
    brief: 'A colleague drafted the RSI for an Ostrevia edition from the HRP-201 data. It has ten problems of the kinds inspectors keep finding: a non-serious term, a single case, a fatal reaction listed as expected, an "unknown" frequency, a vague term, a synonym pair, a term with no data behind it, a wrong frequency category, a new term without a benefit-risk statement, and an expected reaction named outside the table. Fix each one without breaking what is right.',
    steps: ['Investigator’s brochure, RSI tab: read the candidate finder. It shows which terms the HRP-201 data support and why the others do not.', 'Fix the table: remove what does not qualify, give every row a preferred term and the frequency the data give, and keep one term per phenomenon.', 'Keep the reactions that do qualify (raised ALT and herpes zoster among them), and write the benefit-risk statement a new term needs (section 6 or 7).', 'Take any expected reaction out of the section 7 text unless it is in the table, then submit.'] },
  { id: 'M18', title: 'The annual update of the Investigator’s Brochure', core: false, pass: 70, expert: 100,
    brief: 'Ostrevia’s DSUR follows its international birth date (14 March 2023; its development international birth date is 4 May 2018), so the third reporting year ended at the data lock point of 13 March 2026, the annual safety report went in by 12 May 2026, and the IB’s yearly review is still outstanding. The first cohorts of VERDANT-1 and VERDANT-2 and the 52-week cut of HRP-303 are in, with four serious deep vein thromboses. Release edition 4: update the IB, decide the RSI, write the summary of changes, classify the change for each region, amend VERDANT-1 to cite the new edition, and send it out.',
    steps: ['Investigator’s brochure, Versions tab: start edition 4 and set its data cut-off (31 August 2026).', 'RSI tab: use the candidate finder on the new data. Decide what goes in and what comes out (edition 3’s non-serious term should go), with the frequencies the pooled data give and a benefit-risk statement for anything new.', 'Update the summary, 5.2 and 6, then write the summary of changes with a reason for each; release the edition and send it to the VERDANT-1 investigators and ethics committee.', 'Versions and amendments: amend VERDANT-1 to cite edition 4 and name any new risk in 2.2.1, and classify the change for the US, the EU and India; then submit.'] },
  { id: 'M19', title: 'Check an Investigator’s Brochure against its data', core: false, pass: 70, expert: 100,
    brief: 'Glyvantra’s IB edition 4 goes out with GLYDE-3 (GLV-12-301). Before it does, check it against its sources: the nonclinical study records, the human pharmacokinetics, the adverse event tables of GLV-12-201 and GLV-12-301, and the protocol that will use it. Nine statements disagree with the data. Find each one and correct whichever side is wrong.',
    steps: ['Investigator’s brochure, Checks tab: read the consistency findings (IB-C01 to IB-C11), then open the Nonclinical and Clinical data tabs to see the sources.', 'Correct the toxicology (NOAELs, study durations, exposure margins) and the human pharmacokinetics from the records.', 'Correct the adverse reaction percentages and the highest dose given to humans from the study tables.', 'Make the guidance name and manage every expected reaction, and make the IB and the protocol agree on safety monitoring, then submit.'] },
  { id: 'M20', title: 'Urgent safety information between editions', core: false, pass: 70, expert: 100,
    brief: 'On 20 November 2026 the sponsor learns of hepatitis B reactivation with hepatitis in a VERDANT-1 participant who was anti-HBc positive with undetectable HBV DNA at screening. Hepatitis B reactivation is a potential risk of the class, not an expected reaction. Monitoring must tighten now, in every lumiravostat trial, without waiting for edition 4. Write the addendum and route it.',
    steps: ['Investigator’s brochure, Versions tab: add an addendum dated when you release it, with the date the sponsor became aware (20 November 2026).', 'Decide its urgency and write the new text of the section it changes (the guidance for the investigator), with the reason. Leave the RSI alone.', 'Notify the urgent safety measure within 7 days, list every lumiravostat trial (HRP-301, HRP-302, HRP-303) and send the Dear Investigator Letter.', 'Distribute the addendum to an investigator and an ethics committee, then submit.'] },
  { id: 'M21', title: 'The SmPC instead of an IB?', core: false, pass: 70, expert: 100,
    brief: 'Ostrevia is now authorised for adults. A paediatric dermatologist plans LUMI-TEEN, an investigator-initiated study in adolescents aged 12 to 17, and the draft cites “the Ostrevia SmPC” for expectedness. Decide whether the SmPC can replace the IB here, and make the protocol cite the right document and version.',
    steps: ['Investigator’s brochure, Versions tab: read the authorised-product panel (the SmPC’s indication and population against the trial’s).', 'Choose what the trial relies on: the SmPC, or an IB for the new use.', 'Correct 9.2 of the protocol to cite that document and its version, and give the rationale for studying adolescents in 5.1.', 'Check that no IB-V06 finding is left, then submit.'] },
]

/** The score of an IB mission, or null when the mission is not one of these. */
export function gradeIbMission(p: Project, d: ProtocolData) {
  const id = p.mission?.id
  if ((id === 'M18' || id === 'M20' || id === 'M21') && !p.ib) return [line('The IB exists', false, 100)]
  if (id === 'M18') {
    const ib = p.ib!, vf = versionFindings(ib, d), rf = rsiFindings(ib, d), bf = ibFindings(p)
    const has = (t: string) => ib.rsi.some((r) => r.term.toLowerCase() === t.toLowerCase())
    const am = last(p).amendment, ch = am?.changes.find((c) => c.category === 'rsi-change')
    const classified = !!ch && gradeChange(ch, p.phase).every((g) => g.ok || g.justified)
    const ed4 = ib.edition === 4 && !!ib.date && ib.front?.editionReplaced === 3 && !!ib.front?.dataCutoff
    return [
      line('Edition 4 started, released, replacing edition 3, with its data cut-off', ed4, 10),
      line('Upper respiratory tract infection out of the RSI (not serious)', ed4 && !has('Upper respiratory tract infection'), 10),
      line('Deep vein thrombosis in the RSI (four serious related cases)', ed4 && has('Deep vein thrombosis'), 10),
      line('Raised ALT kept; herpes zoster (one serious case) not added', ed4 && has('Alanine aminotransferase increased') && !has('Herpes zoster'), 5),
      line('No RSI finding: frequencies from the pooled data and a benefit-risk statement', ed4 && rf.length === 0, 10),
      line('Summary of changes complete, with reasons (IB-V02)', ed4 && !vf.some((f) => f.rule === 'IB-V02'), 15),
      line('The RSI change classified for the US, the EU and India in the VERDANT-1 amendment', classified, 15),
      line('VERDANT-1 amended: it cites edition 4 and names the new risk (PB-B01, PB-B02)', !!am && citedEdition(d) === 4 && !bf.some((f) => f.rule === 'PB-B01' || f.rule === 'PB-B02'), 15),
      line('Edition 4 sent to an investigator and an ethics committee (IB-V04)', ed4 && !vf.some((f) => f.id === 'IB-V04:ed4'), 10),
    ]
  }
  if (id === 'M20') {
    const ib = p.ib!, a = (ib.addenda ?? [])[0], vf = versionFindings(ib, d)
    const start = JSON.stringify(m20Rsi()), rsiSame = JSON.stringify(ib.rsi.map((t) => [t.term, t.frequency])) === start
    const within = !!a && !!a.usmNotified && a.usmNotified >= M20_AWARE && a.usmNotified <= '2026-11-27'
    const trials = !!a && ['HRP-301', 'HRP-302', 'HRP-303'].every((t) => a.trials.some((x) => x.toUpperCase().includes(t)))
    const sent = !!a && (ib.distribution ?? []).some((x) => x.addendum === a.id && x.role === 'investigator') && (ib.distribution ?? []).some((x) => x.addendum === a.id && x.role === 'ethics committee')
    return [
      line('An addendum, judged urgent', !!a && a.urgency === 'urgent', 15),
      line('It changes the guidance (hepatitis B monitoring), not section 7', !!a && /hepatitis B|HBV/i.test(a.sections.guidance ?? '') && !('rsiIntro' in a.sections), 15),
      line('The RSI is unchanged', rsiSame && ib.edition === 3, 15),
      line('The urgent safety measure notified within 7 days of 20 November 2026', within, 15),
      line('Every lumiravostat trial listed (HRP-301, HRP-302, HRP-303)', trials, 15),
      line('Dear Investigator Letter sent; the addendum sent to an investigator and an ethics committee', !!a && !!a.dilSent && sent, 15),
      line('No addendum or distribution finding (IB-V04, IB-V05)', !!a && !vf.some((f) => f.rule === 'IB-V05' || (f.rule === 'IB-V04' && f.id.includes(a.id))), 10),
    ]
  }
  if (id === 'M21') {
    const ib = p.ib!, vf = versionFindings(ib, d), cf = consistencyFindings(ib, d)
    return [
      line('The trial relies on an IB for the new use (adolescents are outside the licence)', ib.basis === 'ib', 35),
      line(`9.2 cites the IB edition in use (edition ${ib.edition})`, ib.basis === 'ib' && citedEdition(d) === ib.edition, 25),
      line('9.2 no longer names the SmPC as the reference safety information', !/SmPC/i.test(d.narrative['9.2'] ?? ''), 15),
      line('No IB-V06 finding', !vf.some((f) => f.rule === 'IB-V06'), 15),
      line('The rationale for studying adolescents given in 5.1 (IB-C08)', !cf.some((f) => f.id === 'IB-C08:children'), 10),
    ]
  }
  if (id === 'M19') {
    const ib = p.ib
    if (!ib) return [line('The IB exists', false, 100)]
    const cf = consistencyFindings(ib, d), all = [...cf, ...ibDocFindings(ib, d), ...rsiFindings(ib, d), ...ibFindings(p)], ids = new Set(all.map((f) => f.id))
    const LABEL: Record<string, string> = { 'IB-C01': 'NOAEL matches the record', 'IB-C02': 'study duration matches the record', 'IB-C03': 'exposure margin matches the records', 'IB-C04': 'Cmax matches the PK record', 'IB-C05': 'dizziness percentage matches the tables', 'IB-C06': 'highest dose given is right', 'IB-C09': 'IB and protocol agree on potassium monitoring', 'IB-C10': 'syncope named in the guidance', 'IB-C11': 'hypoglycaemia management given' }
    const planted = new Set(M19_PLANTED)
    return [
      ...M19_PLANTED.map((id) => line(`${id.split(':')[0]} ${LABEL[id.split(':')[0]]}`, !ids.has(id), 10)),
      line('Nothing new broken: no other consistency finding, no high finding anywhere, and both expected reactions still in the RSI', all.every((f) => planted.has(f.id) || (f.severity !== 'high' && !f.rule.startsWith('IB-C'))) && ['Hypoglycaemia', 'Syncope'].every((t) => ib.rsi.some((r) => r.term === t)), 10),
    ]
  }
  if (p.mission?.id === 'M17') {
    const ib = p.ib
    if (!ib) return [line('The IB exists', false, 100)]
    const rf = rsiFindings(ib, d), ids = new Set(rf.map((f) => f.id))
    const kept = ['Alanine aminotransferase increased', 'Herpes zoster'].every((t) => ib.rsi.some((r) => r.term.toLowerCase() === t.toLowerCase()))
    const LABEL: Record<string, string> = { 'IB-R01': 'non-serious term removed', 'IB-R02': 'single case removed', 'IB-R03': 'fatal reaction no longer expected', 'IB-R04': 'frequency given', 'IB-R05': 'vague term replaced', 'IB-R06': 'one term per phenomenon', 'IB-R07': 'unsupported term removed', 'IB-R08': 'frequency category corrected', 'IB-R09': 'benefit-risk statement for the new term', 'IB-R10': 'no expected reaction outside the table' }
    return [
      ...M17_PLANTED.map((id) => line(`${id.split(':')[0]} ${LABEL[id.split(':')[0]]} (${id.split(':')[1].replace('|', ' / ')})`, !ids.has(id), 9)),
      line('Nothing new broken: no other RSI finding, and raised ALT and herpes zoster are still in the table', kept && rf.every((f) => M17_PLANTED.includes(f.id)) && !ibFindings(p).some((f) => f.rule === 'PB-B05'), 10),
    ]
  }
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
    line('No high findings in the IB or protocol checks (a changed dose must agree everywhere it appears)', ![...df, ...bf, ...findings(d)].some((f) => f.severity === 'high'), 10),
  ]
}

// ---------- the expectedness drill ----------
/** Ten serious and non-serious cases for VERDANT-1, judged against Ostrevia's RSI in force on each onset date. */
export const DRILL_CASES: (SafetyCase & { id: string; story: string })[] = [
  { id: 'X1', term: 'Alanine aminotransferase increased', serious: true, outcome: 'other', onset: '2026-03-14', beyond: 'none', frequencyAbove: false, story: 'ALT 6 × ULN at Week 8; admitted for investigation; resolved after stopping.' },
  { id: 'X2', term: 'Hepatic failure', serious: true, outcome: 'fatal', onset: '2026-04-02', beyond: 'none', frequencyAbove: false, story: 'Rising ALT and bilirubin from Week 10, then liver failure; the participant died.' },
  { id: 'X3', term: 'Herpes zoster', serious: true, outcome: 'other', onset: '2026-05-20', beyond: 'none', frequencyAbove: false, story: 'Shingles over two dermatomes needing intravenous aciclovir in hospital.' },
  { id: 'X4', term: 'Upper respiratory tract infection', serious: true, outcome: 'other', onset: '2025-12-10', beyond: 'none', frequencyAbove: false, story: 'A severe upper respiratory infection with dehydration; admitted overnight.' },
  { id: 'X5', term: 'Upper respiratory tract infection', serious: true, outcome: 'other', onset: '2026-03-02', beyond: 'none', frequencyAbove: false, story: 'The same picture in another participant, three months later.' },
  { id: 'X6', term: 'Headache', serious: false, outcome: 'other', onset: '2026-02-11', beyond: 'none', frequencyAbove: false, story: 'Mild headache on Day 3, gone by Day 5; no treatment.' },
  { id: 'X7', term: 'Alanine aminotransferase increased', serious: true, outcome: 'other', onset: '2026-06-01', beyond: 'none', frequencyAbove: true, story: 'ALT 5.5 × ULN, admitted; the blinded data review now shows raised ALT in 7% of participants, against "Common (3%)" in the RSI.' },
  { id: 'X8', term: 'Alanine aminotransferase increased', serious: true, outcome: 'life-threatening', onset: '2026-04-18', beyond: 'none', frequencyAbove: false, story: 'ALT 25 × ULN with coagulopathy; intensive care; recovered.' },
  { id: 'X9', term: 'Pneumonia', serious: true, outcome: 'other', onset: '2026-02-25', beyond: 'none', frequencyAbove: false, story: 'Lobar pneumonia treated in hospital.' },
  { id: 'X10', term: 'Alanine aminotransferase increased', serious: true, outcome: 'other', onset: '2025-06-03', beyond: 'none', frequencyAbove: false, story: 'ALT 4 × ULN with admission, in an earlier phase 2 extension, before edition 3.' },
]
export type DrillAnswer = Record<string, Partial<Record<Region, Verdict>>>
export const drillKey = (ib: Ib = hrpIb()) => Object.fromEntries(DRILL_CASES.map((c) => [c.id, Object.fromEntries((['EU', 'US', 'IN'] as Region[]).map((r) => [r, expectedness(ib, c, r)]))]))
export function gradeDrill(a: DrillAnswer, ib: Ib = hrpIb()) {
  const key = drillKey(ib); let right = 0, of = 0
  for (const c of DRILL_CASES) for (const r of ['EU', 'US', 'IN'] as Region[]) { of++; if (a[c.id]?.[r] === key[c.id][r].verdict) right++ }
  return { right, of, score: Math.round((100 * right) / of) }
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
  { id: 'ib2', title: 'IB 2: the reference safety information', sections: [],
    paras: [
      'The reference safety information (RSI) is the list of serious adverse reactions the sponsor considers expected. It exists for one job: deciding whether a serious suspected adverse reaction is unexpected, and so a SUSAR to be reported in an expedited way. ICH E6(R3) names it in A.1.2, and the EU Clinical Trials Regulation Q&A (chapter 7) gives the most detailed rules, which this app applies as the baseline everywhere.',
      'Where: for a product with no marketing authorisation, a clearly separated section of the IB titled "Reference safety information", as a table. For an authorised product used within its authorisation, section 4.8 of the SmPC. The company core data sheet alone is not accepted. The cover letter of an application says where the RSI is.',
      'What qualifies: only serious adverse reactions, meaning serious events the sponsor judges to be caused by the product, usually seen more than once. Non-serious reactions, events not judged related and single cases go in section 5.2 instead. A fatal or life-threatening reaction is never expected for a product with no authorisation, so each such case is reported as a SUSAR. Adding a reaction needs an updated benefit-risk statement. With no expected reactions, the section says so.',
      'How: preferred terms from the current MedDRA version, never vague concepts such as "infections" or "arrhythmia"; one term per phenomenon, with synonyms only for the same thing; and a frequency for each, as a CIOMS category, or as the number of cases over the number exposed when few have been treated. "Unknown" is not a frequency.',
      'Using it: a case is judged against the RSI in force on the date the reaction began, not the newest edition. A new RSI is in force only once it is approved (in the EU, as a substantial modification), and a SUSAR is never downgraded when a later RSI adds its term. A reaction that is listed can still be unexpected if the case is more specific or more severe, or (in the EU) if it now occurs more often than the RSI says. In the US, FDA looks at the IB as a whole and asks whether the event is listed at the specificity or severity seen (21 CFR 312.32(a)); a rise in the rate of a listed reaction is reported separately.',
    ],
    example: 'Ostrevia edition 3 lists upper respiratory tract infection, a non-serious reaction, and raised ALT with two serious cases. The checker flags the first (IB-R01) and keeps the second. A serious infection on 10 December 2025 is expected in the US (edition 3 took effect there on 15 November) but unexpected in the EU, where edition 3’s RSI was approved only on 20 January 2026 and edition 2 did not list it.',
    quiz: [
      { q: 'A serious reaction has been seen once in 180 participants. Does it go in the RSI?', options: ['Usually not: describe it in section 5.2', 'Yes, with the frequency 1 in 180', 'Only if it was fatal'], answer: 0, why: 'A serious reaction seen once usually does not make it expected (Q7.8); it is described elsewhere in the IB.' },
      { q: 'A fatal reaction occurs with a product not yet authorised anywhere. Can it be listed as expected?', options: ['No: it is reported as a SUSAR', 'Yes, if the term is in the RSI', 'Yes, after a second case'], answer: 0, why: 'Fatal or life-threatening reactions are never expected for a product without an EU/EEA or ICH authorisation (Q7.8).' },
      { q: 'Which RSI decides whether a SUSAR occurred?', options: ['The RSI in force when the reaction began', 'The newest edition of the IB', 'The RSI at the time of reporting'], answer: 0, why: 'Use the RSI in force when the reaction occurred; SUSARs are not downgraded after an update (Q7.21).' },
    ] },
  { id: 'ib3', title: 'IB 3: keeping the IB current', sections: [],
    paras: [
      'ICH E6(R3) asks the sponsor to review the IB at least once a year under a written procedure, and to revise it whenever new information matters. The rhythm comes from the development international birth date (DIBD): the date of the first authorisation of a trial anywhere; once the product is authorised, E2F lets the sponsor follow the international birth date instead, so the DSUR and the PBRER share a data lock point. Each reporting year ends at the data lock point; the annual safety report (the DSUR) is due within 60 days, and the IB review follows the same data.',
      'Each edition is a frozen document: its number, the edition it replaces, the release date and the data cut-off on the title page. A new edition comes with a summary of changes, section by section with the reason, and the regulators expect a tracked-changes copy as well.',
      'A change to the RSI is special. In the EU any new term, removed term or frequency moving to another category is a substantial modification, submitted together for every trial that uses the RSI; the old RSI applies until it is approved, and the RSI is changed only once a year, normally with the annual report. Format changes, or new exposure data that keep the frequency category, are not substantial. In the US the IB is not part of the protocol: the revised IB goes to FDA as an information amendment and to every investigator. In India the NDCT Rules are silent, and the app applies E6(R3).',
      'Urgent safety information cannot wait for the next edition. It goes into a dated addendum with a Dear Investigator Letter. If it is urgent or changes the benefit-risk balance, act now as an urgent safety measure, notify within 7 days listing every trial affected, and follow with a substantial modification; if its impact is low, send it with the next substantial modification. The addendum never changes the RSI, and it is folded into the next edition.',
      'Every edition and addendum goes to every investigator and ethics committee, with the date sent and acknowledged. For an authorised product used within its licence, the SmPC (section 4.8 as the EU RSI) can replace the IB; for a new use, such as a new population, an IB for that use is needed, and the protocol cites the exact document and version.',
    ],
    example: 'Ostrevia’s DSUR follows its international birth date, 14 March 2023, so the third data lock point is 13 March 2026 and the annual report was due by 12 May. Edition 4 removes upper respiratory tract infection from the RSI and adds deep vein thrombosis: a substantial modification in the EU, an information amendment in the US. Until the EU approves it, edition 3’s RSI still decides which EU cases are SUSARs.',
    quiz: [
      { q: 'An RSI gains a new term. What is it in the EU?', options: ['A substantial modification', 'A non-substantial modification', 'Nothing until the next DSUR'], answer: 0, why: 'Q7.16: adding or removing a term, or a frequency moving category, is substantial; the old RSI applies until approval.' },
      { q: 'Urgent safety information arrives between editions. What changes?', options: ['Other IB sections, by a dated addendum; not the RSI', 'The RSI, at once', 'Nothing until the next edition'], answer: 0, why: 'The addendum can change any section except the RSI, which is updated once a year (Q7.16; CTCG item 13).' },
      { q: 'An authorised product is studied in a population outside its licence. Can the SmPC replace the IB?', options: ['No: an IB for the new use is needed', 'Yes, always', 'Only in the US'], answer: 0, why: 'E6(R3): an authorised product studied for a new use should have an IB specific to that use.' },
    ] },
]

// ---------- the IB quiz bank: more practice questions for each IB lesson ----------
type Q = Lesson['quiz'][number]
/** Puts the right answer (written first) at a position that varies with the question, so it is not always the first option. */
const rotate = (x: Q): Q => { const n = x.options.length, r = x.q.length % n, right = x.options[x.answer], options = [...x.options.slice(r), ...x.options.slice(0, r)]; return { ...x, options, answer: options.indexOf(right) } }
const q = (text: string, options: string[], why: string): Q => rotate({ q: text, options, answer: 0, why })
for (const l of IB_LESSONS) l.quiz = l.quiz.map(rotate)
export const IB_BANK: Record<string, Q[]> = {
  ib1: [
    q('Which section of the IB comes first after the table of contents?', ['The summary, ideally no more than two pages', 'The introduction', 'The nonclinical studies'], 'E6(R3) A.3: table of contents, summary, introduction, then properties, nonclinical, effects in humans and guidance.'),
    q('A dog NOAEL is 6 mg/kg/day. What is its human equivalent dose for a 60 kg adult (dog Km 20, human Km 37)?', ['About 195 mg', 'About 360 mg', 'About 6 mg'], '6 × 20 / 37 = 3.24 mg/kg; × 60 kg ≈ 195 mg.'),
    q('What does the title page of an E6(R3) IB give that R2 did not ask for?', ['The edition replaced and the data cut-off date', 'The investigator’s signature', 'The sponsor’s auditor'], 'E6(R3) A.2 suggests the edition number, the edition replaced, the release date and the data cut-off date.'),
    q('How is a monoclonal antibody’s human equivalent dose usually scaled?', ['By body weight (mg/kg)', 'By body surface area', 'By plasma volume'], 'FDA 2005: proteins above 100 kDa scale by body weight; small molecules by body surface area.'),
    q('For a biological with agonist activity, which dose usually sets the first-in-human start?', ['The minimal anticipated biological effect level (MABEL)', 'The NOAEL human equivalent dose', 'The highest nonclinical dose'], 'The EMA first-in-human guideline (2017) asks for MABEL where the mode of action carries risk.'),
    q('Which US rule lists what the IB contains?', ['21 CFR 312.23(a)(5)', '21 CFR 312.32', '21 CFR 50.25'], '312.23(a)(5) lists the IB contents; 312.32 is IND safety reporting; 50.25 is informed consent.'),
    q('Which Indian rule sets the IB contents?', ['NDCT Rules 2019, Third Schedule, Table 7', 'Schedule Y of 1945', 'The CDSCO SEC guidance'], 'Table 7 of the Third Schedule of the New Drugs and Clinical Trials Rules 2019.'),
  ],
  ib2: [
    q('Can "infections" be a term in the RSI?', ['No: it is a medical concept; name the specific reactions', 'Yes, if frequent', 'Only for biologicals'], 'Q7.11: vague terms and medical concepts are not used; use preferred terms.'),
    q('Two RSI rows read "neutropenia" and "neutrophil count decreased". What is wrong?', ['Two terms for the same phenomenon', 'Nothing', 'Neutropenia is never serious'], 'Q7.13: one preferred term per phenomenon; the other can be a synonym.'),
    q('The RSI gives a frequency of "unknown". Is that acceptable?', ['No: a frequency is needed, as a category or cases over exposed', 'Yes, early in development', 'Yes, if footnoted'], 'Q7.10: every term has a frequency; with low exposure give the number of cases over the number exposed.'),
    q('Where is the RSI for an authorised product used within its licence in the EU?', ['SmPC section 4.8', 'The company core data sheet', 'The IB summary'], 'Q7.9: SmPC section 4.8; the CCDS alone is not accepted.'),
    q('A listed reaction now occurs twice as often as the RSI states. In the EU, a new case is:', ['Unexpected (a SUSAR if serious and suspected)', 'Expected', 'Not reportable'], 'Q7.12: a frequency above the RSI’s makes a case unexpected.'),
    q('In the US, a listed reaction is more severe than the IB describes. It is:', ['Unexpected under 312.32(a)', 'Expected, because it is listed', 'Reported only in the annual report'], '312.32(a): unexpected if not listed at the specificity or severity observed.'),
    q('With no expected serious reactions yet, what does section 7 do?', ['States that none are considered expected', 'Is left out', 'Lists the nonclinical findings'], 'Q7.15: the section is kept and says so.'),
    q('Who decides that a serious event is a suspected reaction for SUSAR reporting?', ['Either the investigator or the sponsor judging a reasonable possibility', 'Only the sponsor', 'Only the ethics committee'], 'Either opinion of a reasonable causal possibility makes it suspected; the sponsor cannot downgrade the investigator’s assessment.'),
  ],
  ib3: [
    q('The DSUR follows the international birth date, 14 March 2023. When is the third data lock point?', ['13 March 2026', '14 March 2026', '31 December 2026'], 'Each reporting year runs from the birth date the DSUR follows (the DIBD, or the IBD once authorised); the data lock point is the last day of the year.'),
    q('How long after the data lock point is the annual safety report due?', ['60 days', '30 days', '90 days'], 'CTCG Q&A addendum item 6 and ICH E2F: within 60 days of the data lock point.'),
    q('Edition 4 changes an RSI frequency from 3.1% to 3.5%, both "common". In the EU this is:', ['Not a substantial modification for the RSI', 'A substantial modification', 'An urgent safety measure'], 'Q7.16: exposure changes that keep the frequency category are not substantial.'),
    q('An urgent safety measure was taken on 20 November. By when are the regulators notified?', ['27 November (within 7 days)', '5 December (within 15 days)', 'With the next annual report'], 'EU CTR Article 54 and CTCG item 10: within 7 days, followed by a substantial modification.'),
    q('Which goes in the summary of changes for a new edition?', ['Every change by section, with its reason', 'Only RSI changes', 'Only new studies'], 'Every changed section, with the reason, so reviewers can follow it with the tracked-changes copy.'),
    q('Under US rules, how does a revised IB reach FDA and investigators?', ['An information amendment (312.31) and copies to every investigator (312.55)', 'A protocol amendment only', 'The annual report only'], 'The IB is not part of the protocol; 312.55 requires informing investigators.'),
    q('A low-impact safety update arrives mid-year. What is the route?', ['Send it with the next substantial modification, with a Dear Investigator Letter', 'An urgent safety measure', 'Change the RSI at once'], 'CTCG item 13: low impact goes with the next substantial modification.'),
  ],
}
