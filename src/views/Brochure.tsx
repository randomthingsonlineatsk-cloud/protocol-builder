import { useRef, useState } from 'react'
import { useStore } from '../state'
import { current } from '../domain/project'
import { IB_SECTIONS, IB_RULES, blankIb, ibFromLibrary, ibFindings, citedEdition, hrpIb, type Ib } from '../domain/ib'
import { glvIb } from '../domain/glyvantra'
import { ibFile, dsurInputs, ibHandoff } from '../domain/ibconnect'
import { rsiFile as rsiFileOf } from '../domain/rsi'
import { PRODUCTS } from '../domain/examples'
import { BUNDLED_NC, NC_HEAD, NC_TYPES, ncTableRows, readNcRecords } from '../domain/nonclinical'
import { E6_REF, IB_DOC_RULES, MARGIN_HEAD, REGION_NOTES, STAGES, TOX_HEADINGS, addLink, adrRows, blankFront, exposed, highestDose, ibDocFindings, ibHtml, ibMargins, marginRows, readStudyOutputs, refreshLinks, renderText, resolve, staleLinks, startingDose, summaryLength, WORDS_PER_PAGE, type LinkSource } from '../domain/ibdoc'
import { download } from '../domain/store'
import { protocolId as protocolIdOf } from '../domain/project'
import { Btn, Panel, Pill, Select, Table, Tabs, TextArea, inputCls } from './ui'
import { RSI_RULES, PRODUCT_TYPES, REGIONS, candidates, dataFrequency, expectedness, rsiFile, rsiFindings, termData, usListed, type SafetyCase } from '../domain/rsi'
import { IB_TERMS, TERMS_NOTE, findTerm } from '../domain/ibterms'
import { addToRsi, openProposals, parseRsiChange } from '../domain/aggregate'
import { C_RULES, consistencyFindings } from '../domain/consistency'
import { V_RULES, PRODUCT_PROMPTS, versionFindings, annualCycle, startEdition, releaseEdition, previous, changedSections, sectionLabel, trackedSection, trackedHtml, classifyRsiChange, addendumRoute, differsFromLicence, type IbAddendum } from '../domain/ibversions'

type Tab = 'document' | 'nonclinical' | 'clinical' | 'rsi' | 'versions' | 'checks' | 'output'

// The Investigator's Brochure of the product the protocol tests: the document (ICH E6(R3)
// Appendix A), the nonclinical records and margins, the adverse reaction tables, the checks
// against itself and the protocol, and the print and Word outputs.
export default function Brochure() {
  const { p, act } = useStore()
  const d = current(p!), ib = p!.ib
  const named = `${d.title['Investigational Product Name(s)'] ?? ''} ${d.title["Sponsor's Investigational Product Code(s)"] ?? ''} ${d.title['Full Title'] ?? ''}`.toLowerCase()
  const [pick, setPick] = useState((PRODUCTS.find((x) => named.includes(x.inn.toLowerCase()) || named.includes(x.code.toLowerCase())) ?? PRODUCTS[0]).id)
  const [tab, setTab] = useState<Tab>('document')
  const setIb = (fn: (x: Ib) => void) => act((pp) => { fn(pp.ib!) })
  if (!ib) return (
    <Panel title="Investigator's Brochure" sub="The IB is the product's compilation of nonclinical and clinical data (ICH E6(R3), Appendix A). The protocol's risks (2.2), doses (6) and safety reporting (9) must agree with it, and the protocol cites the edition whose reference safety information decides what is expected.">
      <div className="flex flex-wrap items-end gap-2 text-sm">
        <label className="text-lab-text-muted">Library product<Select value={pick} onChange={(e) => setPick(e.target.value)} options={PRODUCTS.map((x) => ({ value: x.id, label: `${x.inn} (${x.code})` }))} /></label>
        <Btn onClick={() => act((pp) => { pp.ib = ibFromLibrary(PRODUCTS.find((x) => x.id === pick)!) })}>Start the IB from the library product</Btn>
        <Btn tone="grey" onClick={() => act((pp) => { pp.ib = blankIb(pick) })}>Start a blank IB</Btn>
        {pick === 'lumiravostat' && <Btn tone="grey" onClick={() => act((pp) => { pp.ib = hrpIb() })}>Use Ostrevia’s IB, edition 3</Btn>}
        {/glyvantra|GLV-12/i.test(named) && <Btn tone="grey" onClick={() => act((pp) => { pp.ib = glvIb() })}>Use Glyvantra’s IB, edition 4</Btn>}
      </div>
      <p className="text-xs text-lab-text-muted">The library fills the title page and the sections its data can give (properties, nonclinical, human pharmacokinetics and safety, the highest dose so far and the expected adverse reactions), and loads the nonclinical records where the Drug Development Simulator has them. The summary, introduction and guidance for the investigator are yours to write.</p>
    </Panel>
  )
  const doc = [...ibDocFindings(ib, d), ...rsiFindings(ib, d), ...consistencyFindings(ib, d), ...versionFindings(ib, d)], fs = ibFindings(p!), ed = citedEdition(d)
  const all = [...fs, ...doc], high = all.filter((f) => f.severity === 'high').length
  return (
    <div className="space-y-4">
      <Panel title={`Investigator's Brochure: ${ib.front?.productName || PRODUCTS.find((x) => x.id === ib.productId)?.inn || ib.productId}, edition ${ib.edition}`} sub={`ICH E6(R3) Appendix A. The protocol ${ed ? `cites edition ${ed}` : 'cites no edition'} as the reference safety information.`}
        right={<div className="flex items-center gap-2"><Pill tone={high ? 'red' : all.length ? 'amber' : 'green'}>{all.length} finding{all.length === 1 ? '' : 's'}</Pill><Btn tone="grey" onClick={() => { if (window.confirm('Remove the IB from this project?')) act((pp) => { delete pp.ib }) }}>Remove the IB</Btn></div>}>
        <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: 'document', label: 'Document' }, { id: 'nonclinical', label: `Nonclinical (${ib.nonclinical?.length ?? 0})` }, { id: 'clinical', label: `Clinical data (${ib.adr?.length ?? 0})` }, { id: 'rsi', label: `RSI (${ib.rsi.length})` }, { id: 'versions', label: 'Versions' }, { id: 'checks', label: `Checks (${all.length})` }, { id: 'output', label: 'Output' }]} />
      </Panel>
      {tab === 'document' && <DocumentTab ib={ib} setIb={setIb} />}
      {tab === 'nonclinical' && <NonclinicalTab ib={ib} setIb={setIb} />}
      {tab === 'clinical' && <ClinicalTab ib={ib} setIb={setIb} />}
      {tab === 'rsi' && <RsiTab ib={ib} setIb={setIb} />}
      {tab === 'versions' && <VersionsTab ib={ib} setIb={setIb} />}
      {tab === 'checks' && <ChecksTab />}
      {tab === 'output' && <OutputTab />}
    </div>
  )
}

type SetIb = (fn: (x: Ib) => void) => void

function FrontMatter({ ib, setIb }: { ib: Ib; setIb: SetIb }) {
  const fr = ib.front ?? blankFront()
  const setF = (fn: (f: NonNullable<Ib['front']>) => void) => setIb((x) => { x.front ??= blankFront(); fn(x.front) })
  const field = (label: string, value: string, on: (v: string) => void, ph = '') => <label className="text-lab-text-muted">{label}<input className={inputCls} value={value} placeholder={ph} onChange={(e) => on(e.target.value)} /></label>
  return (
    <Panel title="Title page and front matter" sub="E6(R3) A.2: the sponsor, the product, the edition number, the edition it replaces, the release date and the data cut-off date; an optional confidentiality statement and signature page.">
      <div className="grid sm:grid-cols-3 gap-2 text-sm">
        {field('Sponsor', fr.sponsor, (v) => setF((f) => { f.sponsor = v }))}
        {field('Product name', fr.productName, (v) => setF((f) => { f.productName = v }))}
        {field('Product code', fr.code, (v) => setF((f) => { f.code = v }))}
        <label className="text-lab-text-muted">Edition<input type="number" min={1} className={inputCls} value={ib.edition} onChange={(e) => setIb((x) => { x.edition = Math.max(1, Number(e.target.value) || 1) })} /></label>
        <label className="text-lab-text-muted">Edition replaced<input type="number" min={0} className={inputCls} value={fr.editionReplaced ?? ''} placeholder={ib.edition === 1 ? 'none' : ''} onChange={(e) => setF((f) => { f.editionReplaced = Number(e.target.value) || null })} /></label>
        <label className="text-lab-text-muted">Stage<Select value={ib.stage ?? 'late'} onChange={(e) => setIb((x) => { x.stage = e.target.value as Ib['stage'] })} options={STAGES.map((s) => ({ value: s.id, label: s.label }))} /></label>
        {field('Release date', ib.date, (v) => setIb((x) => { x.date = v }), 'YYYY-MM-DD')}
        {field('Data cut-off date', fr.dataCutoff, (v) => setF((f) => { f.dataCutoff = v }), 'YYYY-MM-DD')}
        <label className="text-lab-text-muted">Highest dose in humans<div className="flex gap-1"><input type="number" min={0} className={inputCls} value={ib.maxHumanDose.value} onChange={(e) => setIb((x) => { x.maxHumanDose.value = Number(e.target.value) || 0 })} /><input className={inputCls + ' w-20'} aria-label="Unit" value={ib.maxHumanDose.unit} onChange={(e) => setIb((x) => { x.maxHumanDose.unit = e.target.value })} /></div></label>
      </div>
      <label className="text-xs text-lab-text-muted block">Confidentiality statement (optional)<TextArea className="min-h-12" value={fr.confidentiality} onChange={(e) => setF((f) => { f.confidentiality = e.target.value })} /></label>
      <div className="flex flex-wrap items-end gap-2 text-sm">
        {fr.signatory ? <>
          {field('Signed by', fr.signatory.name, (v) => setF((f) => { f.signatory!.name = v }))}
          {field('Title', fr.signatory.title, (v) => setF((f) => { f.signatory!.title = v }))}
          {field('Date', fr.signatory.date, (v) => setF((f) => { f.signatory!.date = v }), 'YYYY-MM-DD')}
          <Btn tone="grey" onClick={() => setF((f) => { f.signatory = null })}>Remove the signature page</Btn></>
          : <Btn tone="grey" onClick={() => setF((f) => { f.signatory = { name: '', title: '', date: '' } })}>Add a signature page</Btn>}
      </div>
    </Panel>
  )
}

/** The sources a number can be linked to, with their current values. */
function linkOptions(ib: Ib, dose: number | null): { label: string; source: LinkSource }[] {
  const out: { label: string; source: LinkSource }[] = []
  const m = ibMargins(ib, null)
  if ((ib.nonclinical ?? []).length) {
    if (m.mrsd !== null) out.push({ label: 'Maximum recommended starting dose (mg)', source: { kind: 'mrsd' } })
    for (const r of m.rows) {
      out.push({ label: `${r.study} NOAEL (mg/kg/day)`, source: { kind: 'nc', study: r.study, field: 'noael' } }, { label: `${r.study} human equivalent dose (mg)`, source: { kind: 'nc', study: r.study, field: 'hedMg' } }, { label: `${r.study} margin by HED`, source: { kind: 'nc', study: r.study, field: 'doseMargin' } })
      if (r.aucMargin !== null) out.push({ label: `${r.study} margin by AUC`, source: { kind: 'nc', study: r.study, field: 'aucMargin' } })
      if (r.effectAucMargin !== null) out.push({ label: `${r.study} AUC margin at the effect level`, source: { kind: 'nc', study: r.study, field: 'effectAucMargin' } })
    }
  }
  for (const t of ib.adr ?? []) {
    out.push({ label: `${t.study}: participants on active treatment`, source: { kind: 'exposed', table: t.id } })
    for (const pt of t.adr) for (const g of t.groups) out.push({ label: `${t.study}: ${pt}, ${g.name}, n`, source: { kind: 'adr', table: t.id, pt, group: g.name, stat: 'n' } }, { label: `${t.study}: ${pt}, ${g.name}, %`, source: { kind: 'adr', table: t.id, pt, group: g.name, stat: 'pct' } })
  }
  return out.map((o) => ({ ...o, label: `${o.label} = ${resolve(ib, o.source, dose) || '?'}` }))
}

function SectionPanel({ ib, setIb, id, num, title, guidance, children }: { ib: Ib; setIb: SetIb; id: string; num: string; title: string; guidance: string; children?: React.ReactNode }) {
  const { p } = useStore()
  const dose = highestDose(current(p!), ib.human?.unit ?? 'mg')
  const [link, setLink] = useState('')
  const opts = linkOptions(ib, dose), text = ib.sections[id] ?? '', notes = REGION_NOTES[id]
  const refs = (ib.refs ?? []).filter((r) => r.section === id)
  return (
    <Panel title={`${num} ${title}`} sub={<>{guidance}{E6_REF[id] ? <span className="font-mono"> · E6(R3) {E6_REF[id]}</span> : null}</>}>
      <TextArea className="min-h-24" aria-label={`${num} ${title}`} value={text} onChange={(e) => setIb((x) => { x.sections[id] = e.target.value })} />
      {/\{\{LF-\d+\}\}/.test(text) && <p className="text-xs text-lab-text-muted"><span className="font-mono">Reads:</span> {renderText(ib, text)}</p>}
      {id === 'summary' && (() => { const s = summaryLength(ib); return <p className={`text-xs ${s.words > 2 * WORDS_PER_PAGE ? 'text-lab-amber' : 'text-lab-text-muted'}`}>{s.words} words, about {s.pages} pages ({WORDS_PER_PAGE} words a page). E6(R3) asks for no more than two.</p> })()}
      {children}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {opts.length > 0 && <>
          <Select aria-label={`Number to link into ${num}`} className="max-w-md text-xs" value={link} onChange={(e) => setLink(e.target.value)} options={[{ value: '', label: 'Insert a linked number…' }, ...opts.map((o, i) => ({ value: String(i), label: o.label }))]} />
          <Btn tone="grey" disabled={link === ''} onClick={() => { const o = opts[Number(link)]; setIb((x) => { const t = addLink(x, o.label.replace(/ = .*$/, ''), o.source, dose); x.sections[id] = `${(x.sections[id] ?? '').trimEnd()} ${t}`.trim() }); setLink('') }}>Insert</Btn></>}
        <Btn tone="grey" onClick={() => setIb((x) => { x.refs ??= []; x.refs.push({ id: `R${Date.now().toString(36)}`, section: id, text: '' }) })}>Add a reference</Btn>
      </div>
      {refs.length > 0 && <ol className="list-decimal pl-5 space-y-1">{refs.map((r) => (
        <li key={r.id} className="text-xs"><div className="flex gap-1"><input className={inputCls + ' text-xs'} aria-label="Reference" value={r.text} placeholder="Authors. Title. Journal. Year;volume:pages (fictional)." onChange={(e) => setIb((x) => { x.refs!.find((y) => y.id === r.id)!.text = e.target.value })} /><Btn tone="red" className="px-2" onClick={() => setIb((x) => { x.refs = x.refs!.filter((y) => y.id !== r.id) })}>Remove</Btn></div></li>))}</ol>}
      {notes && <details className="text-xs"><summary className="cursor-pointer text-lab-text-muted">What each region adds</summary><ul className="mt-1 space-y-0.5">{(['US', 'EU', 'IN'] as const).filter((r) => notes[r]).map((r) => <li key={r}><span className="font-mono">{r === 'IN' ? 'India' : r}:</span> {notes[r]}</li>)}</ul></details>}
    </Panel>
  )
}

function DocumentTab({ ib, setIb }: { ib: Ib; setIb: SetIb }) {
  return (
    <div className="space-y-4">
      <FrontMatter ib={ib} setIb={setIb} />
      {(PRODUCT_PROMPTS[ib.productType ?? 'small'] ?? []).length > 0 && <Panel title={`What a ${ib.productType} IB adds`} sub="Prompts for the product type (set on the RSI tab). Each turns green once the IB covers it.">
        <ul className="text-sm space-y-1">{PRODUCT_PROMPTS[ib.productType ?? 'small'].map((pr) => { const ok = pr.words.test(Object.values(ib.sections).join(' ')); return <li key={pr.topic} className="flex gap-2"><Pill tone={ok ? 'green' : 'amber'}>{ok ? 'covered' : 'missing'}</Pill><span>{pr.topic} <span className="text-xs text-lab-text-muted">(section {pr.where})</span></span></li> })}</ul>
        {ib.productType === 'biologic' && <div className="flex flex-wrap items-end gap-2 text-sm"><label className="text-lab-text-muted">MABEL<input type="number" min={0} step="any" className={inputCls + ' w-24'} value={ib.mabel?.dose ?? ''} onChange={(e) => setIb((x) => { x.mabel = { dose: Number(e.target.value) || 0, unit: x.mabel?.unit ?? 'mg', basis: x.mabel?.basis ?? '' } })} /></label><label className="text-lab-text-muted grow">Basis<input className={inputCls} value={ib.mabel?.basis ?? ''} onChange={(e) => setIb((x) => { x.mabel = { dose: x.mabel?.dose ?? 0, unit: x.mabel?.unit ?? 'mg', basis: e.target.value } })} /></label></div>}
      </Panel>}
      {IB_SECTIONS.map((s) => (
        <div key={s.id} className="space-y-4">
          <SectionPanel ib={ib} setIb={setIb} id={s.id} num={s.num} title={s.title} guidance={s.guidance}>
            {s.id === 'rsiIntro' && <p className="text-xs text-lab-text-muted">The table itself ({ib.rsi.length} row{ib.rsi.length === 1 ? '' : 's'}) is edited on the RSI tab, with the candidate finder and the expectedness check.</p>}
          </SectionPanel>
          {s.id === 'tox' && TOX_HEADINGS.map((h) => <SectionPanel key={h.id} ib={ib} setIb={setIb} id={h.id} num={h.num} title={h.title} guidance={h.always ? 'Always expected: write it, or say why it has not been done.' : 'Write it when a study exists or the stage needs one (ICH M3(R2)).'} />)}
        </div>))}
    </div>
  )
}

function NonclinicalTab({ ib, setIb }: { ib: Ib; setIb: SetIb }) {
  const { p } = useStore()
  const d = current(p!), file = useRef<HTMLInputElement>(null), [err, setErr] = useState('')
  const m = ibMargins(ib, d), start = startingDose(d, ib.human?.unit ?? 'mg'), studies = ib.nonclinical ?? []
  const bundled = BUNDLED_NC[ib.productId]
  const h = ib.human
  const setH = (fn: (x: NonNullable<Ib['human']>) => void) => setIb((x) => { x.human ??= { dose: 0, unit: 'mg', auc: null, cmax: null, basis: '' }; fn(x.human) })
  return (
    <div className="space-y-4">
      <Panel title="Nonclinical study records" sub={<>The studies behind section 4, in the E6(R3) columns. {ib.ncSource ? `Source: ${ib.ncSource}. ` : ''}The <a className="underline text-lab-fda" href="https://drug-development-simulator.randomthingsonlineatsk.workers.dev" target="_blank" rel="noreferrer">Drug Development Simulator</a> downloads these records from its Ostrevia and tirelovant programmes.</>}
        right={<div className="flex flex-wrap gap-2">
          {bundled && <Btn tone="grey" onClick={() => setIb((x) => { x.nonclinical = structuredClone(bundled.studies); x.ncSource = bundled.source })}>{studies.length ? 'Reload' : 'Load'} the Drug Development Simulator records</Btn>}
          <Btn tone="grey" onClick={() => file.current?.click()}>Import a records file</Btn>
          {studies.length > 0 && <Btn tone="grey" onClick={() => download(`${ib.productId}-nonclinical-records.json`, JSON.stringify({ format: 'protocol-builder/nonclinical-records', schema: 1, productId: ib.productId, source: ib.ncSource ?? '', studies }, null, 2))}>Download</Btn>}
          <input ref={file} type="file" accept=".json,application/json" className="hidden" aria-label="Nonclinical records file" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; const fr = new FileReader(); fr.onload = () => { try { const r = readNcRecords(String(fr.result)); setIb((x) => { x.nonclinical = r.studies; x.ncSource = r.source }); setErr('') } catch (ex) { setErr((ex as Error).message) } }; fr.readAsText(f); e.target.value = '' }} />
        </div>}>
        {err && <p className="text-xs text-lab-red">{err}</p>}
        {NC_TYPES.filter((t) => studies.some((s) => s.type === t.id)).map((t) => (
          <div key={t.id} className="space-y-1"><p className="font-mono text-xs text-lab-text-muted">{t.label}</p>
            <Table head={NC_HEAD} rows={ncTableRows(studies.filter((s) => s.type === t.id)).map((r) => r.map((c, i) => <span key={i} className="whitespace-pre-line">{c}</span>))} /></div>))}
        {!studies.length && <p className="text-sm text-lab-text-muted">No records. Load or import them, or write section 4 by hand.</p>}
      </Panel>
      <Panel title="Human exposure for the margins" sub="The AUC and Cmax at a reference dose (from phase 1). Leave empty before first-in-human: margins are then by human equivalent dose only.">
        <div className="grid sm:grid-cols-6 gap-2 text-sm">
          <label className="text-lab-text-muted">Dose<input type="number" min={0} className={inputCls} value={h?.dose ?? ''} onChange={(e) => setH((x) => { x.dose = Number(e.target.value) || 0 })} /></label>
          <label className="text-lab-text-muted">Unit<input className={inputCls} value={h?.unit ?? 'mg'} onChange={(e) => setH((x) => { x.unit = e.target.value })} /></label>
          <label className="text-lab-text-muted">AUC (ng·h/mL)<input type="number" min={0} className={inputCls} value={h?.auc ?? ''} onChange={(e) => setH((x) => { x.auc = Number(e.target.value) || null })} /></label>
          <label className="text-lab-text-muted">Cmax (ng/mL)<input type="number" min={0} className={inputCls} value={h?.cmax ?? ''} onChange={(e) => setH((x) => { x.cmax = Number(e.target.value) || null })} /></label>
          <label className="text-lab-text-muted">Half-life (hours)<input type="number" min={0} className={inputCls} value={h?.halfLife ?? ''} onChange={(e) => setH((x) => { x.halfLife = Number(e.target.value) || null })} /></label>
          <label className="text-lab-text-muted">From<input className={inputCls} value={h?.basis ?? ''} onChange={(e) => setH((x) => { x.basis = e.target.value })} /></label>
        </div>
        {h && <Btn tone="grey" onClick={() => setIb((x) => { x.human = null })}>Clear</Btn>}
      </Panel>
      <Panel title="Exposure margins" sub={`NOAEL to human equivalent dose by body surface area for a 60 kg adult (FDA 2005), against the protocol's highest dose (${m.against ?? 'none'} ${h?.unit ?? 'mg'}). ${m.note}`}>
        <Table head={MARGIN_HEAD} rows={marginRows(m)} empty="No completed study with a NOAEL in a species with a body-surface factor." />
        {m.mrsd !== null && <p className="text-sm">Maximum recommended starting dose: <b>{m.mrsd} mg</b> (most sensitive species {m.mostSensitive}, safety factor 10). The protocol starts at {start ?? 'no dose'} mg {start !== null && <Pill tone={start <= m.mrsd ? 'green' : ib.stage === 'fih' ? 'red' : 'grey'}>{start <= m.mrsd ? 'at or below the MRSD' : 'above the MRSD'}</Pill>}</p>}
      </Panel>
    </div>
  )
}

function ClinicalTab({ ib, setIb }: { ib: Ib; setIb: SetIb }) {
  const file = useRef<HTMLInputElement>(null), [err, setErr] = useState(''), [ind, setInd] = useState('')
  return (
    <div className="space-y-4">
      <Panel title="Adverse reaction tables" sub="E6(R3) A.3.6(b): adverse drug reactions with their frequency and nature across all trials. Import the adverse event table of a study from its outputs file, then tick the terms you judge to be adverse drug reactions (related to the product); the IB shows those, with n (%) by group and the CIOMS frequency, as absolute counts when fewer than 300 are exposed."
        right={<div className="flex flex-wrap items-end gap-2"><label className="text-xs text-lab-text-muted">Indication<input className={inputCls} value={ind} onChange={(e) => setInd(e.target.value)} placeholder="optional" /></label><Btn tone="grey" onClick={() => file.current?.click()}>Import a study outputs file</Btn>
          <input ref={file} type="file" accept=".json,application/json" className="hidden" aria-label="Study outputs file" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; const fr = new FileReader(); fr.onload = () => { try { const ts = readStudyOutputs(String(fr.result), ind); setIb((x) => { x.adr = [...(x.adr ?? []).filter((t) => !ts.some((n) => n.id === t.id)), ...ts] }); setErr('') } catch (ex) { setErr((ex as Error).message) } }; fr.readAsText(f); e.target.value = '' }} /></div>}>
        {err && <p className="text-xs text-lab-red">{err}</p>}
        <p className="text-xs text-lab-text-muted">Files in the format "csr-studio/study-outputs" come from the CSR & Narrative Studio (Study outputs, Download) and the TLF Programming Lab.</p>
        {!(ib.adr ?? []).length && <p className="text-sm text-lab-text-muted">No tables yet.</p>}
      </Panel>
      {(ib.adr ?? []).map((t, ti) => (
        <Panel key={t.id} title={`${t.study}: ${t.title}`} sub={`${t.population || 'Safety population'} · ${exposed(t)} on active treatment${t.indication ? ` · ${t.indication}` : ''}`} right={<Btn tone="red" onClick={() => setIb((x) => { x.adr!.splice(ti, 1) })}>Remove</Btn>}>
          <Table head={['ADR', 'System organ class', 'Preferred term', ...t.groups.map((g) => `${g.name} (N=${g.N})`)]} rows={t.rows.map((r) => [
            <input type="checkbox" aria-label={`${r.pt} is an adverse drug reaction`} checked={t.adr.includes(r.pt)} onChange={(e) => setIb((x) => { const a = x.adr![ti]; a.adr = e.target.checked ? [...a.adr, r.pt] : a.adr.filter((y) => y !== r.pt) })} />,
            r.soc, r.pt, ...r.n.map((n, i) => `${n} (${t.groups[i].N ? ((100 * n) / t.groups[i].N).toFixed(1) : '0'})`)])} />
          {t.adr.length > 0 && <><p className="font-mono text-xs text-lab-text-muted">As the IB shows it</p><Table head={['System organ class', 'Preferred term', ...t.groups.map((g) => g.name), 'All active', 'Frequency']} rows={adrRows(t).map((r) => [r.soc, r.pt, ...r.cells, r.pooled, r.category])} /></>}
        </Panel>))}
    </div>
  )
}

function ChecksTab() {
  const { p, act } = useStore()
  const ib = p!.ib!, d = current(p!), dose = highestDose(d, ib.human?.unit ?? 'mg')
  const fs = ibFindings(p!), doc = ibDocFindings(ib, d), rf = rsiFindings(ib, d), cf = consistencyFindings(ib, d), vf = versionFindings(ib, d), stale = staleLinks(ib, dose)
  const list = (xs: typeof fs) => xs.length ? <ul className="space-y-1 text-sm">{xs.map((f) => <li key={f.id} className="flex gap-2"><Pill className="shrink-0" tone={f.severity === 'high' ? 'red' : f.severity === 'medium' ? 'amber' : 'grey'}>{f.severity}</Pill><span className="font-mono text-xs whitespace-nowrap shrink-0">{f.rule}</span><span>{f.text} <span className="text-xs text-lab-text-muted">Fix: {f.fix}</span></span></li>)}</ul> : null
  return (
    <div className="space-y-4">
      <Panel title={`The IB as a document: ${doc.length} finding${doc.length === 1 ? '' : 's'}`} sub="Title page, summary length, toxicology headings and comparisons, linked numbers, the first-in-human statements and the exposure margins."
        right={stale.length > 0 && <Btn tone="amber" onClick={() => act((pp) => { refreshLinks(pp.ib!, dose) })}>Refresh {stale.length} linked number{stale.length === 1 ? '' : 's'}</Btn>}>
        {list(doc) ?? <p className="text-sm text-lab-cdsco">No document findings.</p>}
        <details className="text-xs"><summary className="cursor-pointer">The rules</summary><Table head={['Rule', 'Severity', 'Checks that']} rows={IB_DOC_RULES.map((r) => [r.id, r.severity, r.title])} /></details>
      </Panel>
      <Panel title={`Keeping the IB current: ${vf.length} finding${vf.length === 1 ? '' : 's'}`} sub="The annual review, the summary of changes, the RSI change and when it applies, distribution, addenda, the authorised-product variant and the product-type topics.">
        {list(vf) ?? <p className="text-sm text-lab-cdsco">No version findings.</p>}
        <details className="text-xs"><summary className="cursor-pointer">The rules</summary><Table head={['Rule', 'Severity', 'Checks that']} rows={V_RULES.map((r) => [r.id, r.severity, r.title])} /></details>
      </Panel>
      <Panel title={`The IB against its data and the protocol: ${cf.length} finding${cf.length === 1 ? '' : 's'}`} sub="Every NOAEL, study, PK value, adverse reaction percentage and highest dose in the text against the records and study tables; the protocol's doses, population and monitoring against the IB; and every expected reaction in the guidance. IB-C03, the margins, is with the document checks.">
        {list(cf) ?? <p className="text-sm text-lab-cdsco">The IB agrees with its data and with the protocol.</p>}
        <details className="text-xs"><summary className="cursor-pointer">The rules</summary><Table head={['Rule', 'Severity', 'Checks that']} rows={C_RULES.map((r) => [r.id, r.severity, r.title])} /></details>
      </Panel>
      <Panel title={`The reference safety information: ${rf.length} finding${rf.length === 1 ? '' : 's'}`} sub="What qualifies for the RSI and how it is written (EU CTR Q&A chapter 7, the baseline in every region).">
        {list(rf) ?? <p className="text-sm text-lab-cdsco">No RSI findings.</p>}
        <details className="text-xs"><summary className="cursor-pointer">The rules</summary><Table head={['Rule', 'Severity', 'Source', 'Checks that']} rows={RSI_RULES.map((r) => [r.id, r.severity, r.source, r.title])} /></details>
      </Panel>
      <Panel title={`The IB against the protocol: ${fs.length} finding${fs.length === 1 ? '' : 's'}`} sub="The edition cited, the expected adverse reactions against the risks in 2.2.1, the doses against the highest dose given to humans, and completeness.">
        {list(fs) ?? <p className="text-sm text-lab-cdsco">The IB and the protocol agree.</p>}
        <details className="text-xs"><summary className="cursor-pointer">The rules</summary><Table head={['Rule', 'Severity', 'Checks that']} rows={IB_RULES.map((r) => [r.id, r.severity, r.title])} /></details>
      </Panel>
      {(ib.links ?? []).length > 0 && <Panel title="Linked numbers" sub="Each number keeps the value it was inserted with; when its source changes it goes stale until you refresh it and reread the sentence.">
        <Table head={['Token', 'Number', 'In the text', 'Source now', '']} rows={ib.links!.map((l) => { const now = resolve(ib, l.source, dose); return [`{{${l.id}}}`, l.label, l.value, now, now === l.value ? <Pill tone="green">current</Pill> : <Pill tone="amber">stale</Pill>] })} />
      </Panel>}
    </div>
  )
}

function OutputTab() {
  const { p } = useStore()
  const ib = p!.ib!, d = current(p!), base = `${(ib.front?.code || ib.productId).replace(/[^\w.-]+/g, '_')}-IB-edition-${ib.edition}`
  const [year, setYear] = useState(() => Math.max(1, annualCycle(ib, new Date().toISOString().slice(0, 10)).length - 1))
  const printIt = () => { const w = window.open('', '_blank'); if (!w) return; w.document.write(ibHtml(ib, d)); w.document.close(); setTimeout(() => w.print(), 400) }
  return (
    <Panel title="The Investigator's Brochure" sub="Title page, table of contents, every section with its nonclinical, margin and adverse reaction tables, and the reference safety information boxed in its own section. Print it or save it as PDF from the print dialog, or download HTML or Word.">
      <div className="flex flex-wrap gap-2">
        <Btn onClick={printIt}>Print or save as PDF</Btn>
        <Btn tone="grey" onClick={() => download(`${base}.html`, ibHtml(ib, d), 'text/html')}>HTML</Btn>
        <Btn tone="grey" onClick={async () => { const { ibDocxBlob } = await import('../domain/ibdocx'); const b = await ibDocxBlob(ib, d); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${base}.docx`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) }}>Word document (DOCX)</Btn>
      </div>
      <div className="rounded border border-lab-line p-2 space-y-2 text-sm">
        <p className="font-semibold">For the other apps</p>
        <div className="flex flex-wrap gap-2">
          <Btn tone="grey" onClick={() => download(`${base}.json`, JSON.stringify(ibFile(p!), null, 2))}>IB file for the eCTD Dossier Builder (1.14.4.1)</Btn>
          <Btn tone="grey" onClick={() => download(`${base}-RSI.json`, JSON.stringify(rsiFileOf(ib), null, 2))}>RSI file for the PV apps</Btn>
          {ib.dibd && <><Select aria-label="DSUR year" className="text-xs" value={String(year)} onChange={(e) => setYear(Number(e.target.value))} options={annualCycle(ib, '9999-12-31').slice(0, 10).map((y) => ({ value: String(y.year), label: `DSUR year ${y.year} (to ${y.dlp})` }))} />
            <Btn tone="grey" onClick={() => download(`${base}-DSUR-year-${year}-inputs.json`, JSON.stringify(dsurInputs(ib, year), null, 2))}>DSUR inputs</Btn></>}
          {protocolIdOf(p!) === 'HRP-301' && <Btn tone="green" onClick={() => download('HRP-301-ib-handoff.json', JSON.stringify(ibHandoff(p!), null, 2))}>Hand-off for the Ostrevia journey</Btn>}
        </div>
        <p className="text-xs text-lab-text-muted">The application bundle (Export page) now carries the IB too. The eCTD Dossier Builder places the IB file in 1.14.4.1 of a US IND sequence; the Pharmacovigilance Detective judges study cases against the RSI file in force on each onset date; the DSUR inputs list the RSI at the start of the period, its changes, the exposure and the cumulative serious adverse reactions; the hub’s journey checks the hand-off at “Write the Investigator’s Brochure”.</p>
      </div>
      <iframe title="IB preview" className="w-full h-[36rem] rounded border border-lab-line bg-white" srcDoc={ibHtml(ib, d)} />
    </Panel>
  )
}

function RsiProposals({ ib, setIb }: { ib: Ib; setIb: SetIb }) {
  const file = useRef<HTMLInputElement>(null), [msg, setMsg] = useState('')
  const [terms, setTerms] = useState<Record<string, string>>({})
  const list = ib.pendingRsi ?? []
  return (
    <Panel title="RSI changes proposed by periodic safety reports" sub="A PBRER or DSUR that finds a new important risk while trials are running proposes an RSI change (file aggregate/rsi-change from the Aggregate Report Planner). Decide each one at the next IB update: add the reaction to the RSI (then give its frequency and cases, as for every row), or record why it is not added."
      right={<div className="flex items-center gap-2">{openProposals(ib).length > 0 && <Pill tone="amber">{openProposals(ib).length} open</Pill>}<Btn tone="grey" onClick={() => file.current?.click()}>Import an RSI change file</Btn>
        <input ref={file} type="file" accept=".json,application/json" className="hidden" aria-label="RSI change file" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; const fr = new FileReader(); fr.onload = () => { try { const { proposal, warnings } = parseRsiChange(String(fr.result), ib.front?.productName ?? ib.productId); setIb((x) => { x.pendingRsi = [...(x.pendingRsi ?? []), proposal] }); setMsg(`Imported: ${proposal.term} (${proposal.category}) from the ${proposal.foundIn.report} with DLP ${proposal.foundIn.dataLockPoint}. ${warnings.join(' ')}`) } catch (err) { setMsg((err as Error).message) } }; fr.readAsText(f); e.target.value = '' }} /></div>}>
      {msg && <p className="text-xs">{msg}</p>}
      {!list.length ? <p className="text-sm text-lab-text-muted">No proposals.</p> : <ul className="space-y-2 text-sm">{list.map((x) => (
        <li key={x.id} className="rounded border border-lab-line p-2">
          <p><b>{x.term}</b> · {x.category} · from the {x.foundIn.report} (DLP {x.foundIn.dataLockPoint}) · <Pill tone={x.status === 'open' ? 'amber' : x.status === 'added' ? 'green' : 'grey'}>{x.status}</Pill></p>
          <p className="text-xs text-lab-text-muted">{x.proposal}</p>
          {x.status === 'open' ? <div className="mt-1 flex flex-wrap items-end gap-2">
            <label className="text-xs text-lab-text-muted">Preferred term to add<input className={inputCls} list="ib-terms" value={terms[x.id] ?? ''} onChange={(e) => setTerms((t) => ({ ...t, [x.id]: e.target.value }))} placeholder="e.g. Pulmonary embolism" /></label>
            <Btn tone="grey" onClick={() => { const t = (terms[x.id] ?? '').trim(); if (!t) { setMsg('Give the preferred term to add (the risk name is not always a preferred term).'); return } setIb((ib2) => { addToRsi(ib2, x.id, t) }) }}>Add to the RSI</Btn>
            <label className="text-xs text-lab-text-muted grow">Or the reason it is not added<input className={inputCls} value={x.note} onChange={(e) => setIb((ib2) => { const y = ib2.pendingRsi!.find((v) => v.id === x.id)!; y.note = e.target.value })} /></label>
            <Btn tone="grey" onClick={() => { if (!x.note.trim()) { setMsg('Write the reason first.'); return } setIb((ib2) => { ib2.pendingRsi!.find((v) => v.id === x.id)!.status = 'not added' }) }}>Not added</Btn>
          </div> : x.note && <p className="text-xs">{x.note}</p>}
        </li>))}</ul>}
    </Panel>
  )
}

function RsiTab({ ib, setIb }: { ib: Ib; setIb: SetIb }) {
  const { p } = useStore()
  const d = current(p!), rf = rsiFindings(ib, d), cands = candidates(ib)
  const blankCase: SafetyCase = { term: '', serious: true, outcome: 'other', onset: new Date().toISOString().slice(0, 10), beyond: 'none', frequencyAbove: false }
  const [c, setC] = useState<SafetyCase>(blankCase)
  const setRow = (i: number, fn: (r: Ib['rsi'][number]) => void) => setIb((x) => { fn(x.rsi[i]) })
  const num = (v: string) => (v === '' ? undefined : Math.max(0, Number(v) || 0))
  const us = c.term ? usListed(ib, c.term) : null
  return (
    <div className="space-y-4">
      <RsiProposals ib={ib} setIb={setIb} />
      <datalist id="ib-terms">{IB_TERMS.filter((t) => !t.vague).map((t) => <option key={t.pt} value={t.pt} />)}</datalist>
      <Panel title="Reference safety information" sub={`The expected serious adverse reactions, one row each: preferred term, system organ class, frequency, and the cases behind it. ${TERMS_NOTE}`}
        right={<Pill tone={rf.some((f) => f.severity === 'high') ? 'red' : rf.length ? 'amber' : 'green'}>{rf.length} RSI finding{rf.length === 1 ? '' : 's'}</Pill>}>
        <div className="flex flex-wrap items-end gap-3 text-sm">
          <label className="text-lab-text-muted">Product type<Select value={ib.productType ?? 'small'} onChange={(e) => setIb((x) => { x.productType = e.target.value as Ib['productType'] })} options={PRODUCT_TYPES.map((t) => ({ value: t.id, label: t.label }))} /></label>
          {(ib.productType === 'combination' || ib.productType === 'biosimilar') && <label className="text-lab-text-muted grow">{ib.productType === 'combination' ? 'How the RSI covers the combination (Q7.19)' : 'Why the originator’s RSI applies (Q7.20)'}<input className={inputCls} value={ib.rsiMethod ?? ''} onChange={(e) => setIb((x) => { x.rsiMethod = e.target.value })} /></label>}
          {(['US', 'EU', 'IN'] as const).map((r) => <label key={r} className="text-lab-text-muted">In force from ({r === 'IN' ? 'India' : r})<input className={inputCls + ' w-36'} placeholder="YYYY-MM-DD" value={ib.effective?.[r] ?? ''} onChange={(e) => setIb((x) => { x.effective = { ...(x.effective ?? {}), [r]: e.target.value || undefined } })} /></label>)}
        </div>
        <Table head={['Preferred term', 'System organ class', 'Frequency', 'Serious cases', 'Exposed', 'Source and data cut', 'Seriousness note', 'New', 'Also written as', '']} rows={ib.rsi.map((t, i) => {
          const data = t.term ? termData(ib, t.term) : null
          return [
            <input className={inputCls + ' min-w-40'} list="ib-terms" aria-label="Preferred term" value={t.term} onChange={(e) => setRow(i, (r) => { r.term = e.target.value; const f = findTerm(e.target.value); if (f && !r.soc) r.soc = f.soc })} />,
            <input className={inputCls + ' min-w-32'} aria-label="System organ class" value={t.soc} onChange={(e) => setRow(i, (r) => { r.soc = e.target.value })} />,
            <div className="space-y-0.5"><input className={inputCls + ' min-w-32'} aria-label="Frequency" value={t.frequency} onChange={(e) => setRow(i, (r) => { r.frequency = e.target.value })} />{data && dataFrequency(data) !== t.frequency && <button className="text-[11px] underline text-lab-fda" onClick={() => setRow(i, (r) => { r.frequency = dataFrequency(data); r.exposed = data.exposedN })}>Use the data: {dataFrequency(data)}</button>}</div>,
            <input type="number" min={0} className={inputCls + ' w-16'} aria-label="Serious cases" value={t.seriousCases ?? ''} placeholder={data ? String(data.seriousRelated) : ''} onChange={(e) => setRow(i, (r) => { r.seriousCases = num(e.target.value) })} />,
            <input type="number" min={0} className={inputCls + ' w-16'} aria-label="Exposed" value={t.exposed ?? ''} onChange={(e) => setRow(i, (r) => { r.exposed = num(e.target.value) })} />,
            <input className={inputCls + ' min-w-28'} aria-label="Source and data cut" value={t.source ?? ''} onChange={(e) => setRow(i, (r) => { r.source = e.target.value })} />,
            <input className={inputCls + ' min-w-28'} aria-label="Seriousness note" value={t.note ?? ''} onChange={(e) => setRow(i, (r) => { r.note = e.target.value })} />,
            <input type="checkbox" aria-label={`${t.term} is new in this edition`} checked={!!t.added} onChange={(e) => setRow(i, (r) => { r.added = e.target.checked })} />,
            <input className={inputCls + ' min-w-28'} aria-label="Also written as" value={t.aka.join('; ')} onChange={(e) => setRow(i, (r) => { r.aka = e.target.value.split(';').map((y) => y.trim()).filter(Boolean) })} />,
            <Btn tone="red" className="px-2 py-0.5" onClick={() => setIb((x) => { x.rsi.splice(i, 1) })}>Remove</Btn>]
        })} empty="No expected serious adverse reactions. With none, section 7 says so." />
        <div className="flex flex-wrap gap-2">
          <Btn tone="grey" onClick={() => setIb((x) => { x.rsi.push({ term: '', soc: '', frequency: '', aka: [] }) })}>Add a row</Btn>
          <Btn tone="grey" onClick={() => download(`${(ib.front?.code || ib.productId).replace(/[^\w.-]+/g, '_')}-RSI-edition-${ib.edition}.json`, JSON.stringify(rsiFile(ib), null, 2))}>Download the RSI file (for the PV apps)</Btn>
        </div>
        {rf.length > 0 && <ul className="space-y-1 text-sm">{rf.map((f) => <li key={f.id} className="flex gap-2"><Pill className="shrink-0" tone={f.severity === 'high' ? 'red' : 'amber'}>{f.severity}</Pill><span className="font-mono text-xs whitespace-nowrap shrink-0">{f.rule}</span><span>{f.text} <span className="text-xs text-lab-text-muted">Fix: {f.fix}</span></span></li>)}</ul>}
      </Panel>
      <Panel title="Candidate finder" sub="Terms in the study data (the adverse reaction tables and serious adverse event listings on the Clinical data tab) that may qualify: serious, judged related, and seen more than once. The medical review decides; the finder explains.">
        <Table head={['Term', 'Active', 'Placebo', 'Serious related', 'Frequency the data give', 'Verdict', '']} rows={cands.map((k) => [
          k.term, `${k.data.activeN}/${k.data.exposedN} (${k.data.pct.toFixed(1)}%)`, k.data.placeboPct === null ? '' : `${k.data.placeboPct.toFixed(1)}%`, String(k.data.seriousRelated), k.frequency,
          <span className="text-xs"><Pill tone={k.qualifies ? 'green' : 'grey'}>{k.qualifies ? 'may qualify' : 'does not'}</Pill> {k.why}</span>,
          k.qualifies && !k.inRsi ? <Btn tone="grey" className="px-2 py-0.5" onClick={() => setIb((x) => { x.rsi.push({ term: k.term, soc: k.soc, frequency: k.frequency, aka: [], seriousCases: k.data.seriousRelated, exposed: k.data.exposedN, source: k.data.tables.join(', '), added: true }) })}>Add</Btn> : k.inRsi ? <Pill tone="purple">in the RSI</Pill> : null])} empty="No study data yet: import a study outputs file on the Clinical data tab." />
      </Panel>
      <Panel title="Expectedness check" sub="Judge a case against the RSI in force on the day the reaction began, by each region’s rules. The same rules travel in the RSI file to the pharmacovigilance apps.">
        <div className="grid sm:grid-cols-3 gap-2 text-sm">
          <label className="text-lab-text-muted">Term<input className={inputCls} list="ib-terms" value={c.term} onChange={(e) => setC({ ...c, term: e.target.value })} /></label>
          <label className="text-lab-text-muted">Onset date<input className={inputCls} value={c.onset} onChange={(e) => setC({ ...c, onset: e.target.value })} /></label>
          <label className="text-lab-text-muted">Serious<Select value={c.serious ? 'yes' : 'no'} onChange={(e) => setC({ ...c, serious: e.target.value === 'yes' })} options={[{ value: 'yes', label: 'Serious' }, { value: 'no', label: 'Not serious' }]} /></label>
          <label className="text-lab-text-muted">Outcome<Select value={c.outcome} onChange={(e) => setC({ ...c, outcome: e.target.value as SafetyCase['outcome'] })} options={[{ value: 'other', label: 'Neither fatal nor life-threatening' }, { value: 'life-threatening', label: 'Life-threatening' }, { value: 'fatal', label: 'Fatal' }]} /></label>
          <label className="text-lab-text-muted">Compared with the listed term<Select value={c.beyond} onChange={(e) => setC({ ...c, beyond: e.target.value as SafetyCase['beyond'] })} options={[{ value: 'none', label: 'Within it' }, { value: 'specificity', label: 'More specific' }, { value: 'severity', label: 'More severe' }]} /></label>
          <label className="flex items-center gap-2 text-lab-text-muted"><input type="checkbox" checked={c.frequencyAbove} onChange={(e) => setC({ ...c, frequencyAbove: e.target.checked })} />Now more frequent than the RSI says</label>
        </div>
        {c.term && <Table head={['Region', 'Verdict', 'RSI used', 'Why']} rows={REGIONS.map((r) => { const j = expectedness(ib, c, r.id); return [r.label, <Pill tone={j.verdict === 'unexpected' ? 'red' : j.verdict === 'expected' ? 'green' : 'grey'}>{j.verdict === 'not-susar' ? 'not a SUSAR question' : j.verdict}</Pill>, j.edition ? `edition ${j.edition}` : 'none', j.why] })} />}
        {us && <p className="text-xs text-lab-text-muted">US view: FDA reads the IB as a whole. "{c.term}" is {us.inTable ? '' : 'not '}in the RSI table{us.where.length ? ` and is mentioned in ${us.where.join(', ')}` : ''}. A class effect named in the IB but not seen with this drug is still unexpected (312.32(a)).</p>}
        {(ib.rsiHistory ?? []).length > 0 && <p className="text-xs text-lab-text-muted">Earlier RSIs: {ib.rsiHistory!.map((v) => `edition ${v.edition} (${v.terms.map((t) => t.term).join(', ') || 'none'}; from ${Object.entries(v.effective).map(([k, x]) => `${k} ${x}`).join(', ')})`).join('; ')}.</p>}
      </Panel>
    </div>
  )
}

function VersionsTab({ ib, setIb }: { ib: Ib; setIb: SetIb }) {
  const { p } = useStore()
  const d = current(p!), today = new Date().toISOString().slice(0, 10)
  const [rel, setRel] = useState(today), [err, setErr] = useState('')
  const cyc = annualCycle(ib, today), prev = previous(ib), changed = changedSections(ib), rc = prev ? classifyRsiChange(prev.rsi, ib.rsi) : null
  const [show, setShow] = useState<string | null>(null)
  const blankAdd = (): IbAddendum => ({ id: `A${(ib.addenda ?? []).length + 1}`, date: '', aware: '', sections: {}, reason: '', urgency: 'urgent', usmNotified: '', trials: [], dilSent: '', foldedInto: null })
  const setA = (i: number, fn: (a: IbAddendum) => void) => setIb((x) => { fn(x.addenda![i]) })
  const D = (k: string, v: string, on: (v: string) => void, ph = 'YYYY-MM-DD') => <label className="text-lab-text-muted">{k}<input className={inputCls + ' w-36'} placeholder={ph} value={v} onChange={(e) => on(e.target.value)} /></label>
  return (
    <div className="space-y-4">
      <Panel title="Annual cycle" sub="From the development international birth date (the first authorisation of a trial anywhere), or from the international birth date once the product is authorised (E2F): each reporting year ends at the data lock point, the annual safety report is due 60 days later (CTCG addendum item 6), and the IB is reviewed at least once a year (E6(R3)).">
        <div className="flex flex-wrap items-end gap-2 text-sm">{D('Development international birth date', ib.dibd ?? '', (v) => setIb((x) => { x.dibd = v || undefined }))}{D('DSUR follows (IBD, optional)', ib.dsurAnchor ?? '', (v) => setIb((x) => { x.dsurAnchor = v || undefined }))}
          <Btn tone="grey" onClick={() => setIb((x) => { x.reviews = [...(x.reviews ?? []), { date: today, outcome: 'Reviewed: no new edition needed' }] })}>Record a review with no change today</Btn></div>
        <Table head={['Year', 'From', 'Data lock point', 'Annual report due', 'IB reviewed', '']} rows={cyc.map((y) => [String(y.year), y.start, y.dlp, y.asrDue, y.review ?? '', <Pill tone={y.status === 'done' ? 'green' : y.status === 'overdue' ? 'red' : y.status === 'due' ? 'amber' : 'grey'}>{y.status}</Pill>])} empty="Set the development international birth date to see the calendar." />
      </Panel>
      <Panel title={`Edition ${ib.edition}${ib.date ? `, released ${ib.date}` : ' (draft)'}`} sub={prev ? `Replaces edition ${prev.edition} (${prev.date}). ${changed.length} section${changed.length === 1 ? '' : 's'} changed.` : 'No earlier edition is held in the app.'}>
        <div className="flex flex-wrap items-end gap-2 text-sm">
          {!ib.date ? <>{D('Release date', rel, setRel)}<Btn onClick={() => setIb((x) => releaseEdition(x, rel))}>Release edition {ib.edition}</Btn></>
            : <Btn onClick={() => { try { setIb((x) => startEdition(x)); setErr('') } catch (e) { setErr((e as Error).message) } }}>Start edition {ib.edition + 1}</Btn>}
          <span className="text-xs text-lab-text-muted">Starting a new edition freezes this one, keeps its RSI with its dates for the expectedness check, and clears the summary of changes.</span>
        </div>
        {err && <p className="text-xs text-lab-red">{err}</p>}
        {(ib.editions ?? []).length > 0 && <p className="text-xs text-lab-text-muted">Frozen editions: {ib.editions!.map((e) => `${e.edition} (${e.date || 'no date'}, cut-off ${e.dataCutoff || 'none'})`).join('; ')}.</p>}
      </Panel>
      {prev && <Panel title="Summary of changes" sub="Every change by section, with its reason. Required for a new edition (IB-V02).">
        <Table head={['Section', 'Change', 'Reason', '']} rows={(ib.changes ?? []).map((c, i) => [
          <Select aria-label="Section" value={c.section} onChange={(e) => setIb((x) => { x.changes![i].section = e.target.value })} options={[...new Set([...changed, c.section])].map((id) => ({ value: id, label: sectionLabel(id) }))} />,
          <input className={inputCls + ' min-w-48'} aria-label="Change" value={c.change} onChange={(e) => setIb((x) => { x.changes![i].change = e.target.value })} />,
          <input className={inputCls + ' min-w-48'} aria-label="Reason" value={c.reason} onChange={(e) => setIb((x) => { x.changes![i].reason = e.target.value })} />,
          <Btn tone="red" className="px-2 py-0.5" onClick={() => setIb((x) => { x.changes!.splice(i, 1) })}>Remove</Btn>])} empty="No changes listed yet." />
        <div className="flex flex-wrap gap-2"><Btn tone="grey" onClick={() => setIb((x) => { x.changes ??= []; for (const id of changedSections(x)) if (!x.changes.some((c) => c.section === id)) x.changes.push({ section: id, change: '', reason: '' }) })}>Add a row for each changed section</Btn>
          <Btn tone="grey" onClick={() => download(`IB-edition-${prev.edition}-to-${ib.edition}-tracked.html`, trackedHtml(ib), 'text/html')}>Download the tracked-changes copy</Btn></div>
        {changed.filter((id) => id !== 'rsi').length > 0 && <div className="text-xs space-y-1"><p className="text-lab-text-muted">Tracked changes by section:</p><div className="flex flex-wrap gap-1">{changed.filter((id) => id !== 'rsi').map((id) => <Btn key={id} tone={show === id ? 'blue' : 'grey'} className="px-2 py-0.5" onClick={() => setShow(show === id ? null : id)}>{sectionLabel(id)}</Btn>)}</div>
          {show && <p className="rounded border border-lab-line p-2 text-sm leading-relaxed">{trackedSection(ib, show).map((sg, i) => sg.t === '=' ? <span key={i}>{sg.s}</span> : sg.t === '-' ? <del key={i} className="text-lab-red">{sg.s}</del> : <ins key={i} className="text-lab-cdsco no-underline bg-lab-cdsco-soft/40">{sg.s}</ins>)}</p>}</div>}
      </Panel>}
      {rc && rc.changes.length > 0 && <Panel title="The RSI change and what to file" sub={`Against edition ${prev!.edition} (Q7.16). ${rc.substantial ? 'Substantial: a term added or removed, or a frequency changing category.' : 'Not substantial for the RSI: format or exposure within the category.'} Classify it in the protocol's amendment (Versions and amendments) as "${rc.substantial ? 'Changes the reference safety information' : 'Updates the IB without changing the RSI'}".`}>
        <ul className="text-sm list-disc pl-5">{rc.changes.map((c) => <li key={c.text}>{c.text}</li>)}</ul>
        <Table head={['Region', 'What to file']} rows={(['US', 'EU', 'IN'] as const).map((r) => [r === 'IN' ? 'India' : r, rc.file[r].text])} />
      </Panel>}
      <Panel title="Distribution log" sub="Each edition and addendum, to each investigator and ethics committee, with the dates sent and acknowledged (US 312.55; IB-V04).">
        <Table head={['Edition', 'Addendum', 'Recipient', 'Role', 'Site', 'Sent', 'Acknowledged', '']} rows={(ib.distribution ?? []).map((x, i) => {
          const set = (fn: (y: NonNullable<Ib['distribution']>[number]) => void) => setIb((z) => { fn(z.distribution![i]) })
          return [<input type="number" className={inputCls + ' w-16'} aria-label="Edition" value={x.edition} onChange={(e) => set((y) => { y.edition = Number(e.target.value) || 1 })} />,
            <input className={inputCls + ' w-16'} aria-label="Addendum" value={x.addendum ?? ''} onChange={(e) => set((y) => { y.addendum = e.target.value || undefined })} />,
            <input className={inputCls + ' min-w-36'} aria-label="Recipient" value={x.recipient} onChange={(e) => set((y) => { y.recipient = e.target.value })} />,
            <Select aria-label="Role" value={x.role} onChange={(e) => set((y) => { y.role = e.target.value as typeof y.role })} options={['investigator', 'ethics committee', 'regulator'].map((v) => ({ value: v, label: v }))} />,
            <input className={inputCls + ' min-w-28'} aria-label="Site" value={x.site} onChange={(e) => set((y) => { y.site = e.target.value })} />,
            <input className={inputCls + ' w-28'} aria-label="Sent" value={x.sent} onChange={(e) => set((y) => { y.sent = e.target.value })} />,
            <input className={inputCls + ' w-28'} aria-label="Acknowledged" value={x.acknowledged} onChange={(e) => set((y) => { y.acknowledged = e.target.value })} />,
            <Btn tone="red" className="px-2 py-0.5" onClick={() => setIb((z) => { z.distribution!.splice(i, 1) })}>Remove</Btn>]
        })} empty="Nothing sent yet." />
        <Btn tone="grey" onClick={() => setIb((x) => { x.distribution = [...(x.distribution ?? []), { id: `D${Date.now().toString(36)}`, edition: x.edition, recipient: '', role: 'investigator', site: '', sent: today, acknowledged: '' }] })}>Add a recipient</Btn>
      </Panel>
      <Panel title="Addenda for urgent safety information" sub="A dated addendum between editions, with a Dear Investigator Letter, routed by urgency (CTCG Q&A addendum, item 13). It may change any section except the RSI, and is folded into the next edition.">
        {(ib.addenda ?? []).map((a, i) => (
          <div key={a.id} className="rounded border border-lab-line p-2 space-y-2">
            <div className="flex flex-wrap items-end gap-2 text-sm">
              <span className="font-mono">{a.id}</span>
              {D('Sponsor aware', a.aware, (v) => setA(i, (x) => { x.aware = v }))}
              {D('Released', a.date, (v) => setA(i, (x) => { x.date = v }))}
              <label className="text-lab-text-muted">Urgency<Select value={a.urgency} onChange={(e) => setA(i, (x) => { x.urgency = e.target.value as IbAddendum['urgency'] })} options={[{ value: 'urgent', label: 'Urgent or affects benefit-risk' }, { value: 'low', label: 'Low impact' }]} /></label>
              {a.urgency === 'urgent' && D('Urgent safety measure notified', a.usmNotified, (v) => setA(i, (x) => { x.usmNotified = v }))}
              {D('Dear Investigator Letter sent', a.dilSent, (v) => setA(i, (x) => { x.dilSent = v }))}
              <Btn tone="red" className="px-2 py-0.5" onClick={() => setIb((x) => { x.addenda!.splice(i, 1) })}>Remove</Btn>
            </div>
            <label className="text-xs text-lab-text-muted block">Reason<input className={inputCls} value={a.reason} onChange={(e) => setA(i, (x) => { x.reason = e.target.value })} /></label>
            <label className="text-xs text-lab-text-muted block">Trials affected (comma-separated)<input className={inputCls} value={a.trials.join(', ')} onChange={(e) => setA(i, (x) => { x.trials = e.target.value.split(',').map((y) => y.trim()).filter(Boolean) })} /></label>
            {Object.entries(a.sections).map(([sid, txt]) => <label key={sid} className="text-xs text-lab-text-muted block">New text of {sectionLabel(sid)} <button className="underline text-lab-red" onClick={() => setA(i, (x) => { delete x.sections[sid] })}>remove</button><TextArea className="min-h-16" value={txt} onChange={(e) => setA(i, (x) => { x.sections[sid] = e.target.value })} /></label>)}
            <Select aria-label="Add a section to the addendum" className="text-xs max-w-sm" value="" onChange={(e) => { const sid = e.target.value; if (sid) setA(i, (x) => { x.sections[sid] = ib.sections[sid] ?? '' }) }} options={[{ value: '', label: 'Add a section it changes…' }, ...IB_SECTIONS.map((x) => ({ value: x.id, label: `${x.num} ${x.title}` }))]} />
            <ol className="text-xs list-decimal pl-5 text-lab-text-muted">{addendumRoute(a).map((r) => <li key={r}>{r}</li>)}</ol>
          </div>))}
        <Btn tone="grey" onClick={() => setIb((x) => { x.addenda = [...(x.addenda ?? []), blankAdd()] })}>Add an addendum</Btn>
      </Panel>
      <Panel title="Authorised product" sub="For an authorised product used within its licence, the SmPC can replace the IB (section 4.8 as the EU RSI). For a new use, an IB for that use is needed (E6(R3)).">
        <div className="flex flex-wrap items-end gap-2 text-sm">
          <label className="text-lab-text-muted">Stage<Select value={ib.stage ?? 'late'} onChange={(e) => setIb((x) => { x.stage = e.target.value as Ib['stage'] })} options={[{ value: 'fih', label: 'First-in-human' }, { value: 'late', label: 'In development' }, { value: 'authorised', label: 'Authorised' }]} /></label>
          {ib.stage === 'authorised' && <label className="text-lab-text-muted">The trial relies on<Select value={ib.basis ?? 'ib'} onChange={(e) => setIb((x) => { x.basis = e.target.value as 'ib' | 'smpc' })} options={[{ value: 'smpc', label: 'The SmPC' }, { value: 'ib', label: 'An IB for this use' }]} /></label>}
        </div>
        {ib.stage === 'authorised' && <>
          <div className="grid sm:grid-cols-4 gap-2 text-sm">
            {(['version', 'date', 'indication', 'population'] as const).map((k) => <label key={k} className="text-lab-text-muted">SmPC {k}<input className={inputCls} value={ib.smpc?.[k] ?? ''} onChange={(e) => setIb((x) => { x.smpc = { version: '', date: '', indication: '', population: '', ...(x.smpc ?? {}), [k]: e.target.value } })} /></label>)}
          </div>
          {ib.smpc && <p className="text-sm">The trial ({d.design['Population Diagnosis or Condition'] || 'no condition given'}, ages {d.facts.ageMin} to {d.facts.ageMax}) {differsFromLicence(d, ib.smpc) ? <Pill tone="amber">differs from the licence</Pill> : <Pill tone="green">is within the licence</Pill>}</p>}
        </>}
      </Panel>
    </div>
  )
}
