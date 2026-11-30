// Ostrevia after edition 3: the data that arrive for the annual update (the first cohorts of
// VERDANT-1 and VERDANT-2 and HRP-303's 52-week cut, with the deep vein thrombosis cases),
// edition 4 as the corrected IB (decision 3), and the starting points of missions M18, M20 and M21.
// Every number is fictional.
import type { Ib } from './ib'
import { hrpIb } from './ib'
import type { AdrTable } from './ibdoc'
import type { Project, ProtocolData } from './types'
import { EXAMPLES } from './examples'
import { approve } from './amend'
import { startEdition, releaseEdition } from './ibversions'

const T = (study: string, title: string, groups: [string, number][], rows: [string, string, number[]][], sae: [string, string, boolean][]): AdrTable => ({
  id: `${study}-T14.3.1-2026`, study, output: 'T14.3.1', title, population: 'Safety population', indication: 'chronic hand eczema',
  groups: groups.map(([name, N]) => ({ name, N })), rows: rows.map(([soc, pt, n]) => ({ soc, pt, n })), adr: [],
  sae: sae.map(([pt, arm, related], i) => ({ pt, arm, related, severity: 'SEVERE', day: 20 + 9 * i })),
})
/** The new data for the annual update: data lock point 11 September 2026, cut 31 August 2026. */
export function newOstreviaData(): AdrTable[] {
  return [
    T('HRP-301', 'VERDANT-1 first cohort, unblinded for the IB by the independent statistician (data cut 2026-08-31)', [['Placebo', 60], ['Lumiravostat 10 mg', 60], ['Lumiravostat 25 mg', 60]],
      [['Infections and infestations', 'Upper respiratory tract infection', [4, 7, 8]], ['Investigations', 'Alanine aminotransferase increased', [1, 2, 3]], ['Infections and infestations', 'Herpes zoster', [0, 1, 2]], ['Vascular disorders', 'Deep vein thrombosis', [0, 0, 1]], ['Nervous system disorders', 'Headache', [5, 5, 6]]],
      [['Deep vein thrombosis', 'Lumiravostat 25 mg', true], ['Alanine aminotransferase increased', 'Lumiravostat 25 mg', true], ['Herpes zoster', 'Lumiravostat 25 mg', true]]),
    T('HRP-302', 'VERDANT-2 first cohort (data cut 2026-08-31)', [['Placebo', 50], ['Lumiravostat 10 mg', 50], ['Lumiravostat 25 mg', 50]],
      [['Infections and infestations', 'Upper respiratory tract infection', [3, 5, 6]], ['Investigations', 'Alanine aminotransferase increased', [0, 1, 2]], ['Vascular disorders', 'Deep vein thrombosis', [0, 0, 1]], ['Infections and infestations', 'Herpes zoster', [0, 0, 1]]],
      [['Deep vein thrombosis', 'Lumiravostat 25 mg', true], ['Pneumonia', 'Placebo', false]]),
    T('HRP-303', 'HRP-303 open-label long-term study, 52-week cut (data cut 2026-08-31)', [['Lumiravostat 10 mg', 110], ['Lumiravostat 25 mg', 110]],
      [['Infections and infestations', 'Upper respiratory tract infection', [14, 17]], ['Investigations', 'Alanine aminotransferase increased', [3, 5]], ['Infections and infestations', 'Herpes zoster', [2, 3]], ['Vascular disorders', 'Deep vein thrombosis', [1, 2]], ['Nervous system disorders', 'Headache', [8, 9]]],
      [['Deep vein thrombosis', 'Lumiravostat 10 mg', true], ['Deep vein thrombosis', 'Lumiravostat 25 mg', true], ['Alanine aminotransferase increased', 'Lumiravostat 10 mg', true]]),
  ]
}

/** Ostrevia edition 3 with the new data arrived and the annual update due. */
export function ostreviaBeforeUpdate(): Ib {
  const ib = hrpIb()
  for (const t of newOstreviaData()) { t.adr = ['Upper respiratory tract infection', 'Alanine aminotransferase increased', 'Herpes zoster', 'Deep vein thrombosis']; ib.adr!.push(t) }
  return ib
}

/** Edition 4, the corrected one: URTI out of the RSI, DVT in, the summary of changes, released and sent. */
export function ostreviaEd4(): Ib {
  const ib = ostreviaBeforeUpdate()
  startEdition(ib)
  ib.front!.dataCutoff = '2026-08-31'
  ib.rsi = [
    { term: 'Alanine aminotransferase increased', soc: 'Investigations', frequency: 'Common (3.5%)', aka: ['raised ALT', 'ALT increased', 'ALT above'], seriousCases: 4, exposed: 620, source: 'HRP-201, HRP-301, HRP-302 and HRP-303, data cut 2026-08-31', note: '4 cases of ALT above 5 × ULN led to hospital admission; all resolved' },
    { term: 'Deep vein thrombosis', soc: 'Vascular disorders', frequency: 'Uncommon (0.8%)', aka: [], seriousCases: 4, exposed: 620, source: 'HRP-301, HRP-302 and HRP-303, data cut 2026-08-31', note: 'all on 25 mg except one; no pulmonary embolism', added: true },
  ]
  const s = ib.sections
  s.summary = s.summary.replace('upper respiratory tract infections and reversible ALT increases were more frequent than with placebo.', 'upper respiratory tract infections and reversible ALT increases were more frequent than with placebo. In VERDANT-1, VERDANT-2 and the 52-week study HRP-303, deep vein thrombosis occurred in 5 of 620 participants on lumiravostat (0.8%), 4 of them serious.')
  s.humansafety = `${s.humansafety} Up to the data cut of 31 August 2026, 620 participants have taken lumiravostat in HRP-201, the first cohorts of VERDANT-1 (HRP-301) and VERDANT-2 (HRP-302), and the 52-week study HRP-303. Deep vein thrombosis occurred in 5 participants (0.8%), 4 of them serious and judged related, mostly on 25 mg; none on placebo. Upper respiratory tract infection remains common and is never serious; it is described here and no longer in the RSI.`
  s.guidance = `${s.guidance} Deep vein thrombosis has been seen, mainly on 25 mg: ask about leg swelling or pain at each visit, investigate promptly with ultrasound, stop lumiravostat in a participant with a confirmed thrombosis and treat it as usual; exclude participants with a previous venous thromboembolism. Benefit-risk: with deep vein thrombosis added as an expected reaction, the benefit-risk balance of lumiravostat remains favourable for adults with moderate to severe chronic hand eczema.`
  ib.changes = [
    { section: 'summary', change: 'Exposure to 620 participants and deep vein thrombosis added.', reason: 'New data from VERDANT-1, VERDANT-2 and HRP-303 (data cut 2026-08-31).' },
    { section: 'humansafety', change: 'The new studies and the deep vein thrombosis cases described; URTI described here instead of the RSI.', reason: 'Annual update after the data lock point of 11 September 2026.' },
    { section: 'guidance', change: 'Advice on recognising and managing deep vein thrombosis; benefit-risk statement.', reason: 'Deep vein thrombosis added to the RSI (Q7.8).' },
    { section: 'rsi', change: 'Upper respiratory tract infection removed; deep vein thrombosis added; ALT frequency updated.', reason: 'URTI is not serious (Q7.14); 4 serious related DVT cases; pooled exposure 620.' },
  ]
  releaseEdition(ib, '2026-10-15')
  ib.distribution!.push(
    { id: 'D4-1', edition: 4, recipient: 'Dr Anya Kessler (fictional)', role: 'investigator', site: 'HRP-301 site 301, Leeds', sent: '2026-10-16', acknowledged: '2026-10-19' },
    { id: 'D4-2', edition: 4, recipient: 'Yorkshire Research Ethics Committee (fictional)', role: 'ethics committee', site: 'HRP-301', sent: '2026-10-16', acknowledged: '2026-10-28' })
  return ib
}

/** VERDANT-1 version 1.0, approved, as the sponsor holds it when edition 4 is due. */
export function verdantApproved(newProject: (name: string, d: ProtocolData, s: Project['source'], phase?: string) => Project, name: string): Project {
  const p = newProject(name, EXAMPLES['HRP-301'].data(), 'mission', 'Phase 3')
  approve(p, '2026-01-10')
  return p
}
export function m18Start(newProject: (name: string, d: ProtocolData, s: Project['source'], phase?: string) => Project): Project {
  const p = verdantApproved(newProject, 'M18: the annual update of the Ostrevia IB')
  p.ib = ostreviaBeforeUpdate()
  return p
}
export const M20_AWARE = '2026-11-20'
export function m20Start(newProject: (name: string, d: ProtocolData, s: Project['source'], phase?: string) => Project): Project {
  const p = newProject('M20: urgent safety information for Ostrevia', EXAMPLES['HRP-301'].data(), 'mission', 'Phase 3')
  p.ib = hrpIb()
  return p
}
export const M21_SMPC = { version: '3.0', date: '2026-07-01', indication: 'Moderate to severe chronic hand eczema inadequately controlled by topical corticosteroids', population: 'Adults (18 years and over)' }
export function m21Start(newProject: (name: string, d: ProtocolData, s: Project['source'], phase?: string) => Project): Project {
  const d = EXAMPLES['HRP-301'].data()
  d.title = { ...d.title, 'Full Title': 'LUMI-TEEN: an investigator-initiated, open-label study of lumiravostat (Ostrevia) 10 mg once daily for 16 weeks in adolescents aged 12 to 17 years with moderate to severe chronic hand eczema', 'Trial Acronym': 'LUMI-TEEN', 'Sponsor Protocol Identifier': 'NCD-IIT-2027-04', 'Sponsor Name and Address': 'Dr Meera Kulkarni (fictional), sponsor-investigator, Northcote Children’s Hospital (fictional)' }
  d.design['Population Diagnosis or Condition'] = 'Moderate to severe chronic hand eczema in adolescents'
  d.design['Population Age (Minimum and Maximum)'] = '12 to 17'
  d.facts = { ...d.facts, ageMin: 12, ageMax: 17 }
  d.narrative['9.2'] = (d.narrative['9.2'] ?? '').replace(/The reference safety information for assessing expectedness is section 7 of the Investigator’s Brochure, edition 3\./, 'The reference safety information for assessing expectedness is the Ostrevia SmPC.')
  d.statements = { ...d.statements, IB: 'Ostrevia summary of product characteristics' }
  const p = newProject('M21: the SmPC instead of an IB?', d, 'mission', 'Phase 2')
  const ib = hrpIb()
  ib.stage = 'authorised'; ib.smpc = { ...M21_SMPC }; ib.basis = 'smpc'
  p.ib = ib
  return p
}
