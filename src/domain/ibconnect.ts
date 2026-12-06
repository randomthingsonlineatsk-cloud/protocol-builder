// Phase IB-E: the Investigator's Brochure leaves the Protocol Builder.
//   protocol-builder/ib            the IB as a document, for the eCTD Dossier Builder (US IND 1.14.4.1)
//   protocol-builder/rsi           the RSI with its versions, for the pharmacovigilance apps (rsi.ts)
//   protocol-builder/dsur-inputs   what the annual safety report (DSUR, ICH E2F) takes from the IB
//   protocol-builder-ib-handoff    the pharmolecule hub's journey step "Write the Investigator's Brochure"
//   the application bundle         gains the IB or the SmPC it relies on (bundle.ts)
// and the "Investigator's Brochure writer" badge with its Skills Passport record.
import type { Project } from './types'
import type { Ib } from './ib'
import { ibFindings } from './ib'
import { current, protocolId } from './project'
import { ibHtml, ibDocFindings, highestDose, exposed } from './ibdoc'
import { rsiFindings, rsiInForce, rsiFile, type Region } from './rsi'
import { consistencyFindings } from './consistency'
import { versionFindings, annualCycle } from './ibversions'
import { findTerm } from './ibterms'
import { hash, PASSPORT_KIND, APP_URL } from './certificate'
import { IB_MISSIONS } from './missions'
import { IB_LESSONS } from './ibmissions'

export const IB_FILE = 'protocol-builder/ib' as const
export const DSUR_FILE = 'protocol-builder/dsur-inputs' as const
export const IB_HANDOFF = 'protocol-builder-ib-handoff' as const
const NOTICE = 'Training only. Fictional product, sponsor and studies.'

export function allIbFindings(p: Project) {
  const ib = p.ib!, d = current(p)
  return [...ibFindings(p), ...ibDocFindings(ib, d), ...rsiFindings(ib, d), ...consistencyFindings(ib, d), ...versionFindings(ib, d)]
}
const counts = (fs: { severity: string }[]) => ({ high: fs.filter((f) => f.severity === 'high').length, medium: fs.filter((f) => f.severity === 'medium').length, low: fs.filter((f) => f.severity === 'low').length })

/** The IB as a document for the eCTD Dossier Builder: placed in 1.14.4.1 of a US IND sequence. */
export function ibFile(p: Project) {
  const ib = p.ib!, d = current(p), fr = ib.front
  return {
    format: IB_FILE, schema: 1, exportedUtc: new Date().toISOString(), notice: NOTICE,
    learner: { userId: p.userId, classId: p.classId },
    product: { id: ib.productId, name: fr?.productName ?? ib.productId, code: fr?.code ?? '', sponsor: fr?.sponsor ?? '', type: ib.productType ?? 'small', stage: ib.stage ?? 'late' },
    edition: ib.edition, editionReplaced: fr?.editionReplaced ?? null, releaseDate: ib.date, dataCutoff: fr?.dataCutoff ?? '',
    basis: ib.stage === 'authorised' && ib.basis === 'smpc' ? { kind: 'smpc', ...ib.smpc } : { kind: 'ib' },
    ectd: { region: 'US', section: '1.14.4.1', title: `Investigator's Brochure - ${fr?.productName ?? ib.productId} (Edition ${ib.edition})`, fileName: `investigators-brochure-edition-${ib.edition}.pdf` },
    rsi: ib.rsi.map((t) => ({ term: t.term, soc: t.soc, frequency: t.frequency })),
    // the adverse drug reaction tables (section 7): the terms the writer judged to be ADRs, n by group; for the Labelling Workbench's CCDS view
    adr: (ib.adr ?? []).map((t) => ({ study: t.study, title: t.title, population: t.population, groups: t.groups, rows: t.rows.filter((r) => t.adr.includes(r.pt)).map((r) => ({ soc: r.soc, pt: r.pt, n: r.n })) })),
    findings: counts(allIbFindings(p)),
    citedBy: { protocol: protocolId(p), edition: citedOf(p) },
    html: ibHtml(ib, d),
  }
}
const citedOf = (p: Project) => { const m = /(?:investigator['’]s brochure|\bIB\b)[^.]{0,80}?edition\s*(\d+)/i.exec([current(p).statements.IB ?? '', current(p).narrative['9.2'] ?? ''].join(' ')); return m ? Number(m[1]) : null }

/**
 * What the DSUR takes from the IB for one reporting year (ICH E2F): the RSI in force at the start
 * of the period in each region, the RSI changes during it, cumulative exposure, and the cumulative
 * table of serious adverse reactions from the serious adverse event listings.
 */
export function dsurInputs(ib: Ib, year: number) {
  const y = annualCycle(ib, '9999-12-31')[year - 1]
  if (!y) throw new Error('Set the development international birth date (or the date the DSUR follows) first.')
  const regions: Region[] = ['US', 'EU', 'IN']
  const atStart = Object.fromEntries(regions.map((r) => { const v = rsiInForce(ib, y.start, r); return [r, v ? { edition: v.edition, terms: v.terms.map((t) => t.term) } : null] }))
  const versions = [...(ib.rsiHistory ?? []), { edition: ib.edition, effective: ib.effective ?? {}, terms: ib.rsi }]
  const changes = versions.flatMap((v) => regions.filter((r) => v.effective[r] && v.effective[r]! > y.start && v.effective[r]! <= y.dlp).map((r) => ({ region: r, edition: v.edition, from: v.effective[r]!, terms: v.terms.map((t) => t.term) })))
  const sar = new Map<string, { soc: string; pt: string; byArm: Record<string, number>; total: number }>()
  for (const t of ib.adr ?? []) for (const c of t.sae ?? []) {
    if (!c.related || /placebo|vehicle|control/i.test(c.arm)) continue
    const term = findTerm(c.pt), pt = term?.pt ?? c.pt, row = sar.get(pt) ?? { soc: term?.soc ?? '', pt, byArm: {}, total: 0 }
    row.byArm[c.arm] = (row.byArm[c.arm] ?? 0) + 1; row.total++; sar.set(pt, row)
  }
  return {
    format: DSUR_FILE, schema: 1, exportedUtc: new Date().toISOString(), notice: NOTICE,
    product: { id: ib.productId, name: ib.front?.productName ?? ib.productId, code: ib.front?.code ?? '' },
    dibd: ib.dibd, dsurFollows: ib.dsurAnchor ? { basis: 'IBD', date: ib.dsurAnchor } : { basis: 'DIBD', date: ib.dibd }, period: { year, start: y.start, dataLockPoint: y.dlp, reportDue: y.asrDue },
    rsiAtStart: atStart,
    rsiChangesDuringPeriod: changes,
    ibEditionsInPeriod: [...(ib.editions ?? []).map((e) => ({ edition: e.edition, date: e.date })), { edition: ib.edition, date: ib.date }].filter((e) => e.date && e.date > y.start && e.date <= y.asrDue),
    exposure: { cumulative: (ib.adr ?? []).reduce((s, t) => s + exposed(t), 0), byStudy: (ib.adr ?? []).map((t) => ({ study: t.study, table: t.title, exposed: exposed(t) })) },
    cumulativeSeriousAdverseReactions: [...sar.values()].sort((a, b) => a.soc.localeCompare(b.soc) || a.pt.localeCompare(b.pt)),
    note: 'Region 7 of the DSUR (ICH E2F) lists the RSI in effect at the start of the period; changes during the period are described in section 2.',
  }
}

/** The hand-off for the hub's journey step: the IB that VERDANT-1 cites. */
export function ibHandoff(p: Project) {
  const ib = p.ib!, d = current(p), fs = allIbFindings(p), bf = ibFindings(p)
  const rf = rsiFindings(ib, d)
  return {
    format: IB_HANDOFF, schema: 1, exportedUtc: new Date().toISOString(), app: { name: 'Protocol Builder', url: APP_URL },
    learner: { userId: p.userId, classId: p.classId },
    protocol: { id: protocolId(p), version: d.title['Version Number'] ?? '', source: p.source, project: p.name, citesEdition: citedOf(p), highestDose: highestDose(d), risksText: d.narrative['2.2.1'] ?? '' },
    ib: { product: ib.productId, edition: ib.edition, released: ib.date, dataCutoff: ib.front?.dataCutoff ?? '', maxHumanDose: ib.maxHumanDose, rsi: ib.rsi.map((t) => ({ term: t.term, frequency: t.frequency })) },
    checks: {
      rsiHigh: rf.filter((f) => f.severity === 'high').length,
      rsiNotInRisks: bf.filter((f) => f.rule === 'PB-B02').map((f) => f.id.split(':')[1]),
      doseAboveIb: bf.some((f) => f.rule === 'PB-B03'),
      editionMismatch: bf.some((f) => f.rule === 'PB-B01'),
      ...counts(fs),
    },
    rsiFile: rsiFile(ib),
  }
}

// ---------- the badge ----------
export const IB_APP_ID = 'protocol-builder-ib'
export const IB_REQUIRED = ['M16', 'M17', 'M18', 'M19']
export interface IbCert { eligible: boolean; distinction: boolean; basis: string; code: string; criteria: { label: string; met: boolean }[]; best: Record<string, { score: number; level: string } | undefined>; quizzes: number; drill: number | null }
/** "Investigator's Brochure writer": M16 to M19 and the three IB lessons; distinction with M20, M21 and the drill at 80. */
export function ibCertificate(projects: Project[], quiz: Record<string, boolean>, drill: number | null, learner: { name: string; userId: string }): IbCert {
  const best: IbCert['best'] = {}
  for (const m of IB_MISSIONS) {
    const r = projects.filter((p) => p.mission?.id === m.id && p.mission.submittedUtc).sort((a, b) => (b.mission!.score ?? 0) - (a.mission!.score ?? 0))[0]?.mission
    best[m.id] = r ? { score: r.score ?? 0, level: r.level ?? 'not yet' } : undefined
  }
  const passed = (id: string) => !!best[id] && best[id]!.level !== 'not yet'
  const quizzes = IB_LESSONS.filter((l) => quiz[l.id]).length
  const criteria = [
    ...IB_REQUIRED.map((id) => ({ label: `${id} ${IB_MISSIONS.find((m) => m.id === id)?.title ?? ''} passed`, met: passed(id) })),
    { label: `All ${IB_LESSONS.length} IB lesson quizzes passed`, met: quizzes === IB_LESSONS.length },
  ]
  const eligible = criteria.every((c) => c.met)
  const distinction = eligible && passed('M20') && passed('M21') && (drill ?? 0) >= 80
  const basis = `${learner.name.trim().toLowerCase()}|${IB_MISSIONS.filter((m) => passed(m.id)).map((m) => `${m.id}:${best[m.id]!.score}:${best[m.id]!.level}`).join(',')}|quiz:${quizzes}/${IB_LESSONS.length}|drill:${drill ?? 0}|${learner.userId}`
  const h = hash(basis).slice(-10).toUpperCase()
  return { eligible, distinction, basis, code: `IBW-${h.slice(0, 5)}-${h.slice(5)}`, criteria, best, quizzes, drill }
}
const sealOf = (rec: object) => { const { seal: _s, ...rest } = rec as Record<string, unknown>; void _s; return hash(JSON.stringify(rest)) }
export function ibPassportRecord(c: IbCert, learner: { name: string; userId: string }, issued = new Date().toISOString().slice(0, 10)) {
  const rec = { kind: PASSPORT_KIND, schema: 1, app: IB_APP_ID, appName: "Protocol Builder: Investigator's Brochure writer", certificate: c.distinction ? "Investigator's Brochure writer (ICH E6(R3) Appendix A), with distinction" : "Investigator's Brochure writer (ICH E6(R3) Appendix A)", appUrl: APP_URL, name: learner.name.trim(), userId: learner.userId, issued, alg: 'cyrb53', basis: c.basis, code: c.code, criteria: c.criteria, distinction: c.distinction }
  return { ...rec, seal: sealOf(rec) }
}
const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!)
export function ibCertificateHtml(c: IbCert, learner: { name: string }, issued = new Date().toISOString().slice(0, 10)) {
  const rows = IB_MISSIONS.map((m) => `<tr><td>${m.id}</td><td>${esc(m.title)}</td><td>${c.best[m.id] ? `${c.best[m.id]!.score} (${c.best[m.id]!.level})` : '—'}</td></tr>`).join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Badge: Investigator's Brochure writer</title><style>body{font-family:Georgia,serif;max-width:46rem;margin:3rem auto;padding:2rem;border:6px double #333;color:#111}h1{font-size:1.6rem}table{border-collapse:collapse;width:100%;font:10pt sans-serif}td{border-bottom:1px solid #ccc;padding:4px}.n{font:9pt sans-serif;color:#555}</style></head><body>
<p class="n">Protocol Builder · training badge</p><h1>Investigator's Brochure writer${c.distinction ? ', with distinction' : ''}</h1>
<p>This certifies that <b>${esc(learner.name)}</b> wrote, checked and kept current Investigator's Brochures in the ICH E6(R3) Appendix A structure: nonclinical tables and exposure margins, reference safety information checked against the EU CTR Q&A, the IB against its data and protocols, annual updates, addenda and distribution.</p>
<table>${rows}<tr><td></td><td>IB lesson quizzes</td><td>${c.quizzes} passed</td></tr><tr><td></td><td>Expectedness drill</td><td>${c.drill ?? '—'}</td></tr></table>
<p>Issued ${issued}. Verification code: <code>${c.code}</code></p>
<p class="n">Check it on the Regulatory Skills Passport: https://randomthingsonlineatsk-cloud.github.io/pharmolecule/passport.html. Portfolio badge from a training app. Not an accreditation. All products, sponsors and studies are fictional.</p>
<p class="n">Built by Khan Gulrez Shagufa Fazal Ahmed.</p></body></html>`
}
