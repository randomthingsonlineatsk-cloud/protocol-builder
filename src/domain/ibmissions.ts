// Investigator's Brochure missions (M16 onward) and lessons. They sit apart from M1 to M15 and the
// Protocol Builder lessons, so the Protocol Builder certificate stays as it was; they count for
// the separate "Investigator's Brochure writer" badge (Phase IB-E).
import type { Project, ProtocolData } from './types'
import { emptyData, PRODUCTS } from './examples'
import { ibFindings, ibFromLibrary, IB_SECTIONS } from './ib'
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

export function m16Start(newProject: (name: string, d: ProtocolData, s: Project['source'], phase?: string) => Project): Project {
  const p = newProject('M16: the tirelovant first-in-human IB', fihData(), 'mission', 'Phase 1')
  const pr = PRODUCTS.find((x) => x.id === 'tirelovant')!
  p.ib = ibFromLibrary(pr, { productId: pr.id, edition: 1, date: '', sections: {}, rsi: [], maxHumanDose: { value: 0, unit: 'mg', text: '' } })
  return p
}

export const IB_MISSION_DEFS = [
  { id: 'M16', title: 'Write a first-in-human Investigator’s Brochure', core: false, pass: 70, expert: 100,
    brief: 'Marlow Fen (fictional) will soon give tirelovant, a new oral inflammasome inhibitor, to people for the first time in TLV-207-101, a single ascending dose study in healthy adults. The IB has the product properties and pharmacology from the Drug Development Simulator\'s records and nothing else. Write it from the nonclinical records, check the exposure margins, and make sure the starting dose in the protocol is one the IB supports.',
    steps: ['Investigator’s brochure: fill the title page (release date and data cut-off) and read the nonclinical records and the margins table.', 'Write the summary, the introduction, 4.3 and its headings (single dose, repeated dose, genotoxicity, reproductive toxicity), citing at least one exposure margin as a number from the table or as a linked number.', 'Sections 5.1 and 5.2: say plainly that tirelovant has not yet been given to humans. Section 7: say that no serious adverse reactions are considered expected.', 'In section 6 of the IB, justify the starting dose from the maximum recommended starting dose. If the protocol starts above it, lower cohort 1 in the protocol (the intervention in 6.1 and the arm), and update 6.2, then submit.'] },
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
    line('No high findings in the IB or protocol checks (a changed dose must agree everywhere it appears)', ![...df, ...bf, ...findings(d)].some((f) => f.severity === 'high'), 10),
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
