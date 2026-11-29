import { useRef, useState } from 'react'
import { useStore } from '../state'
import { current } from '../domain/project'
import { IB_SECTIONS, IB_RULES, blankIb, ibFromLibrary, ibFindings, citedEdition, type Ib } from '../domain/ib'
import { PRODUCTS } from '../domain/examples'
import { BUNDLED_NC, NC_HEAD, NC_TYPES, ncTableRows, readNcRecords } from '../domain/nonclinical'
import { E6_REF, IB_DOC_RULES, MARGIN_HEAD, REGION_NOTES, STAGES, TOX_HEADINGS, addLink, adrRows, blankFront, exposed, highestDose, ibDocFindings, ibHtml, ibMargins, marginRows, readStudyOutputs, refreshLinks, renderText, resolve, staleLinks, startingDose, summaryLength, WORDS_PER_PAGE, type LinkSource } from '../domain/ibdoc'
import { download } from '../domain/store'
import { Btn, Panel, Pill, Select, Table, Tabs, TextArea, inputCls } from './ui'

type Tab = 'document' | 'nonclinical' | 'clinical' | 'checks' | 'output'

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
      </div>
      <p className="text-xs text-lab-text-muted">The library fills the title page and the sections its data can give (properties, nonclinical, human pharmacokinetics and safety, the highest dose so far and the expected adverse reactions), and loads the nonclinical records where the Drug Development Simulator has them. The summary, introduction and guidance for the investigator are yours to write.</p>
    </Panel>
  )
  const doc = ibDocFindings(ib, d), fs = ibFindings(p!), ed = citedEdition(d)
  const all = [...fs, ...doc], high = all.filter((f) => f.severity === 'high').length
  return (
    <div className="space-y-4">
      <Panel title={`Investigator's Brochure: ${ib.front?.productName || PRODUCTS.find((x) => x.id === ib.productId)?.inn || ib.productId}, edition ${ib.edition}`} sub={`ICH E6(R3) Appendix A. The protocol ${ed ? `cites edition ${ed}` : 'cites no edition'} as the reference safety information.`}
        right={<div className="flex items-center gap-2"><Pill tone={high ? 'red' : all.length ? 'amber' : 'green'}>{all.length} finding{all.length === 1 ? '' : 's'}</Pill><Btn tone="grey" onClick={() => { if (window.confirm('Remove the IB from this project?')) act((pp) => { delete pp.ib }) }}>Remove the IB</Btn></div>}>
        <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: 'document', label: 'Document' }, { id: 'nonclinical', label: `Nonclinical (${ib.nonclinical?.length ?? 0})` }, { id: 'clinical', label: `Clinical data (${ib.adr?.length ?? 0})` }, { id: 'checks', label: `Checks (${all.length})` }, { id: 'output', label: 'Output' }]} />
      </Panel>
      {tab === 'document' && <DocumentTab ib={ib} setIb={setIb} />}
      {tab === 'nonclinical' && <NonclinicalTab ib={ib} setIb={setIb} />}
      {tab === 'clinical' && <ClinicalTab ib={ib} setIb={setIb} />}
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
      {IB_SECTIONS.map((s) => (
        <div key={s.id} className="space-y-4">
          <SectionPanel ib={ib} setIb={setIb} id={s.id} num={s.num} title={s.title} guidance={s.guidance}>
            {s.id === 'rsiIntro' && <>
              <Table head={['Expected adverse reaction (preferred term)', 'System organ class', 'Frequency', 'Also written as', '']} rows={ib.rsi.map((t, i) => [
                <input className={inputCls} aria-label="Term" value={t.term} onChange={(e) => setIb((x) => { x.rsi[i].term = e.target.value })} />,
                <input className={inputCls} aria-label="System organ class" value={t.soc} onChange={(e) => setIb((x) => { x.rsi[i].soc = e.target.value })} />,
                <input className={inputCls} aria-label="Frequency" value={t.frequency} onChange={(e) => setIb((x) => { x.rsi[i].frequency = e.target.value })} />,
                <input className={inputCls} aria-label="Also written as" value={t.aka.join('; ')} onChange={(e) => setIb((x) => { x.rsi[i].aka = e.target.value.split(';').map((y) => y.trim()).filter(Boolean) })} />,
                <Btn tone="red" className="px-2 py-0.5" onClick={() => setIb((x) => { x.rsi.splice(i, 1) })}>Remove</Btn>])} empty="No expected adverse reactions listed. With none, say so in the text above." />
              <Btn tone="grey" onClick={() => setIb((x) => { x.rsi.push({ term: '', soc: '', frequency: '', aka: [] }) })}>Add an expected adverse reaction</Btn>
            </>}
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
        <div className="grid sm:grid-cols-5 gap-2 text-sm">
          <label className="text-lab-text-muted">Dose<input type="number" min={0} className={inputCls} value={h?.dose ?? ''} onChange={(e) => setH((x) => { x.dose = Number(e.target.value) || 0 })} /></label>
          <label className="text-lab-text-muted">Unit<input className={inputCls} value={h?.unit ?? 'mg'} onChange={(e) => setH((x) => { x.unit = e.target.value })} /></label>
          <label className="text-lab-text-muted">AUC (ng·h/mL)<input type="number" min={0} className={inputCls} value={h?.auc ?? ''} onChange={(e) => setH((x) => { x.auc = Number(e.target.value) || null })} /></label>
          <label className="text-lab-text-muted">Cmax (ng/mL)<input type="number" min={0} className={inputCls} value={h?.cmax ?? ''} onChange={(e) => setH((x) => { x.cmax = Number(e.target.value) || null })} /></label>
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
  const fs = ibFindings(p!), doc = ibDocFindings(ib, d), stale = staleLinks(ib, dose)
  const list = (xs: typeof fs) => xs.length ? <ul className="space-y-1 text-sm">{xs.map((f) => <li key={f.id} className="flex gap-2"><Pill className="shrink-0" tone={f.severity === 'high' ? 'red' : f.severity === 'medium' ? 'amber' : 'grey'}>{f.severity}</Pill><span className="font-mono text-xs whitespace-nowrap shrink-0">{f.rule}</span><span>{f.text} <span className="text-xs text-lab-text-muted">Fix: {f.fix}</span></span></li>)}</ul> : null
  return (
    <div className="space-y-4">
      <Panel title={`The IB as a document: ${doc.length} finding${doc.length === 1 ? '' : 's'}`} sub="Title page, summary length, toxicology headings and comparisons, linked numbers, the first-in-human statements and the exposure margins."
        right={stale.length > 0 && <Btn tone="amber" onClick={() => act((pp) => { refreshLinks(pp.ib!, dose) })}>Refresh {stale.length} linked number{stale.length === 1 ? '' : 's'}</Btn>}>
        {list(doc) ?? <p className="text-sm text-lab-cdsco">No document findings.</p>}
        <details className="text-xs"><summary className="cursor-pointer">The rules</summary><Table head={['Rule', 'Severity', 'Checks that']} rows={IB_DOC_RULES.map((r) => [r.id, r.severity, r.title])} /></details>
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
  const printIt = () => { const w = window.open('', '_blank'); if (!w) return; w.document.write(ibHtml(ib, d)); w.document.close(); setTimeout(() => w.print(), 400) }
  return (
    <Panel title="The Investigator's Brochure" sub="Title page, table of contents, every section with its nonclinical, margin and adverse reaction tables, and the reference safety information boxed in its own section. Print it or save it as PDF from the print dialog, or download HTML or Word.">
      <div className="flex flex-wrap gap-2">
        <Btn onClick={printIt}>Print or save as PDF</Btn>
        <Btn tone="grey" onClick={() => download(`${base}.html`, ibHtml(ib, d), 'text/html')}>HTML</Btn>
        <Btn tone="grey" onClick={async () => { const { ibDocxBlob } = await import('../domain/ibdocx'); const b = await ibDocxBlob(ib, d); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${base}.docx`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) }}>Word document (DOCX)</Btn>
      </div>
      <iframe title="IB preview" className="w-full h-[36rem] rounded border border-lab-line bg-white" srcDoc={ibHtml(ib, d)} />
    </Panel>
  )
}
