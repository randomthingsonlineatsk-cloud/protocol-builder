// Phase IB-C: the IB checked against its sources and against each protocol that uses it.
//   Against the nonclinical records: every NOAEL (IB-C01) and every study's species and duration
//   (IB-C02) the text states; the margins are recomputed by IB-C03 in ibdoc.ts.
//   Against the clinical data: PK values against the human exposure record (IB-C04), adverse
//   reaction percentages against the study tables (IB-C05), the highest dose given (IB-C06).
//   Against the protocol: a dose the nonclinical margins do not support (IB-C07), a population the
//   IB has no data for (IB-C08), safety monitoring the IB asks for and the protocol lacks (IB-C09).
//   Within the IB: every expected reaction named in the guidance and the safety section (IB-C10)
//   and given advice on recognising and managing it (IB-C11).
// The text checks read numbers the way a reviewer would, sentence by sentence; they are
// deliberately narrow, so a finding is a real disagreement. Every product is fictional.
import type { Finding, ProtocolData } from './types'
import type { Ib } from './ib'
import { renderText, TOX_HEADINGS, ibMargins, highestDose } from './ibdoc'
import { findTerm, IB_TERMS } from './ibterms'
import { termData } from './rsi'

export const C_RULES = [
  { id: 'IB-C01', severity: 'high' as const, title: 'A NOAEL in the text is not the one in the study records' },
  { id: 'IB-C02', severity: 'medium' as const, title: 'A study is described with a species or duration the records do not have' },
  { id: 'IB-C03', severity: 'high' as const, title: 'A stated exposure margin, or the starting dose, does not match the margins recomputed from the records' },
  { id: 'IB-C04', severity: 'high' as const, title: 'A Cmax, AUC or half-life in the text is not the one in the human exposure record' },
  { id: 'IB-C05', severity: 'high' as const, title: 'An adverse reaction percentage in the text is not the one in the study tables' },
  { id: 'IB-C06', severity: 'medium' as const, title: 'The highest dose given to humans is lower than a dose in the IB\'s own study tables' },
  { id: 'IB-C07', severity: 'high' as const, title: 'The protocol\'s highest dose is above what the nonclinical margins support' },
  { id: 'IB-C08', severity: 'medium' as const, title: 'The protocol includes a population the IB has no data for, without a rationale' },
  { id: 'IB-C09', severity: 'medium' as const, title: 'The IB asks for safety monitoring the protocol does not schedule' },
  { id: 'IB-C10', severity: 'medium' as const, title: 'An expected reaction is not named in the guidance (section 6) or the safety section (5.2)' },
  { id: 'IB-C11', severity: 'low' as const, title: 'The guidance names an expected reaction without saying how to recognise or manage it' },
]
const sev = (id: string) => C_RULES.find((r) => r.id === id)!.severity
const sentences = (t: string) => t.replace(/(\d)\.(\d)/g, '$1․$2').split(/(?<=[.;])\s+/).map((s) => s.replace(/․/g, '.'))
const SPECIES = /\b(rat|mouse|mice|dog|monkey|rabbit|minipig|hamster)s?\b/gi
const sp = (w: string) => { const x = w.toLowerCase().replace(/s$/, ''); return x === 'mice' ? 'mouse' : x }
const close = (a: number, b: number, tol: number) => Math.abs(a - b) <= Math.max(tol * Math.abs(b), 1e-9)

/** Names under which a term may appear in prose: the preferred term, its synonyms, the same concept, and "raised ALT" forms. */
export function namesOf(term: string): string[] {
  const t = findTerm(term), base = t ? IB_TERMS.filter((x) => x.concept === t.concept).flatMap((x) => [x.pt, ...x.synonyms]) : [term]
  const out = new Set(base.map((n) => n.toLowerCase()))
  for (const n of [...out]) {
    const m = n.match(/^(.*) (increased|decreased)$/)
    if (m) { out.add(`${m[2]} ${m[1]}`); out.add(`${m[2] === 'increased' ? 'raised' : 'low'} ${m[1]}`); if (/aminotransferase/.test(m[1])) out.add(m[1].includes('alanine') ? 'alt' : 'ast') }
  }
  return [...out].filter((n) => n.length > 2)
}
const mentions = (text: string, term: string) => { const low = text.toLowerCase(); return namesOf(term).some((n) => new RegExp(`(^|[^a-z])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(low)) }

const MANAGE = /monitor|stop|discontinu|interrupt|treat|\bmanage(?!able)|management|screen|test|check|reduce|withhold|avoid|advise|tell|report|measure|lie down|sit down|dose/i
const MONITORING: { name: string; ib: RegExp; protocol: RegExp }[] = [
  { name: 'liver tests', ib: /liver tests?|\bALT\b|transaminase|bilirubin/i, protocol: /\bALT\b|liver|chemistry|aminotransferase/i },
  { name: 'ECGs', ib: /\bECGs?\b|electrocardiogram|\bQTc?\b/i, protocol: /\bECG\b|electrocardiogram/i },
  { name: 'blood counts', ib: /blood counts?|neutrophil|lymphocyte|haematology|platelet/i, protocol: /haematology|blood count|neutrophil|lymphocyte|\bCBC\b/i },
  { name: 'pregnancy tests', ib: /pregnancy tests?/i, protocol: /pregnancy/i },
  { name: 'hepatitis B tests', ib: /HBV DNA|HBsAg|anti-HBc/i, protocol: /HBV|hepatitis B|serology/i },
  { name: 'blood pressure', ib: /blood pressure|orthostatic/i, protocol: /vital signs|blood pressure/i },
  { name: 'potassium', ib: /potassium/i, protocol: /potassium|electrolytes/i },
  { name: 'glucose', ib: /blood glucose|glucose (?:monitoring|levels?)|hypoglycaemia monitoring/i, protocol: /glucose/i },
  { name: 'renal function', ib: /creatinine|renal function|kidney function|eGFR/i, protocol: /creatinine|renal|eGFR/i },
]

export function consistencyFindings(ib: Ib, d?: ProtocolData | null): Finding[] {
  const out: Finding[] = []
  const add = (rule: string, key: string, sections: string[], text: string, fix: string) => out.push({ id: `${rule}:${key}`, rule, severity: sev(rule), sections, text, fix })
  const S = (id: string) => renderText(ib, ib.sections[id] ?? '')
  const studies = (ib.nonclinical ?? []).filter((s) => s.status === 'complete')
  const toxIds = ['summary', 'tox', ...TOX_HEADINGS.map((h) => h.id), 'guidance']

  // IB-C01 and IB-C02: against the nonclinical records
  if (studies.length) for (const id of toxIds) for (const s of sentences(S(id))) {
    const i = s.search(/NOAELs?/)
    if (i >= 0) {
      const last = s.toLowerCase().lastIndexOf('mg/kg')
      if (last > i) {
        const seg = s.slice(i, last + 5), species = [...s.matchAll(SPECIES)].map((m) => sp(m[1]))
        const pool = studies.filter((x) => x.noael !== null && (!species.length || species.includes(sp(x.species))))
        for (const m of seg.matchAll(/(\d+(?:\.\d+)?)(?![\d.]*\s*(?:-?\s*weeks?|-?\s*months?|%|times|-fold|hours?))/g)) {
          const v = Number(m[1])
          if (pool.length && !pool.some((x) => x.noael === v)) add('IB-C01', `${id}-${v}`, [`IB ${id}`], `The IB gives a NOAEL of ${v} mg/kg${species.length ? ` (${[...new Set(species)].join(', ')})` : ''}; the records give ${[...new Set(pool.map((x) => `${x.noael} (${x.species}, ${x.duration})`))].join('; ')}.`, 'Take the NOAEL from the study record, or insert it as a linked number.')
        }
      }
    }
    for (const m of s.matchAll(/(\d+)[- ](week|month)s?\b[^.;]{0,30}?\b(rat|mouse|mice|dog|monkey|rabbit|minipig)s?\b/gi)) {
      const n = Number(m[1]), unit = m[2].toLowerCase(), species = sp(m[3])
      const every = ib.nonclinical ?? []
      const ok = every.some((x) => sp(x.species) === species && new RegExp(`\\b${n}\\s*${unit}s?\\b`, 'i').test(x.duration))
      const inTitle = every.some((x) => new RegExp(`\\b${n}-${unit}`, 'i').test(x.title) && new RegExp(species === 'mouse' ? 'mice|mouse' : species, 'i').test(x.title))
      if (!ok && !inTitle) add('IB-C02', `${id}-${n}${unit}-${species}`, [`IB ${id}`], `The IB describes a ${n}-${unit} study in ${species === 'mouse' ? 'mice' : `${species}s`}; the records have ${every.filter((x) => sp(x.species) === species).map((x) => `${x.duration} (${x.id})`).join(', ') || `no ${species} study`}.`, 'Describe the study as the record has it, or add the missing record.')
    }
  }

  // IB-C04: PK values against the human exposure record
  const h = ib.human
  if (h) for (const id of ['humanpk', 'summary', 'guidance']) for (const s of sentences(S(id))) {
    const doses = [...s.matchAll(/(\d+(?:\.\d+)?)\s*mg\b/g)].map((m) => Number(m[1]))
    if (doses.length && !doses.includes(h.dose)) continue
    const check = (label: string, re: RegExp, ref: number | null | undefined, unit: string) => {
      if (!ref) return
      for (const m of s.matchAll(re)) { const v = Number(m[1].replace(/,/g, '')); if (!close(v, ref, 0.1)) add('IB-C04', `${id}-${label}-${v}`, [`IB ${id}`], `The IB gives ${label} ${v} ${unit}; the human exposure record (${h.basis}, ${h.dose} ${h.unit}) gives ${ref} ${unit}.`, `Use the value from ${h.basis}, or say which dose and study the number comes from.`) }
    }
    check('Cmax', /Cmax[^.;\d]{0,40}?(\d[\d,]*(?:\.\d+)?)\s*ng\/mL/gi, h.cmax, 'ng/mL')
    check('AUC', /AUC[^.;\d]{0,40}?(\d[\d,]*(?:\.\d+)?)\s*ng\s*[·.*]?\s*h\/mL/gi, h.auc, 'ng·h/mL')
    check('half-life', /half-life[^.;\d]{0,30}?(\d+(?:\.\d+)?)\s*(?:hours|h)\b/gi, h.halfLife, 'hours')
  }

  // IB-C05: adverse reaction percentages against the study tables
  if ((ib.adr ?? []).length) for (const id of ['humansafety', 'summary']) for (const s of sentences(S(id))) {
    const terms = IB_TERMS.filter((t) => !t.vague && mentions(s, t.pt))
    if (terms.length !== 1) continue
    const pcts = [...s.matchAll(/(\d+(?:\.\d+)?)\s*%/g)].map((m) => ({ v: Number(m[1]), placebo: /placebo/i.test(s.slice(m.index! + m[0].length, m.index! + m[0].length + 20)) || /vs\.?\s*$|versus\s*$|against\s*$/i.test(s.slice(0, m.index!).trimEnd().slice(-10)) }))
    if (!pcts.length) continue
    const td = termData(ib, terms[0].pt)
    if (!td) continue
    pcts.forEach((p, k) => {
      const isPlacebo = p.placebo || (k > 0 && pcts.length === 2)
      const ref = isPlacebo ? td.placeboPct : td.pct
      if (ref !== null && Math.abs(p.v - ref) > 1.5) add('IB-C05', `${id}-${terms[0].pt}-${k}`, [`IB ${id}`], `The IB gives ${terms[0].pt.toLowerCase()} in ${p.v}%${isPlacebo ? ' on placebo' : ''}; the study tables give ${ref.toFixed(1)}%${isPlacebo ? ' on placebo' : ` on ${ib.front?.productName || 'the product'}`} (${td.tables.join(', ')}).`, 'Take the percentage from the adverse reaction table, or insert it as a linked number.')
    })
  }

  // IB-C06: highest dose given
  const tableDoses = (ib.adr ?? []).flatMap((t) => t.groups.map((g) => { const m = g.name.match(/(\d+(?:\.\d+)?)\s*mg/i); return m ? { dose: Number(m[1]), study: t.study } : null }).filter((x): x is { dose: number; study: string } => !!x))
  const top = tableDoses.sort((a, b) => b.dose - a.dose)[0]
  if (top && ib.maxHumanDose.unit === 'mg' && top.dose > ib.maxHumanDose.value) add('IB-C06', 'max', ['IB title page', 'IB 5'], `The IB says the highest dose given to humans is ${ib.maxHumanDose.value} mg, but ${top.study} gave ${top.dose} mg.`, 'Correct the highest dose; the protocol checks (PB-B03) depend on it.')

  if (d) {
    // IB-C07: the protocol dose against the margins
    const m = ibMargins(ib, d), repeat = m.rows.filter((r) => studies.find((x) => x.id === r.study)?.type === 'repeat').sort((a, b) => a.hedMg - b.hedMg)[0]
    const hd = highestDose(d, ib.human?.unit ?? 'mg')
    if (repeat && hd && repeat.doseMargin !== null && repeat.doseMargin < 1 && (repeat.aucMargin === null || repeat.aucMargin < 1)) add('IB-C07', 'dose', ['protocol 6.1', 'IB 4.3'], `The protocol goes up to ${hd} mg, above the human equivalent dose of the most sensitive species' NOAEL (${repeat.hedMg} mg, ${repeat.species}, ${repeat.study})${repeat.aucMargin !== null ? ` and above its exposure (margin ${repeat.aucMargin})` : ''}.`, 'Lower the dose, or add the clinical exposure data and the justification to the IB and the protocol.')
    // IB-C08: populations the IB has no data for
    const all = Object.values(ib.sections).join(' ')
    if (d.facts.ageMin > 0 && d.facts.ageMin < 18 && !/paediatric|pediatric|children|adolescent|juvenile/i.test(all) && !/juvenile|paediatric|pediatric/i.test(d.narrative['5.1'] ?? '')) add('IB-C08', 'children', ['protocol 5.1', 'IB'], `The protocol enrols participants from age ${d.facts.ageMin}, but the IB has no data in children or juvenile animals.`, 'Add the juvenile toxicity and paediatric data to the IB, or give the rationale in protocol 5.1, or raise the minimum age.')
    if (!/hepatic impairment|liver impairment/i.test(all) && !d.criteria.some((c) => c.category === 'Exclusion' && /hepat|liver|\bALT\b|\bAST\b|bilirubin|Child-Pugh/i.test(c.text))) add('IB-C08', 'hepatic', ['protocol 5.3', 'IB 5.1'], 'The protocol does not exclude hepatic impairment, and the IB has no data in it.', 'Exclude participants with hepatic impairment (for example ALT above a limit), or add the hepatic impairment data to the IB.')
    // IB-C09: monitoring the IB asks for
    const guidance = S('guidance'), procs = d.procedures.map((p) => `${p.name} ${p.concept}`).join(' | ')
    for (const mm of MONITORING) if (mm.ib.test(guidance) && !mm.protocol.test(procs)) add('IB-C09', mm.name, ['IB 6', 'protocol 1.3'], `The IB's guidance asks investigators to watch ${mm.name}, but the protocol's schedule has no such assessment.`, `Add ${mm.name} to the schedule of activities, or correct the IB if the precaution no longer applies.`)
  }

  // IB-C10 and IB-C11: expected reactions in the guidance and the safety section
  const guide = S('guidance'), safety = S('humansafety')
  for (const t of ib.rsi) {
    if (!t.term.trim()) continue
    const inGuide = mentions(guide, t.term), inSafety = mentions(safety, t.term) || (ib.adr ?? []).some((a) => a.adr.some((x) => namesOf(t.term).includes(x.toLowerCase())))
    if (!inGuide || !inSafety) { add('IB-C10', t.term, [!inGuide ? 'IB 6' : 'IB 5.2'], `"${t.term}" is in the RSI but not named in ${[!inGuide && 'the guidance for the investigator (6)', !inSafety && 'the safety section (5.2)'].filter(Boolean).join(' or ')}.`, 'Every expected reaction is described in 5.2 and in the guidance, which tells the investigator how to recognise and manage it.'); continue }
    const ss = sentences(guide), k = ss.findIndex((x) => mentions(x, t.term))
    if (k >= 0 && !MANAGE.test(ss[k]) && !MANAGE.test(ss[k + 1] ?? '')) add('IB-C11', t.term, ['IB 6'], `The guidance names "${t.term}" but says nothing about recognising or managing it.`, 'Say what to watch for, what to do (monitor, interrupt, treat) and when to stop.')
  }
  return out
}
