// Phase IB-A: the Investigator's Brochure as a document. Title page and front matter (ICH E6(R3)
// A.2), the A.3 sections with their subsections and the toxicology headings, numbers linked to
// their source so they go stale when the source changes, the nonclinical tables and exposure
// margins, adverse reaction tables built from study outputs, a summary length estimate, what each
// region adds, the document checks (IB-D01 to IB-D06 and the margin check IB-C03) and the
// print-ready HTML. Guideline text is paraphrased; every product, study and number is fictional.
import type { Ib } from './ib'
import { IB_SECTIONS, NONE_EXPECTED } from './ib'
import type { Finding, ProtocolData } from './types'
import { PRODUCTS } from './examples'
import { margins, ncTableRows, NC_HEAD, NC_TYPES, type NcStudy, type Margins } from './nonclinical'

export type IbStage = 'fih' | 'late' | 'authorised'
export const STAGES: { id: IbStage; label: string }[] = [
  { id: 'fih', label: 'Before first-in-human (nonclinical data only)' },
  { id: 'late', label: 'In clinical development' },
  { id: 'authorised', label: 'Authorised somewhere, studied for a new use' },
]
export interface IbFront {
  sponsor: string; productName: string; code: string
  editionReplaced: number | null; dataCutoff: string
  confidentiality: string
  signatory: { name: string; title: string; date: string } | null
}
export const blankFront = (): IbFront => ({ sponsor: '', productName: '', code: '', editionReplaced: null, dataCutoff: '', confidentiality: '', signatory: null })
export function frontFromLibrary(productId: string): IbFront {
  const pr = PRODUCTS.find((x) => x.id === productId)
  return { ...blankFront(), sponsor: pr?.sponsor ?? '', productName: pr ? `${pr.inn} (${pr.name})` : '', code: pr?.code ?? '' }
}

/** Where each section sits in ICH E6(R3) Appendix A. */
export const E6_REF: Record<string, string> = {
  summary: 'A.3.2', intro: 'A.3.3', physchem: 'A.3.4', pharm: 'A.3.5(a)', animalpk: 'A.3.5(b)', tox: 'A.3.5(c)',
  humanpk: 'A.3.6(a)', humansafety: 'A.3.6(b)', marketing: 'A.3.6(c)', guidance: 'A.3.7', rsiIntro: 'A.1.2; EU CTR Q&A 7.9',
}

/** The toxicology headings under 4.3. Repeated-dose toxicity and genotoxicity are always expected. */
export const TOX_HEADINGS = [
  { id: 'tox-single', num: '4.3.1', title: 'Single-dose toxicity', always: false, words: /single[- ]dose|acute/i },
  { id: 'tox-repeat', num: '4.3.2', title: 'Repeated-dose toxicity', always: true, words: /repeat(?:ed)?[- ]dose|\d+-week/i },
  { id: 'tox-geno', num: '4.3.3', title: 'Genotoxicity', always: true, words: /genotox/i },
  { id: 'tox-carc', num: '4.3.4', title: 'Carcinogenicity', always: false, words: /carcinogen/i },
  { id: 'tox-repro', num: '4.3.5', title: 'Reproductive and developmental toxicity', always: false, words: /embryo|fetal|fertility|reproductive|developmental/i },
  { id: 'tox-local', num: '4.3.6', title: 'Local tolerance', always: false, words: /local tolerance|irritation/i },
  { id: 'tox-other', num: '4.3.7', title: 'Other toxicity studies', always: false, words: /phototox|immunotox|juvenile|dependence|impurit/i },
]

/** What each region adds beside a section (paraphrased). */
export const REGION_NOTES: Record<string, { US?: string; EU?: string; IN?: string }> = {
  summary: { IN: 'NDCT Rules Third Schedule Table 7: a summary of preferably two pages or fewer.', EU: 'E6(R3) A.3.2: ideally no more than two pages.' },
  intro: { US: '21 CFR 312.23(a)(5)(i): a brief description of the drug substance and the formulation, with the structural formula if known.' },
  physchem: { US: '312.23(a)(5)(i): the structural formula, if known.' },
  pharm: { US: '312.23(a)(5)(ii): a summary of the pharmacological and toxicological effects in animals and, as far as known, in humans.' },
  animalpk: { US: '312.23(a)(5)(iii): pharmacokinetics and biological disposition in animals and, if known, in humans.' },
  tox: { IN: 'Table 7 lists the toxicology headings: single dose, repeated dose, carcinogenicity, special studies, reproductive toxicity and genotoxicity.', EU: 'E6(R3) A.3.5: tables where possible, and comparisons to humans by blood or tissue levels or human equivalent dose, not by mg/kg alone.' },
  humanpk: { US: '312.23(a)(5)(iii): PK and disposition in humans, if known.' },
  humansafety: { US: '312.23(a)(5)(iv): safety and effectiveness in humans from prior studies.', EU: 'E6(R3) A.3.6(b): tabular summaries of adverse drug reactions with their frequency and nature across all trials, and differences between indications or subgroups.' },
  marketing: { IN: 'Table 7: marketing experience, including the countries where the drug was refused or withdrawn.', EU: 'E6(R3) A.3.6(c): the countries where the product is marketed or approved, and significant information from marketed use.' },
  guidance: { US: '312.23(a)(5)(v): the anticipated risks and side effects, from experience with the drug or related drugs, and the precautions or special monitoring for the investigational use.' },
  rsiIntro: { EU: 'CTR Q&A 7.9: a clearly separated section titled "Reference safety information"; the cover letter says where it is.', US: 'No separate RSI rule: FDA judges expectedness against the IB as a whole (312.32(a)); the table here is the list used.', IN: 'The NDCT Rules have no RSI section; the app applies ICH E6(R3) and says so.' },
}

// ---------- adverse reaction tables from study outputs ----------
export interface AdrTable {
  id: string; study: string; output: string; title: string; population: string
  groups: { name: string; N: number }[]
  rows: { soc: string; pt: string; n: number[] }[]
  adr: string[]                         // preferred terms the writer judges to be adverse drug reactions
  indication: string
  sae?: { pt: string; arm: string; related: boolean; severity: string; day: number | null }[]   // the serious adverse event listing
}
interface StudyOutputs { format: string; study: string; title?: string; groups: string[]; outputs: { id: string; title: string; kind: string; frame: { columns: string[]; rows: (string | null)[][] } | null; display?: { population?: string } | null }[] }

/** Reads a study outputs file (format "csr-studio/study-outputs", from the CSR & Narrative Studio or the TLF Programming Lab) and returns its adverse event tables. */
export function readStudyOutputs(text: string, indication = ''): AdrTable[] {
  let j: StudyOutputs
  try { j = JSON.parse(text) } catch { throw new Error('The file is not JSON.') }
  if (j?.format !== 'csr-studio/study-outputs' || !Array.isArray(j.outputs)) throw new Error('This is not a study outputs file (format "csr-studio/study-outputs"). Download one from the CSR & Narrative Studio or the TLF Programming Lab.')
  const out: AdrTable[] = []
  for (const o of j.outputs) {
    const f = o.frame
    if (o.kind !== 'ard' || !f || f.columns.join() !== 'ANALYSIS,GROUP,CATEGORY,STAT,VALUE' || !f.rows.some((r) => r[0] === 'PT')) continue
    const groups = [...new Set(f.rows.filter((r) => r[0] === 'POP' && r[1] !== 'Total').map((r) => String(r[1])))]
      .map((g) => ({ name: g, N: Number(f.rows.find((r) => r[0] === 'POP' && r[1] === g)?.[4] ?? 0) }))
    const cats = [...new Set(f.rows.filter((r) => r[0] === 'PT' && r[3] === 'n').map((r) => String(r[2])))]
    const rows = cats.map((c) => { const [soc, pt] = c.split(' | '); return { soc: soc ?? '', pt: pt ?? soc ?? '', n: groups.map((g) => Number(f.rows.find((r) => r[0] === 'PT' && r[1] === g.name && r[2] === c && r[3] === 'n')?.[4] ?? 0)) } })
    out.push({ id: `${j.study}-${o.id}`, study: j.study, output: o.id, title: o.title, population: o.display?.population ?? '', groups, rows, adr: [], indication })
  }
  // The serious adverse event listing, when the file has one, gives the cases behind each term.
  const l = j.outputs.find((o) => o.kind === 'listing' && o.frame && ['AEDECOD', 'AEREL', 'TRT01A'].every((c) => o.frame!.columns.includes(c)))
  if (l?.frame) {
    const c = (n: string) => l.frame!.columns.indexOf(n)
    const sae = l.frame.rows.map((r) => ({ pt: String(r[c('AEDECOD')] ?? ''), arm: String(r[c('TRT01A')] ?? ''), related: /^(y|yes|related|probabl|possibl)/i.test(String(r[c('AEREL')] ?? '')), severity: String(r[c('AESEV')] ?? ''), day: c('ASTDY') >= 0 && r[c('ASTDY')] !== null ? Number(r[c('ASTDY')]) : null }))
    for (const t of out) t.sae = sae
  }
  if (!out.length) throw new Error('The file has no adverse event table by system organ class and preferred term.')
  return out
}

const isControl = (g: string) => /placebo|vehicle|control/i.test(g)
/** CIOMS frequency category for a proportion in percent. */
export function cioms(pct: number) {
  return pct >= 10 ? 'Very common' : pct >= 1 ? 'Common' : pct >= 0.1 ? 'Uncommon' : pct >= 0.01 ? 'Rare' : 'Very rare'
}
/** Exposed participants (active groups) in a table. */
export const exposed = (t: AdrTable) => t.groups.filter((g) => !isControl(g.name)).reduce((s, g) => s + g.N, 0)
/** The ADR rows: each marked term with n (%) by group and its frequency category in all active groups together. */
export function adrRows(t: AdrTable) {
  const act = t.groups.map((g, i) => (isControl(g.name) ? -1 : i)).filter((i) => i >= 0), N = exposed(t)
  return t.rows.filter((r) => t.adr.includes(r.pt)).map((r) => {
    const n = act.reduce((s, i) => s + r.n[i], 0), pct = N ? (100 * n) / N : 0
    return { soc: r.soc, pt: r.pt, cells: r.n.map((x, i) => `${x} (${t.groups[i].N ? ((100 * x) / t.groups[i].N).toFixed(1) : '0.0'})`), pooled: `${n}/${N} (${pct.toFixed(1)}%)`, category: N < 300 && n > 0 ? `${cioms(pct)} (${n} of ${N})` : cioms(pct) }
  }).sort((a, b) => a.soc.localeCompare(b.soc) || a.pt.localeCompare(b.pt))
}

// ---------- linked fields ----------
export type LinkSource =
  | { kind: 'nc'; study: string; field: 'noael' | 'hedMg' | 'doseMargin' | 'aucMargin' | 'effectAucMargin' }
  | { kind: 'mrsd' }
  | { kind: 'adr'; table: string; pt: string; group: string; stat: 'n' | 'pct' }
  | { kind: 'exposed'; table: string }
export interface LinkedField { id: string; label: string; source: LinkSource; value: string }

const fmt = (x: number | null | undefined) => (x === null || x === undefined || Number.isNaN(x) ? '' : String(x))
/** The value a source holds now. */
export function resolve(ib: Ib, src: LinkSource, protocolDose: number | null = null): string {
  if (src.kind === 'nc' || src.kind === 'mrsd') {
    const studies = ib.nonclinical ?? [], m = margins(studies, ib.human ?? null, protocolDose)
    if (src.kind === 'mrsd') return fmt(m.mrsd)
    if (src.field === 'noael') return fmt(studies.find((s) => s.id === src.study)?.noael)
    return fmt(m.rows.find((r) => r.study === src.study)?.[src.field])
  }
  const t = (ib.adr ?? []).find((x) => x.id === src.table)
  if (!t) return ''
  if (src.kind === 'exposed') return String(exposed(t))
  const gi = t.groups.findIndex((g) => g.name === src.group), row = t.rows.find((r) => r.pt === src.pt)
  if (gi < 0 || !row) return ''
  return src.stat === 'n' ? String(row.n[gi]) : t.groups[gi].N ? ((100 * row.n[gi]) / t.groups[gi].N).toFixed(1) : ''
}
export const token = (id: string) => `{{${id}}}`
/** Adds a linked field holding the source's current value and returns its token for the text. */
export function addLink(ib: Ib, label: string, source: LinkSource, protocolDose: number | null = null): string {
  ib.links ??= []
  const n = Math.max(0, ...ib.links.map((l) => Number(l.id.split('-')[1]) || 0)) + 1
  const l: LinkedField = { id: `LF-${n}`, label, source, value: resolve(ib, source, protocolDose) }
  ib.links.push(l)
  return token(l.id)
}
export const staleLinks = (ib: Ib, protocolDose: number | null = null) => (ib.links ?? []).filter((l) => resolve(ib, l.source, protocolDose) !== l.value)
export function refreshLinks(ib: Ib, protocolDose: number | null = null) { for (const l of ib.links ?? []) l.value = resolve(ib, l.source, protocolDose) }
/** Section text with each token replaced by the value it was inserted with. */
export const renderText = (ib: Ib, text: string) => text.replace(/\{\{(LF-\d+)\}\}/g, (m, id) => ib.links?.find((l) => l.id === id)?.value ?? m)

// ---------- references ----------
export interface IbRef { id: string; section: string; text: string }

// ---------- doses from the protocol ----------
const inv = (d: ProtocolData | null | undefined, unit: string) => (d?.interventions ?? []).filter((i) => i.role === 'Investigational' && i.doseUnit === unit && i.doseValue > 0).map((i) => i.doseValue)
export const highestDose = (d?: ProtocolData | null, unit = 'mg') => { const v = inv(d, unit); return v.length ? Math.max(...v) : null }
export const startingDose = (d?: ProtocolData | null, unit = 'mg') => { const v = inv(d, unit); return v.length ? Math.min(...v) : null }

export function ibMargins(ib: Ib, d?: ProtocolData | null): Margins { return margins(ib.nonclinical ?? [], ib.human ?? null, highestDose(d, ib.human?.unit ?? 'mg'), ['biologic', 'biosimilar'].includes(ib.productType ?? '')) }

// ---------- summary length ----------
export const WORDS_PER_PAGE = 450
export function summaryLength(ib: Ib) {
  const words = renderText(ib, ib.sections.summary ?? '').split(/\s+/).filter(Boolean).length
  return { words, pages: Math.round((10 * words) / WORDS_PER_PAGE) / 10 }
}

// ---------- the document checks ----------
export const IB_DOC_RULES = [
  { id: 'IB-D01', severity: 'medium' as const, title: 'The title page lacks the sponsor, the product, the edition, the release date, the data cut-off date or the edition replaced (E6(R3) A.2)' },
  { id: 'IB-D02', severity: 'low' as const, title: 'The summary runs to more than two pages (E6(R3) A.3.2; NDCT Table 7)' },
  { id: 'IB-D03', severity: 'medium' as const, title: 'The toxicology compares to humans in mg/kg alone, not by exposure or human equivalent dose (E6(R3) A.3.5)' },
  { id: 'IB-D04', severity: 'medium' as const, title: 'A linked number no longer matches its source' },
  { id: 'IB-D05', severity: 'medium' as const, title: 'A toxicology heading is missing: repeated-dose toxicity and genotoxicity always, the others when a study exists' },
  { id: 'IB-D06', severity: 'high' as const, title: 'A first-in-human IB does not say plainly that there are no data in humans yet' },
  { id: 'IB-C03', severity: 'high' as const, title: 'A stated exposure margin does not match the one recomputed from the records, or the starting dose is above the maximum recommended starting dose' },
]
const sev = (id: string) => IB_DOC_RULES.find((r) => r.id === id)!.severity
const blank = (s?: string) => !s || !s.trim()
const NO_HUMAN = /no (?:clinical )?(?:studies|data|experience|trials|information)[^.]{0,60}(?:humans?|people|clinical|participants)|not (?:yet )?been (?:given|administered|studied) (?:to|in) (?:humans|people)|has not been studied in humans|no human (?:data|experience|exposure)/i
const MULTIPLE = /(\d+(?:\.\d+)?)\s*(?:times|-fold|fold|×)\s+(?:the\s+)?(?:human|clinical|expected human|exposure)/gi
const toxText = (ib: Ib) => [ib.sections.tox ?? '', ...TOX_HEADINGS.map((h) => ib.sections[h.id] ?? '')].map((t) => renderText(ib, t)).join('\n')

export function ibDocFindings(ib: Ib, d?: ProtocolData | null): Finding[] {
  const out: Finding[] = []
  const add = (rule: string, key: string, sections: string[], text: string, fix: string) => out.push({ id: `${rule}:${key}`, rule, severity: sev(rule), sections, text, fix })
  const fr = ib.front
  const missing = [!fr?.sponsor && 'sponsor', !fr?.productName && 'product name', !fr?.code && 'product code', !ib.date && 'release date', !fr?.dataCutoff && 'data cut-off date', ib.edition > 1 && !fr?.editionReplaced && 'edition replaced'].filter(Boolean) as string[]
  if (missing.length) add('IB-D01', 'front', ['IB title page'], `The title page has no ${missing.join(', ')}.`, 'Fill the title page: E6(R3) A.2 suggests the edition number, the edition it replaces, the release date and the data cut-off date.')
  const sl = summaryLength(ib)
  if (sl.words > 2 * WORDS_PER_PAGE) add('IB-D02', 'summary', ['IB 1'], `The summary is ${sl.words} words, about ${sl.pages} pages.`, 'Cut it to two pages: the summary gives the significant findings; the detail is in sections 3 to 6.')
  const tox = toxText(ib)
  if (/mg\/kg/i.test(tox) && !/(times|fold|×|human equivalent|HED|AUC|exposure|margin)/i.test(tox)) add('IB-D03', 'mgkg', ['IB 4.3'], 'The toxicology gives doses in mg/kg but never compares them with human exposure.', 'Give the margin by AUC or Cmax, or by human equivalent dose (the margins table has them).')
  for (const l of staleLinks(ib, highestDose(d, ib.human?.unit ?? 'mg'))) add('IB-D04', l.id, ['IB'], `${l.label} reads ${l.value || '(empty)'}; its source now gives ${resolve(ib, l.source, highestDose(d, ib.human?.unit ?? 'mg')) || '(nothing)'}.`, 'Refresh the linked numbers, then reread the sentence around each one.')
  const types = new Set((ib.nonclinical ?? []).map((s) => s.type))
  for (const h of TOX_HEADINGS) {
    const nt = NC_TYPES.find((t) => t.heading === h.id)!.id
    const needed = h.always || types.has(nt)
    if (needed && blank(ib.sections[h.id]) && !h.words.test(renderText(ib, ib.sections.tox ?? ''))) add('IB-D05', h.id, [`IB ${h.num}`], `There is nothing under ${h.num} ${h.title}${types.has(nt) ? ' although the records hold such a study' : ''}.`, `Write ${h.title.toLowerCase()}${h.always ? ', or say why it has not been done' : ''}.`)
  }
  if (ib.stage === 'fih') {
    for (const id of ['humanpk', 'humansafety']) {
      const s = IB_SECTIONS.find((x) => x.id === id)!
      if (!NO_HUMAN.test(renderText(ib, ib.sections[id] ?? ''))) add('IB-D06', id, [`IB ${s.num}`], `Section ${s.num} ${s.title} does not say that the product has not yet been given to humans.`, 'State it plainly, and say which first-in-human study will give the first data.')
    }
    if ((ib.adr ?? []).length || ib.rsi.length) add('IB-D06', 'data', ['IB 5', 'IB 7'], 'A first-in-human IB holds adverse reaction tables or expected adverse reactions, though no one has taken the product.', 'Remove them; with no human data, section 7 says that no serious adverse reactions are expected yet.')
    else if (!NONE_EXPECTED.test(ib.sections.rsiIntro ?? '')) add('IB-D06', 'rsi', ['IB 7'], 'Section 7 does not say that no serious adverse reactions are considered expected.', 'Say so: with no human data, the RSI lists none (CTR Q&A 7.15).')
  }
  // IB-C03: exposure margins
  const studies = ib.nonclinical ?? []
  if (studies.length) {
    const m = ibMargins(ib, d)
    const known = m.rows.flatMap((r) => [r.doseMargin, r.aucMargin, r.cmaxMargin, r.effectAucMargin]).filter((x): x is number => x !== null)
    const text = [tox, renderText(ib, ib.sections.summary ?? ''), renderText(ib, ib.sections.guidance ?? '')].join('\n')
    if (known.length) for (const mm of text.matchAll(MULTIPLE)) {
      const v = Number(mm[1])
      if (!known.some((k) => Math.abs(k - v) <= Math.max(0.6, 0.15 * k))) add('IB-C03', `stated-${v}`, ['IB 4.3'], `The IB says "${mm[0].trim()}"; the margins recomputed from the records are ${[...new Set(known.map((k) => `${k}`))].join(', ')}.`, 'Correct the multiple from the margins table, or insert it as a linked number.')
    }
    const start = startingDose(d, ib.human?.unit ?? 'mg')
    if (ib.stage === 'fih' && ib.mabel && start !== null && start > ib.mabel.dose) add('IB-C03', 'mabel', ['IB 6', 'protocol 6.1'], `The protocol starts at ${start} ${ib.mabel.unit}; the minimal anticipated biological effect level is ${ib.mabel.dose} ${ib.mabel.unit} (${ib.mabel.basis}).`, 'For a biological with agonist or immune activity, start at or below the MABEL (EMA first-in-human guideline, 2017).')
    else if (ib.stage === 'fih' && m.mrsd !== null && start !== null && start > m.mrsd) add('IB-C03', 'start', ['IB 6', 'protocol 6.1'], `The protocol starts at ${start} mg; the maximum recommended starting dose is ${m.mrsd} mg (the NOAEL of the most sensitive species, ${m.mostSensitive}, as a human equivalent dose for 60 kg, divided by 10).`, 'Lower the starting dose to the MRSD or below, or justify a different safety factor in the IB guidance and the protocol.')
  }
  return out
}

// ---------- print-ready HTML ----------
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const para = (s: string) => s.split(/\n{2,}/).filter((x) => x.trim()).map((x) => `<p>${esc(x)}</p>`).join('')
const table = (head: string[], rows: string[][], cls = '') => `<table${cls ? ` class="${cls}"` : ''}>${head.some(Boolean) ? '' : '<!--'}<thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>${head.some(Boolean) ? '' : '-->'}<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`

export function marginRows(m: Margins): string[][] {
  return m.rows.map((r) => [`${r.study} ${r.title}`, r.species, `${r.noael} mg/kg/day`, `${r.hedMgKg} mg/kg (${r.hedMg} mg)`, fmt(r.doseMargin), fmt(r.aucMargin), fmt(r.cmaxMargin), fmt(r.effectAucMargin)])
}
export const MARGIN_HEAD = ['Study', 'Species', 'NOAEL', 'Human equivalent dose (60 kg)', 'Margin by HED', 'Margin by AUC', 'Margin by Cmax', 'AUC margin at the effect level']

export interface IbOutline { id: string; num: string; title: string; text: string; tables: { caption: string; head: string[]; rows: string[][] }[]; refs: string[] }
/** The IB in reading order, with every table, for the HTML and Word outputs. */
export function ibOutline(ib: Ib, d?: ProtocolData | null): IbOutline[] {
  const m = ibMargins(ib, d), studies = ib.nonclinical ?? []
  const refs = (id: string) => (ib.refs ?? []).filter((r) => r.section === id).map((r) => r.text)
  const ofType = (t: NcStudy['type'][]) => studies.filter((s) => t.includes(s.type))
  const out: IbOutline[] = []
  for (const s of IB_SECTIONS) {
    const o: IbOutline = { id: s.id, num: s.num, title: s.title, text: renderText(ib, ib.sections[s.id] ?? ''), tables: [], refs: refs(s.id) }
    if (s.id === 'pharm' && ofType(['primarypharm', 'safetypharm']).length) o.tables.push({ caption: 'Nonclinical pharmacology studies', head: NC_HEAD, rows: ncTableRows(ofType(['primarypharm', 'safetypharm'])) })
    if (s.id === 'animalpk' && ofType(['pk']).length) o.tables.push({ caption: 'Pharmacokinetic studies in animals', head: NC_HEAD, rows: ncTableRows(ofType(['pk'])) })
    out.push(o)
    if (s.id === 'tox') {
      if (m.rows.length) o.tables.push({ caption: `Exposure margins against ${m.against ?? '(no dose)'} ${ib.human?.unit ?? 'mg'}. ${m.note}${m.mrsd !== null ? ` Maximum recommended starting dose: ${m.mrsd} mg (most sensitive species: ${m.mostSensitive}; safety factor 10).` : ''}`, head: MARGIN_HEAD, rows: marginRows(m) })
      for (const h of TOX_HEADINGS) {
        const t = NC_TYPES.find((x) => x.heading === h.id)!.id, st = ofType([t])
        if (blank(ib.sections[h.id]) && !st.length) continue
        out.push({ id: h.id, num: h.num, title: h.title, text: renderText(ib, ib.sections[h.id] ?? ''), tables: st.length ? [{ caption: h.title, head: NC_HEAD, rows: ncTableRows(st) }] : [], refs: refs(h.id) })
      }
    }
    if (s.id === 'humansafety') for (const t of ib.adr ?? []) {
      const rows = adrRows(t)
      if (rows.length) o.tables.push({ caption: `Adverse drug reactions in ${t.study}${t.indication ? ` (${t.indication})` : ''}, ${t.population || 'safety population'}: n (%) by group, from ${t.title}`, head: ['System organ class', 'Preferred term', ...t.groups.map((g) => `${g.name} (N=${g.N})`), 'All active groups', 'Frequency'], rows: rows.map((r) => [r.soc, r.pt, ...r.cells, r.pooled, r.category]) })
    }
    if (s.id === 'rsiIntro') o.tables.push({ caption: 'Reference safety information: expected serious adverse reactions', head: ['System organ class', 'Preferred term', 'Frequency'], rows: ib.rsi.length ? ib.rsi.map((t) => [t.soc, t.term, t.frequency]) : [['', 'None', '']] })
  }
  return out
}

export function ibHtml(ib: Ib, d?: ProtocolData | null): string {
  const fr = ib.front ?? blankFront(), name = fr.productName || ib.productId
  const outline = ibOutline(ib, d)
  const tp = table(['', ''], [['Sponsor', fr.sponsor], ['Investigational product', name], ['Product code', fr.code], ['Edition', String(ib.edition)], ['Edition replaced', fr.editionReplaced ? String(fr.editionReplaced) : (ib.edition === 1 ? 'None (first edition)' : '')], ['Release date', ib.date], ['Data cut-off date', fr.dataCutoff]].filter((r) => r[1]))
  const body = outline.map((o) => {
    const depth = o.num.split('.').length, h = `h${Math.min(depth + 1, 4)}`
    return `<${h} id="s${o.num}">${esc(o.num)} ${esc(o.title)}</${h}>${o.id === 'rsiIntro' ? '<div class="rsi">' : ''}${para(o.text)}${o.tables.map((t) => `<p class="cap">${esc(t.caption)}</p>${table(t.head, t.rows)}`).join('')}${o.id === 'rsiIntro' ? '</div>' : ''}${o.refs.length ? `<p class="cap">References</p><ol class="refs">${o.refs.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>` : ''}`
  }).join('\n')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(name)} Investigator's Brochure, edition ${ib.edition}</title><style>
  @page { size: A4; margin: 20mm 18mm; @top-right { content: "${esc(fr.code || name)} · IB edition ${ib.edition}"; font: 9pt sans-serif; color: #555 } @bottom-center { content: counter(page); font: 9pt sans-serif } }
  body { font: 10.5pt/1.45 Georgia, serif; color: #111; max-width: 180mm; margin: 0 auto; padding: 8mm }
  h1 { font: 600 18pt sans-serif; margin: 0 0 6mm } h2 { font: 600 13pt sans-serif; margin: 8mm 0 2mm; break-after: avoid; border-bottom: 1px solid #999 } h3, h4 { font: 600 11pt sans-serif; margin: 5mm 0 1.5mm; break-after: avoid }
  table { width: 100%; border-collapse: collapse; margin: 1mm 0 3mm; font: 8pt sans-serif } th, td { border: 1px solid #999; padding: 1.2mm; vertical-align: top; text-align: left; white-space: pre-line } th { background: #eee }
  .cap { font: 600 8.5pt sans-serif; margin: 3mm 0 0 } .note { font: 8pt sans-serif; color: #555 } .tp { break-after: page } .toc { break-after: page; font: 9pt sans-serif } .toc a { color: inherit; text-decoration: none; display: block }
  .rsi { border: 2px solid #333; padding: 2mm 3mm; margin: 2mm 0 } ol.refs { font-size: 9pt }
  </style></head><body>
  <section class="tp"><p class="note">Fictional Investigator's Brochure written in the Protocol Builder (training only). ICH E6(R3) Appendix A.</p><h1>Investigator's Brochure: ${esc(name)}</h1>${tp}
  ${fr.confidentiality ? `<p class="note">${esc(fr.confidentiality)}</p>` : ''}
  ${fr.signatory ? `<h2>Sponsor approval</h2>${table(['Name', 'Title', 'Date'], [[fr.signatory.name, fr.signatory.title, fr.signatory.date]])}` : ''}</section>
  <nav class="toc"><h2>Table of contents</h2>${outline.map((o) => `<a href="#s${o.num}">${o.num.split('.').length > 2 ? '&nbsp;&nbsp;&nbsp;&nbsp;' : ''}${esc(o.num)} ${esc(o.title)}</a>`).join('')}</nav>
  ${body}
  </body></html>`
}
