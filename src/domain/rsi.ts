// Phase IB-B: the reference safety information (RSI). The qualifying rules IB-R01 to IB-R12 with
// the EU CTR Q&A (version 7.2, chapter 7) they come from, the candidate finder, the expectedness
// check against the RSI in force on a case's onset date, the US view (21 CFR 312.32), and the RSI
// file for the pharmacovigilance apps. The EU rules are the baseline in every region (decision 1);
// India follows ICH E6(R3) because the NDCT Rules have no RSI rule (decision 4). Paraphrased;
// every product and case is fictional.
import type { Finding, ProtocolData } from './types'
import type { Ib, RsiTerm, RsiVersion } from './ib'
import { findTerm, sameConcept, IB_TERMS } from './ibterms'
import { cioms, exposed, type AdrTable } from './ibdoc'

export const RSI_RULES = [
  { id: 'IB-R01', severity: 'high' as const, source: 'Q7.14', title: 'A non-serious reaction, or an event not judged related, is in the RSI' },
  { id: 'IB-R02', severity: 'medium' as const, source: 'Q7.8', title: 'A serious reaction seen only once is in the RSI' },
  { id: 'IB-R03', severity: 'high' as const, source: 'Q7.8', title: 'A fatal or life-threatening reaction is listed as expected for a product with no authorisation' },
  { id: 'IB-R04', severity: 'high' as const, source: 'Q7.10', title: 'A frequency is missing or "unknown"' },
  { id: 'IB-R05', severity: 'medium' as const, source: 'Q7.11', title: 'A vague term or medical concept (such as "infections") instead of a preferred term' },
  { id: 'IB-R06', severity: 'medium' as const, source: 'Q7.13', title: 'Two terms for the same phenomenon, or one term standing for different ones' },
  { id: 'IB-R07', severity: 'high' as const, source: 'Q7.8', title: 'A term the study data do not support' },
  { id: 'IB-R08', severity: 'medium' as const, source: 'Q7.10', title: 'A stated frequency the data no longer support (a different CIOMS category)' },
  { id: 'IB-R09', severity: 'medium' as const, source: 'Q7.8', title: 'A new term added without an updated benefit-risk statement' },
  { id: 'IB-R10', severity: 'high' as const, source: 'Q7.9, Q7.17', title: 'Expected reactions given outside the RSI table, so the RSI is not one clearly separate table' },
  { id: 'IB-R11', severity: 'high' as const, source: 'E6(R3) A.1.2', title: 'A reaction in the RSI is not a risk in a protocol that uses the IB (checked as PB-B02)' },
  { id: 'IB-R12', severity: 'medium' as const, source: 'Q7.19, Q7.20', title: 'A combination with no stated method, or a biosimilar using the originator\'s RSI without a justification' },
]
const sev = (id: string) => RSI_RULES.find((r) => r.id === id)!.severity
export const PRODUCT_TYPES = [
  { id: 'small', label: 'Small molecule' }, { id: 'biologic', label: 'Biological' }, { id: 'vaccine', label: 'Vaccine' },
  { id: 'atmp', label: 'Advanced therapy (ATMP)' }, { id: 'biosimilar', label: 'Biosimilar' }, { id: 'combination', label: 'Combination of products' },
] as const

// ---------- the study data behind a term ----------
const matches = (a: string, b: string) => a.toLowerCase() === b.toLowerCase() || sameConcept(a, b)
const isControl = (g: string) => /placebo|vehicle|control/i.test(g)
export interface TermData { activeN: number; exposedN: number; pct: number; placeboPct: number | null; seriousRelated: number; seriousAll: number; tables: string[] }
/** Counts for a term across the IB's adverse reaction tables and their serious adverse event listings. */
export function termData(ib: Ib, term: string): TermData | null {
  let activeN = 0, exposedN = 0, pN = 0, pExp = 0, seriousRelated = 0, seriousAll = 0
  const tables: string[] = [], seen = new Set<string>()
  for (const t of ib.adr ?? []) {
    // Every table counts in the denominator: a term absent from a study's table had no cases there.
    const rows = t.rows.filter((r) => matches(r.pt, term))
    if (rows.length) tables.push(t.study)
    t.groups.forEach((g, i) => { const n = rows.reduce((s, r) => s + r.n[i], 0); if (isControl(g.name)) { pN += n; pExp += g.N } else activeN += n })
    exposedN += exposed(t)
    for (const c of t.sae ?? []) {
      const key = `${t.study}|${c.pt}|${c.arm}|${c.day}`
      if (seen.has(key) || isControl(c.arm) || !matches(c.pt, term)) continue
      seen.add(key); seriousAll++; if (c.related) seriousRelated++
      if (!tables.includes(t.study)) tables.push(t.study)
    }
  }
  if (!tables.length) return null
  return { activeN, exposedN, pct: exposedN ? (100 * activeN) / exposedN : 0, placeboPct: pExp ? (100 * pN) / pExp : null, seriousRelated, seriousAll, tables }
}
const CATS = ['Very common', 'Common', 'Uncommon', 'Rare', 'Very rare']
const catOf = (s: string) => CATS.find((c) => s.toLowerCase().startsWith(c.toLowerCase())) ?? null
/** The frequency the data give, as the RSI should state it: the CIOMS category, with counts when fewer than 300 are exposed. */
export const dataFrequency = (d: TermData) => (d.exposedN < 300 ? `${cioms(d.pct)} (${d.activeN} of ${d.exposedN})` : `${cioms(d.pct)} (${d.pct.toFixed(1)}%)`)

// ---------- the qualifying rules ----------
const VAGUE = /^(infections?|arrhythmias?|bleeding|haemorrhages?|liver (?:disorder|injury)|hepatic disorder|hepatotoxicity|cardiac disorder|cardiotoxicity|skin (?:disorder|reaction)|allerg(?:y|ic reactions?)|blood disorder|neurotoxicity|malignanc(?:y|ies)|cancer)$/i
export function rsiFindings(ib: Ib, _d?: ProtocolData | null): Finding[] {
  const out: Finding[] = []
  const add = (rule: string, key: string, text: string, fix: string) => out.push({ id: `${rule}:${key}`, rule, severity: sev(rule), sections: ['IB 7'], text, fix })
  const authorised = ib.stage === 'authorised'
  ib.rsi.forEach((t, i) => {
    if (!t.term.trim()) return
    const dict = findTerm(t.term), data = termData(ib, t.term)
    const serious = t.seriousCases ?? data?.seriousRelated
    if (serious === 0 || (serious === undefined && dict?.nonSerious)) add('IB-R01', t.term, `"${t.term}" is in the RSI but ${serious === 0 ? 'has no serious related case' : 'is usually not serious and no serious case is recorded'}.`, 'Only serious adverse reactions belong in the RSI: move it to the adverse reaction tables in section 5.2 (Q7.14).')
    else if (serious === 1) add('IB-R02', t.term, `"${t.term}" rests on a single serious case.`, 'A serious reaction seen once usually does not make it expected: describe the case in section 5.2 and leave it out of the RSI until there is more evidence (Q7.8).')
    if (!authorised && (dict?.fatal || /fatal|death|life[- ]threatening/i.test(t.note ?? ''))) add('IB-R03', t.term, `"${t.term}" is listed as expected${dict?.fatal ? '' : ` with "${t.note}"`}, though the product has no marketing authorisation.`, 'Fatal and life-threatening reactions are never expected for a product with no EU/EEA or ICH authorisation: remove it, so each such case is reported as a SUSAR (Q7.8).')
    if (!t.frequency.trim() || /unknown|not known|cannot be estimated/i.test(t.frequency)) add('IB-R04', t.term, `"${t.term}" has ${t.frequency.trim() ? `the frequency "${t.frequency}"` : 'no frequency'}.`, `Give a frequency${data ? `: the data give ${dataFrequency(data)}` : ''}; with few participants, give the number of cases over the number exposed (Q7.10).`)
    if (dict?.vague || VAGUE.test(t.term.trim())) add('IB-R05', t.term, `"${t.term}" is a medical concept, not a preferred term.`, 'Name the specific reactions with their preferred terms (for example pneumonia or herpes zoster, not "infections") (Q7.11).')
    ib.rsi.slice(i + 1).forEach((u) => { if (u.term.trim() && sameConcept(t.term, u.term) && t.term.toLowerCase() !== u.term.toLowerCase()) add('IB-R06', `${t.term}|${u.term}`, `"${t.term}" and "${u.term}" describe the same phenomenon.`, 'Keep one preferred term and give the other as a synonym only (Q7.13).') })
    for (const a of t.aka) { const at = findTerm(a); if (at && dict && at.concept !== dict.concept && !at.vague) add('IB-R06', `${t.term}>${a}`, `"${t.term}" is also written as "${a}", which is a different reaction.`, 'Synonyms must describe the same medical phenomenon; list a different reaction as its own row, if it qualifies (Q7.13).') }
    if (!data && t.seriousCases === undefined && (ib.adr ?? []).length) add('IB-R07', t.term, `No study table or serious case in the IB supports "${t.term}".`, 'Remove it, or add the study data that show it (the cases behind each term must be in the IB).')
    if (data && catOf(t.frequency) && catOf(t.frequency) !== cioms(data.pct)) add('IB-R08', t.term, `"${t.term}" is stated as ${t.frequency}; the data give ${dataFrequency(data)}.`, 'Correct the frequency category, or explain the source if it comes from data not in the IB (Q7.10).')
    if (t.added && !/benefit[- ]risk|risk[- ]benefit/i.test(`${ib.sections.guidance ?? ''} ${ib.sections.summary ?? ''} ${ib.sections.rsiIntro ?? ''}`)) add('IB-R09', t.term, `"${t.term}" is new in this edition, but the IB has no updated benefit-risk statement.`, 'Adding an expected serious reaction needs a statement of the benefit-risk assessment in the light of it (Q7.8), in section 6 or 7.')
  })
  // IB-R10: reactions named as expected in the section text but not in the table
  const intro = ib.sections.rsiIntro ?? ''
  for (const term of IB_TERMS) {
    if (term.vague) continue
    const names = [term.pt, ...term.synonyms].filter((n) => n.length > 4)
    const hit = names.find((n) => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(intro))
    if (hit && !ib.rsi.some((t) => matches(t.term, term.pt))) add('IB-R10', term.pt, `Section 7 names "${hit}" in its text, but not in the RSI table.`, 'The RSI is the table alone: put each expected serious reaction in the table, or take it out of the text (Q7.9, Q7.17).')
  }
  if ((ib.productType === 'combination' || ib.productType === 'biosimilar') && !(ib.rsiMethod ?? '').trim()) add('IB-R12', ib.productType, ib.productType === 'combination' ? 'The RSI of a combination does not say how it was built.' : 'The biosimilar uses an RSI without saying why the originator\'s applies.', ib.productType === 'combination' ? 'Say whether there is one RSI per product or one table for the combination, and why (Q7.19).' : 'Justify using the originator\'s RSI; remember that a higher frequency of a known reaction is a SUSAR (Q7.20).')
  return out
}

// ---------- the candidate finder ----------
export interface Candidate { term: string; soc: string; data: TermData; qualifies: boolean; why: string; inRsi: boolean; frequency: string }
/** Terms from the study data that may qualify for the RSI, and why the others do not. */
export function candidates(ib: Ib): Candidate[] {
  const names = new Map<string, string>()
  for (const t of ib.adr ?? []) { for (const r of t.rows) names.set((findTerm(r.pt)?.pt ?? r.pt).toLowerCase(), findTerm(r.pt)?.pt ?? r.pt); for (const c of t.sae ?? []) if (!isControl(c.arm)) names.set((findTerm(c.pt)?.pt ?? c.pt).toLowerCase(), findTerm(c.pt)?.pt ?? c.pt) }
  const out: Candidate[] = []
  for (const name of names.values()) {
    const d = termData(ib, name)
    if (!d) continue
    const dict = findTerm(name), inRsi = ib.rsi.some((t) => matches(t.term, name))
    let qualifies = false, why: string
    if (dict?.vague) why = 'A medical concept, not a preferred term.'
    else if (d.seriousRelated >= 2) { qualifies = true; why = `${d.seriousRelated} serious cases judged related on active treatment${d.placeboPct !== null ? `; ${d.pct.toFixed(1)}% on active against ${d.placeboPct.toFixed(1)}% on placebo` : ''}. Add it if the medical review confirms a causal relationship.` }
    else if (d.seriousRelated === 1) why = 'Only one serious related case: describe it in section 5.2; one case does not make it expected (Q7.8).'
    else if (d.seriousAll > 0) why = `${d.seriousAll} serious case${d.seriousAll > 1 ? 's' : ''}, none judged related: not an adverse reaction.`
    else if (d.placeboPct !== null && d.pct <= d.placeboPct) why = 'No more frequent than on placebo and never serious: not an adverse reaction.'
    else why = 'Never serious: it belongs in the adverse reaction tables of section 5.2, not the RSI (Q7.14).'
    out.push({ term: name, soc: dict?.soc ?? '', data: d, qualifies, why, inRsi, frequency: dataFrequency(d) })
  }
  return out.sort((a, b) => Number(b.qualifies) - Number(a.qualifies) || b.data.seriousRelated - a.data.seriousRelated || a.term.localeCompare(b.term))
}

// ---------- the RSI in force and the expectedness check ----------
export type Region = 'EU' | 'US' | 'IN'
export const REGIONS: { id: Region; label: string }[] = [{ id: 'EU', label: 'EU (CTR)' }, { id: 'US', label: 'US (21 CFR 312.32)' }, { id: 'IN', label: 'India (NDCT Rules; E6(R3) applied)' }]
/** The RSI in force in a region on a date: the latest edition whose RSI took effect there on or before it. */
export function rsiInForce(ib: Ib, date: string, region: Region): RsiVersion | null {
  const versions: RsiVersion[] = [...(ib.rsiHistory ?? []), { edition: ib.edition, effective: ib.effective ?? { US: ib.date }, terms: ib.rsi }]
  return versions.filter((v) => v.effective[region] && v.effective[region]! <= date).sort((a, b) => a.effective[region]!.localeCompare(b.effective[region]!) || a.edition - b.edition).at(-1) ?? null
}

export interface SafetyCase { id?: string; term: string; serious: boolean; outcome: 'fatal' | 'life-threatening' | 'other'; onset: string; beyond: 'none' | 'specificity' | 'severity'; frequencyAbove: boolean; story?: string }
export type Verdict = 'expected' | 'unexpected' | 'not-susar'
export interface Judgement { region: Region; verdict: Verdict; basis: 'term' | 'specificity' | 'severity' | 'frequency' | 'fatal' | 'not-serious' | 'listed' | 'no-rsi'; edition: number | null; why: string }

/** Judges a case against the RSI in force on its onset date, by the rules of a region. */
export function expectedness(ib: Ib, c: SafetyCase, region: Region): Judgement {
  const v = rsiInForce(ib, c.onset, region), ed = v?.edition ?? null, label = v ? `edition ${v.edition}` : 'no RSI'
  const J = (verdict: Verdict, basis: Judgement['basis'], why: string): Judgement => ({ region, verdict, basis, edition: ed, why })
  if (!c.serious) return J('not-susar', 'not-serious', 'Not serious: expectedness decides only whether a serious suspected reaction is a SUSAR.')
  if (!v) return J('unexpected', 'no-rsi', `No RSI was in force in this region on ${c.onset}: the reaction cannot be expected.`)
  const row = v.terms.find((t) => matches(t.term, c.term) || t.aka.some((a) => a.toLowerCase() === c.term.toLowerCase()))
  if (!row) return J('unexpected', 'term', `"${c.term}" is not in the RSI in force (${label}, from ${v.effective[region]}).`)
  if (region !== 'US' && (c.outcome === 'fatal' || c.outcome === 'life-threatening') && ib.stage !== 'authorised') return J('unexpected', 'fatal', `A ${c.outcome} reaction is never expected for a product with no authorisation (Q7.8)${region === 'IN' ? '; applied for India from ICH E6(R3)' : ''}.`)
  if (c.beyond !== 'none') return J('unexpected', c.beyond, `"${row.term}" is listed (${label}), but this case goes beyond it in ${c.beyond} (${region === 'US' ? '312.32(a)' : 'Q7.12'}).`)
  if (region === 'US' && (c.outcome === 'fatal' || c.outcome === 'life-threatening') && !/fatal|death|life[- ]threatening/i.test(row.note ?? '')) return J('unexpected', 'severity', `"${row.term}" is listed, but the IB does not say it can be ${c.outcome === 'fatal' ? 'fatal' : 'life-threatening'}: greater severity than listed (312.32(a)).`)
  if (c.frequencyAbove && region !== 'US') return J('unexpected', 'frequency', `"${row.term}" is listed, but it now occurs more often than the RSI says: a SUSAR (Q7.12)${region === 'IN' ? ', applied for India from ICH E6(R3)' : ''}.`)
  if (c.frequencyAbove) return J('expected', 'listed', `"${row.term}" is listed (${label}). A higher rate does not make it unexpected under 312.32(a), but a clinically important increase in its rate is reported on its own (312.32(c)(1)(iv)).`)
  return J('expected', 'listed', `"${row.term}" is in the RSI in force (${label}, from ${v.effective[region]}).`)
}

/** The US view: the IB's anticipated risks as a whole, not only the table. */
export function usListed(ib: Ib, term: string) {
  const inTable = ib.rsi.some((t) => matches(t.term, term))
  const names = [term, ...(findTerm(term) ? [findTerm(term)!.pt, ...findTerm(term)!.synonyms] : [])]
  const where = Object.entries(ib.sections).filter(([, txt]) => names.some((n) => n.length > 3 && txt.toLowerCase().includes(n.toLowerCase()))).map(([id]) => id)
  return { inTable, where }
}

// ---------- the RSI file for the pharmacovigilance apps ----------
export interface RsiFile { format: 'protocol-builder/rsi'; schema: 1; product: { id: string; name: string; code: string; authorised: boolean }; versions: RsiVersion[]; rules: string; terms: string }
export function rsiFile(ib: Ib): RsiFile {
  return { format: 'protocol-builder/rsi', schema: 1, product: { id: ib.productId, name: ib.front?.productName ?? ib.productId, code: ib.front?.code ?? '', authorised: ib.stage === 'authorised' },
    versions: [...(ib.rsiHistory ?? []), { edition: ib.edition, effective: ib.effective ?? { US: ib.date }, terms: ib.rsi }],
    rules: 'Judge a serious suspected reaction against the version in force on its onset date in the region (CTR Q&A 7.21). EU and India: unexpected if the term is not listed, if the case goes beyond it in specificity or severity, if it now occurs more often than stated, or if it is fatal or life-threatening and the product is not authorised. US: unexpected if not listed in the IB at the specificity or severity seen (21 CFR 312.32(a)).',
    terms: 'App-made terms list in the style of MedDRA; not MedDRA.' }
}

export function adrTableTerms(t: AdrTable) { return t.rows.map((r) => r.pt) }
