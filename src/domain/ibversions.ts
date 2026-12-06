// Phase IB-D: keeping the IB current. Frozen editions, the annual cycle from the development
// international birth date, the summary of changes, tracked changes between editions, the RSI
// change classification for the US, the EU and India, the distribution log, the addendum for
// urgent safety information with its Dear Investigator Letter route, the authorised-product
// variant (SmPC instead of an IB) and the product-type prompts. Rules IB-V01 to IB-V06 and IB-P01.
// Sources (paraphrased): ICH E6(R3) Appendix A and 3.13.2(c); EU CTR Q&A version 7.2, Q7.16 and
// Q7.17; CTCG Q&A on safety, addendum version 3 (December 2025), items 6, 9, 10, 11 and 13;
// 21 CFR 312.31, 312.55; ICH E2F. Every product, site and person is fictional.
import type { Finding, ProtocolData } from './types'
import type { Ib, RsiTerm } from './ib'
import { IB_SECTIONS, citedEdition } from './ib'
import { TOX_HEADINGS } from './ibdoc'
import { wordDiff } from './amend'
import { sameConcept } from './ibterms'

export interface IbChange { section: string; change: string; reason: string }
export interface IbEdition {
  edition: number; date: string; dataCutoff: string
  sections: Record<string, string>; rsi: RsiTerm[]
  maxHumanDose: Ib['maxHumanDose']; changes: IbChange[]
  effective: { US?: string; EU?: string; IN?: string }
}
export interface Distribution { id: string; edition: number; addendum?: string; recipient: string; role: 'investigator' | 'ethics committee' | 'regulator'; site: string; sent: string; acknowledged: string }
export interface IbAddendum {
  id: string; date: string; aware: string            // released; the sponsor became aware of the information
  sections: Record<string, string>                    // the new text of each section it changes
  reason: string; urgency: 'urgent' | 'low'
  usmNotified: string                                  // urgent: the date the regulators were notified (within 7 days)
  trials: string[]                                     // every trial the information affects (CTCG item 9)
  dilSent: string                                      // the Dear Investigator Letter
  foldedInto: number | null
}
export interface SmpcBasis { version: string; date: string; indication: string; population: string }

const ALL_SECTIONS = [...IB_SECTIONS.map((s) => ({ id: s.id, label: `${s.num} ${s.title}` })), ...TOX_HEADINGS.map((h) => ({ id: h.id, label: `${h.num} ${h.title}` }))]
export const sectionLabel = (id: string) => (id === 'rsi' ? '7 RSI table' : ALL_SECTIONS.find((s) => s.id === id)?.label ?? id)

// ---------- editions ----------
export const previous = (ib: Ib): IbEdition | null => (ib.editions ?? []).filter((e) => e.edition < ib.edition).sort((a, b) => b.edition - a.edition)[0] ?? null
const snapshot = (ib: Ib): IbEdition => ({ edition: ib.edition, date: ib.date, dataCutoff: ib.front?.dataCutoff ?? '', sections: structuredClone(ib.sections), rsi: structuredClone(ib.rsi), maxHumanDose: { ...ib.maxHumanDose }, changes: structuredClone(ib.changes ?? []), effective: { ...(ib.effective ?? {}) } })

/** Freezes the released edition and opens the next one as a draft. */
export function startEdition(ib: Ib) {
  if (!ib.date) throw new Error(`Edition ${ib.edition} has no release date: release it before starting the next.`)
  ib.editions = [...(ib.editions ?? []).filter((e) => e.edition !== ib.edition), snapshot(ib)]
  ib.rsiHistory = [...(ib.rsiHistory ?? []).filter((v) => v.edition !== ib.edition), { edition: ib.edition, effective: { ...(ib.effective ?? {}) }, terms: structuredClone(ib.rsi) }]
  ib.front = { ...(ib.front ?? { sponsor: '', productName: '', code: '', dataCutoff: '', confidentiality: '', signatory: null, editionReplaced: null }), editionReplaced: ib.edition, dataCutoff: '' }
  ib.edition += 1; ib.date = ''; ib.changes = []; ib.effective = {}
  for (const t of ib.rsi) delete t.added
  for (const a of ib.addenda ?? []) if (a.foldedInto === null) a.foldedInto = ib.edition
}
/** Releases the draft: in the US the new RSI applies from release; the EU and India record their approval dates. */
export function releaseEdition(ib: Ib, date: string) { ib.date = date; ib.effective = { ...(ib.effective ?? {}), US: date } }

/** Sections whose text differs from the previous edition, and whether the RSI changed. */
export function changedSections(ib: Ib): string[] {
  const p = previous(ib)
  if (!p) return []
  const ids = [...new Set([...Object.keys(p.sections), ...Object.keys(ib.sections)])].filter((id) => (p.sections[id] ?? '').trim() !== (ib.sections[id] ?? '').trim())
  if (JSON.stringify(rsiKey(p.rsi)) !== JSON.stringify(rsiKey(ib.rsi))) ids.push('rsi')
  return ids
}
const rsiKey = (r: RsiTerm[]) => r.map((t) => [t.term, t.soc, t.frequency]).sort()

/** Word-level tracked changes for one section, against the previous edition. */
export function trackedSection(ib: Ib, id: string) { const p = previous(ib); return wordDiff(p?.sections[id] ?? '', ib.sections[id] ?? '') }
const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)
export function trackedHtml(ib: Ib): string {
  const p = previous(ib)
  if (!p) return '<p>No previous edition to compare with.</p>'
  const body = changedSections(ib).map((id) => {
    if (id === 'rsi') { const c = classifyRsiChange(p.rsi, ib.rsi); return `<h2>7 Reference safety information (table)</h2><ul>${c.changes.map((x) => `<li>${esc(x.text)}</li>`).join('')}</ul>` }
    return `<h2>${esc(sectionLabel(id))}</h2><p>${trackedSection(ib, id).map((s) => (s.t === '=' ? esc(s.s) : s.t === '-' ? `<del>${esc(s.s)}</del>` : `<ins>${esc(s.s)}</ins>`)).join('')}</p>`
  }).join('\n')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Tracked changes, IB edition ${p.edition} to ${ib.edition}</title><style>body{font:11pt/1.5 Georgia,serif;max-width:180mm;margin:0 auto;padding:10mm}h1,h2{font-family:sans-serif}h2{font-size:12pt;margin-top:8mm}del{color:#a40000;background:#fde2e2}ins{color:#0a5d00;background:#ddf4d8;text-decoration:none}table{border-collapse:collapse;font:9pt sans-serif;width:100%}td,th{border:1px solid #999;padding:1mm;text-align:left;vertical-align:top}</style></head><body><h1>Tracked changes: edition ${p.edition} to edition ${ib.edition}</h1><p>Fictional training IB. Deleted text is struck through in red; new text is underlined in green.</p><h2>Summary of changes</h2><table><tr><th>Section</th><th>Change</th><th>Reason</th></tr>${(ib.changes ?? []).map((c) => `<tr><td>${esc(sectionLabel(c.section))}</td><td>${esc(c.change)}</td><td>${esc(c.reason)}</td></tr>`).join('')}</table>${body}</body></html>`
}

// ---------- the RSI change and what to file ----------
const CATS = ['very common', 'common', 'uncommon', 'rare', 'very rare']
const cat = (f: string) => CATS.find((c) => f.toLowerCase().startsWith(c)) ?? null
export interface RsiChange { term: string; kind: 'added' | 'removed' | 'category' | 'exposure' | 'format'; text: string }
export interface RsiClassification { substantial: boolean; changes: RsiChange[]; file: { US: { option: string; text: string }; EU: { option: string; text: string }; IN: { option: string; text: string } } }
/** Q7.16: a new term, a removed term or a frequency changing category is a substantial modification; a format change, or new exposure data within the same category, is not. */
export function classifyRsiChange(before: RsiTerm[], after: RsiTerm[]): RsiClassification {
  const changes: RsiChange[] = []
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase() || sameConcept(a, b)
  for (const t of after) {
    const o = before.find((x) => same(x.term, t.term))
    if (!o) changes.push({ term: t.term, kind: 'added', text: `${t.term} added (${t.frequency || 'no frequency'})` })
    else if (cat(o.frequency) !== cat(t.frequency)) changes.push({ term: t.term, kind: 'category', text: `${t.term}: frequency from ${o.frequency} to ${t.frequency}` })
    else if (o.frequency !== t.frequency) changes.push({ term: t.term, kind: 'exposure', text: `${t.term}: ${o.frequency} to ${t.frequency} (same category)` })
    else if (o.term !== t.term || o.soc !== t.soc) changes.push({ term: t.term, kind: 'format', text: `${o.term} written as ${t.term}${o.soc !== t.soc ? ` under ${t.soc}` : ''}` })
  }
  for (const o of before) if (!after.some((t) => same(o.term, t.term))) changes.push({ term: o.term, kind: 'removed', text: `${o.term} removed` })
  const substantial = changes.some((c) => c.kind === 'added' || c.kind === 'removed' || c.kind === 'category')
  return { substantial, changes, file: substantial ? {
    US: { option: 'info', text: 'The IB is not part of the protocol: submit the revised IB to the IND as an information amendment (312.31) and give it to every investigator (312.55). An expectedness change may also call for protocol section 2.2 and 9 updates.' },
    EU: { option: 'sm-1', text: 'A substantial modification of Part I (Q7.16), for every trial that uses this RSI, submitted together; the old RSI stays in force until it is approved (normally within about three months), and the cover letter says the RSI changes.' },
    IN: { option: 'ec', text: 'The NDCT Rules are silent on the RSI; applying ICH E6(R3), the revised IB goes to the ethics committees for approval and to CDSCO, and applies once approved.' },
  } : {
    US: { option: 'info', text: 'Submit the revised IB as an information amendment and give it to investigators; the RSI itself has not changed in substance.' },
    EU: { option: 'nsm', text: 'Not a substantial modification for the RSI (format or exposure within the category, Q7.16); the IB update is judged on its other changes.' },
    IN: { option: 'notify30', text: 'Applying ICH E6(R3): notify CDSCO and the ethics committees of the updated IB.' },
  } }
}

// ---------- the annual cycle ----------
const addDays = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) }
const addYears = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCFullYear(x.getUTCFullYear() + n); return x.toISOString().slice(0, 10) }
export interface CycleYear { year: number; start: string; dlp: string; asrDue: string; review: string | null; status: 'done' | 'due' | 'overdue' | 'future' }
/** One row per reporting year from the DSUR anchor (the IBD once authorised, else the DIBD): the data lock point, the annual safety report due 60 days later, and the IB review in that reporting year (E6(R3): at least once a year). */
export function annualCycle(ib: Ib, today: string): CycleYear[] {
  const anchor = ib.dsurAnchor || ib.dibd
  if (!anchor) return []
  const reviews = [...(ib.editions ?? []).map((e) => e.date), ib.date, ...(ib.reviews ?? []).map((r) => r.date)].filter(Boolean).sort()
  const out: CycleYear[] = []
  for (let k = 1; k < 30; k++) {
    const start = addYears(anchor, k - 1), dlp = addDays(addYears(anchor, k), -1), asrDue = addDays(dlp, 60), nextDlp = addDays(addYears(anchor, k + 1), -1)
    if (start > today) break
    const review = reviews.find((r) => r > dlp && r <= nextDlp) ?? null
    out.push({ year: k, start, dlp, asrDue, review, status: review ? 'done' : dlp >= today ? 'future' : asrDue >= today ? 'due' : 'overdue' })
  }
  return out
}

// ---------- the addendum route ----------
/** CTCG item 13: what to do with new safety information between editions. */
export function addendumRoute(a: IbAddendum): string[] {
  return a.urgency === 'urgent' ? [
    'Act at once to protect participants: an urgent safety measure (EU Article 54; US 312.30(b)(2)(ii); India: implement and inform the ethics committee and CDSCO immediately).',
    `Notify the regulators and ethics committees within 7 days${a.aware ? ` (by ${addDays(a.aware, 7)})` : ''}, listing every trial affected (CTCG items 9 and 10).`,
    'Send the Dear Investigator Letter to every investigator now, with the addendum.',
    'Follow with a substantial modification; the RSI does not change until the next annual update (Q7.16).',
    'Fold the addendum into the next edition of the IB.',
  ] : [
    'Low impact: send the Dear Investigator Letter and the addendum with the next substantial modification (CTCG item 13).',
    'Keep the RSI as it is until the next annual update (Q7.16).',
    'Fold the addendum into the next edition of the IB.',
  ]
}

// ---------- product-type prompts ----------
export const PRODUCT_PROMPTS: Record<string, { topic: string; words: RegExp; where: string }[]> = {
  small: [],
  biologic: [
    { topic: 'immunogenicity (anti-drug antibodies and their effect)', words: /immunogenicity|anti-drug antibod|\bADA\b/i, where: '4 and 5' },
    { topic: 'species relevance and tissue cross-reactivity', words: /species relevan|pharmacologically relevant species|cross-reactiv/i, where: '4.1' },
    { topic: 'a first-in-human dose from the minimal anticipated biological effect level (MABEL)', words: /MABEL|minimal anticipated biological effect/i, where: '6' },
  ],
  vaccine: [
    { topic: 'reactogenicity, local and systemic, solicited and unsolicited', words: /reactogenicity|solicited/i, where: '5.2' },
    { topic: 'the adjuvant', words: /adjuvant/i, where: '3' },
    { topic: 'the schedule', words: /schedule|dose \d|booster/i, where: '3 and 6' },
  ],
  atmp: [
    { topic: 'the vector or cell product', words: /vector|transduc|cell product/i, where: '3' },
    { topic: 'shedding', words: /shedding/i, where: '4 and 6' },
    { topic: 'persistence and insertional risk', words: /persistence|insertional|integration/i, where: '4' },
    { topic: 'long-term follow-up', words: /long-term follow-up/i, where: '6' },
  ],
  biosimilar: [
    { topic: 'the reference product and the similarity shown', words: /reference product|originator|similarity|biosimilar/i, where: '1 and 3' },
    { topic: 'immunogenicity compared with the reference product', words: /immunogenicity/i, where: '5' },
  ],
  combination: [{ topic: 'each component and how they interact', words: /component|interaction|each product/i, where: '3 and 5' }],
}

// ---------- the rules ----------
export const V_RULES = [
  { id: 'IB-V01', severity: 'medium' as const, title: 'An annual review is overdue: no edition or recorded review after a data lock point and its 60-day report window' },
  { id: 'IB-V02', severity: 'medium' as const, title: 'A new edition has no summary of changes, or a changed section is missing from it or has no reason' },
  { id: 'IB-V03', severity: 'high' as const, title: 'A substantial RSI change is treated as in force before approval, or the RSI changed twice in one reporting year' },
  { id: 'IB-V04', severity: 'medium' as const, title: 'A released edition or addendum has not gone to investigators and ethics committees, or a copy is unacknowledged after 30 days' },
  { id: 'IB-V05', severity: 'high' as const, title: 'An addendum changes the RSI, misses the 7-day notification, lists no trials, has no Dear Investigator Letter, or is not folded into the next edition' },
  { id: 'IB-V06', severity: 'high' as const, title: 'An authorised product: the SmPC is used for a new use, or the protocol does not cite the document and version it relies on' },
  { id: 'IB-P01', severity: 'low' as const, title: 'A topic the product type needs is not covered' },
]
const sev = (id: string) => V_RULES.find((r) => r.id === id)!.severity

export function versionFindings(ib: Ib, d?: ProtocolData | null, today = new Date().toISOString().slice(0, 10)): Finding[] {
  const out: Finding[] = []
  const add = (rule: string, key: string, sections: string[], text: string, fix: string) => out.push({ id: `${rule}:${key}`, rule, severity: sev(rule), sections, text, fix })
  for (const y of annualCycle(ib, today)) if (y.status === 'overdue') add('IB-V01', `y${y.year}`, ['IB'], `Reporting year ${y.year} ended at the data lock point ${y.dlp}; the annual safety report was due by ${y.asrDue}, but no IB edition or review is recorded after it.`, 'Review the IB against the new data: release a new edition, or record that the review found no change (E6(R3): at least once a year).')
  const p = previous(ib)
  if (p) {
    const changed = changedSections(ib), ch = ib.changes ?? []
    if (changed.length && !ch.length) add('IB-V02', 'none', ['IB summary of changes'], `Edition ${ib.edition} changes ${changed.length} section${changed.length === 1 ? '' : 's'} but has no summary of changes.`, 'List each change by section with its reason.')
    else for (const id of changed) if (!ch.some((c) => c.section === id)) add('IB-V02', id, ['IB summary of changes'], `${sectionLabel(id)} changed since edition ${p.edition} but is not in the summary of changes.`, 'Add the change and why it was made.')
    for (const c of ch) if (!c.reason.trim()) add('IB-V02', `reason-${c.section}`, ['IB summary of changes'], `The change to ${sectionLabel(c.section)} has no reason.`, 'Give the reason: the new data or the finding behind it.')
    const rc = classifyRsiChange(p.rsi, ib.rsi)
    if (rc.substantial) {
      for (const r of ['EU', 'IN'] as const) { const e = ib.effective?.[r]; if (e && ib.date && e <= ib.date) add('IB-V03', `early-${r}`, ['IB 7'], `The changed RSI is set to apply in ${r === 'EU' ? 'the EU' : 'India'} from ${e}, its release date, before any approval.`, `Leave the ${r === 'EU' ? 'EU' : 'India'} date empty until the ${r === 'EU' ? 'substantial modification' : 'ethics committee'} approval; the old RSI applies until then (Q7.16).`) }
      const pp = (ib.editions ?? []).find((e) => e.edition === p.edition - 1)
      if (pp && (ib.dsurAnchor || ib.dibd) && ib.date && classifyRsiChange(pp.rsi, p.rsi).substantial) {
        const yr = (dd: string) => annualCycle({ ...ib, editions: [], reviews: [] }, dd).length
        if (yr(p.date) === yr(ib.date)) add('IB-V03', 'twice', ['IB 7'], `The RSI changed in edition ${p.edition} and again in edition ${ib.edition}, within the same reporting year.`, 'Change the RSI once a year, with the annual update; put urgent information in other sections by addendum (Q7.16).')
      }
    }
  }
  const dist = ib.distribution ?? []
  for (const e of ib.date && (ib.editions ?? []).length ? [{ edition: ib.edition, date: ib.date }] : []) {
    const sent = dist.filter((x) => x.edition === e.edition && !x.addendum)
    if (!sent.some((x) => x.role === 'investigator') || !sent.some((x) => x.role === 'ethics committee')) add('IB-V04', `ed${e.edition}`, ['IB distribution'], `Edition ${e.edition} (released ${e.date}) has not been sent to ${!sent.some((x) => x.role === 'investigator') ? 'any investigator' : 'any ethics committee'}.`, 'Send it to every investigator and ethics committee and record when they acknowledge it (US 312.55; E6(R3)).')
  }
  for (const x of dist) if (x.sent && !x.acknowledged && addDays(x.sent, 30) < today) add('IB-V04', `ack-${x.id}`, ['IB distribution'], `${x.recipient} (${x.site}) has not acknowledged ${x.addendum ? `addendum ${x.addendum}` : `edition ${x.edition}`} sent on ${x.sent}.`, 'Follow up and record the acknowledgement.')
  for (const a of ib.addenda ?? []) {
    if ('rsiIntro' in a.sections) add('IB-V05', `${a.id}-rsi`, ['IB addendum'], `Addendum ${a.id} changes section 7.`, 'The RSI is not changed between annual updates; put the information in other sections (Q7.16).')
    if (a.urgency === 'urgent' && (!a.usmNotified || (a.aware && a.usmNotified > addDays(a.aware, 7)))) add('IB-V05', `${a.id}-7d`, ['IB addendum'], `Urgent addendum ${a.id}: ${a.usmNotified ? `notified on ${a.usmNotified}, more than 7 days after ${a.aware}` : 'no notification of the urgent safety measure recorded'}.`, 'Notify the regulators and ethics committees within 7 days, then follow with a substantial modification (CTCG item 10).')
    if (!a.trials.length) add('IB-V05', `${a.id}-trials`, ['IB addendum'], `Addendum ${a.id} lists no trials.`, 'List every trial the information affects (CTCG item 9).')
    if (!a.dilSent) add('IB-V05', `${a.id}-dil`, ['IB addendum'], `Addendum ${a.id} has no Dear Investigator Letter.`, a.urgency === 'urgent' ? 'Send the letter to every investigator now.' : 'Send it with the next substantial modification (CTCG item 13).')
    if (a.foldedInto === null && ib.date && a.date && ib.date > a.date && ib.edition > 1 && previous(ib) && previous(ib)!.date < a.date) add('IB-V05', `${a.id}-fold`, ['IB addendum'], `Edition ${ib.edition} was released after addendum ${a.id} but does not include it.`, 'Fold the addendum into the new edition.')
    if (a.date && !dist.some((x) => x.addendum === a.id && x.role === 'investigator')) add('IB-V04', `${a.id}-sent`, ['IB distribution'], `Addendum ${a.id} has not been sent to any investigator.`, 'Send it with the Dear Investigator Letter and record it.')
  }
  if (ib.stage === 'authorised') {
    const s = ib.smpc, t = d ? [d.narrative['9.2'] ?? '', d.statements.IB ?? '', d.narrative['2.2.1'] ?? ''].join(' ') : ''
    const newUse = !!d && !!s && differsFromLicence(d, s)
    if (ib.basis === 'smpc' && newUse) add('IB-V06', 'new-use', ['IB', 'protocol 9.2'], `The trial studies a use the SmPC does not cover (${s!.indication}${s!.population ? `; ${s!.population}` : ''}), yet relies on the SmPC.`, 'An authorised product studied for a new use needs an IB for that use (E6(R3)); write one, and cite it.')
    if (d && ib.basis === 'smpc' && s && !(new RegExp(`SmPC[^.]{0,80}${s.version.replace(/\./g, '\\.')}|${s.version.replace(/\./g, '\\.')}[^.]{0,40}SmPC`, 'i').test(t))) add('IB-V06', 'cite-smpc', ['protocol 9.2'], `The protocol does not cite the SmPC version ${s.version} as its reference safety information.`, `Cite "section 4.8 of the SmPC, version ${s.version} (${s.date})" in 9.2.`)
    if (d && ib.basis === 'ib' && /SmPC/i.test(d.narrative['9.2'] ?? '') && citedEdition(d) === null) add('IB-V06', 'cite-ib', ['protocol 9.2'], 'The trial relies on an IB, but 9.2 cites the SmPC.', `Cite section 7 of the IB, edition ${ib.edition}, in 9.2.`)
  }
  const prompts = PRODUCT_PROMPTS[ib.productType ?? 'small'] ?? [], text = Object.values(ib.sections).join(' ')
  for (const pr of prompts) if (pr.words.source.includes('MABEL') ? ib.stage === 'fih' && !pr.words.test(text) : !pr.words.test(text)) add('IB-P01', pr.topic.replace(/^(a|an|the) /, '').split(' ')[0], [`IB ${pr.where}`], `For a ${ib.productType} product the IB should cover ${pr.topic}.`, `Add it to section ${pr.where}.`)
  return out
}

/** The trial's use differs from the SmPC: another indication or population. */
export function differsFromLicence(d: ProtocolData, s: SmpcBasis): boolean {
  const cond = (d.design['Population Diagnosis or Condition'] ?? '').toLowerCase(), lic = `${s.indication} ${s.population}`.toLowerCase()
  const words = cond.split(/[^a-z]+/).filter((w) => w.length > 4)
  const ageOut = /adult/.test(lic) && d.facts.ageMin > 0 && d.facts.ageMin < 18
  return ageOut || (words.length > 0 && words.filter((w) => lic.includes(w)).length < Math.ceil(words.length / 2))
}

