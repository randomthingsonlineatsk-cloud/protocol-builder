import { useState } from 'react'
import { DRILL_CASES, drillKey, gradeDrill, type DrillAnswer } from '../domain/ibmissions'
import { REGIONS, type Region, type Verdict } from '../domain/rsi'
import { hrpIb } from '../domain/ib'
import { Btn, Panel, Pill } from './ui'

const KEY = 'protocol-builder:drill-expectedness'
const best = (): number | null => { try { const v = localStorage.getItem(KEY); return v === null ? null : Number(v) } catch { return null } }
const ib = hrpIb()
const OPTS: { v: Verdict; label: string }[] = [{ v: 'expected', label: 'Expected' }, { v: 'unexpected', label: 'Unexpected' }, { v: 'not-susar', label: 'Not serious' }]

// The expectedness drill: ten VERDANT-1 cases judged in each region against Ostrevia's RSI in force
// on the onset date (edition 2 or 3), with the reason for every call once checked.
export default function Drill() {
  const [a, setA] = useState<DrillAnswer>({}), [done, setDone] = useState(false), [top, setTop] = useState(best)
  const key = drillKey(ib), g = gradeDrill(a, ib)
  const all = DRILL_CASES.every((c) => REGIONS.every((r) => a[c.id]?.[r.id]))
  const pick = (id: string, r: Region, v: Verdict) => { setDone(false); setA({ ...a, [id]: { ...a[id], [r]: v } }) }
  const check = () => { setDone(true); if (top === null || g.score > top) { setTop(g.score); try { localStorage.setItem(KEY, String(g.score)) } catch { /* storage blocked */ } } }
  return (
    <Panel title="Expectedness drill" sub="Ten cases from VERDANT-1. Ostrevia’s RSI: edition 2 lists raised ALT; edition 3 adds upper respiratory tract infection. Edition 3 took effect in the US on 15 November 2025 (no approval needed), in the EU on 20 January 2026 (approved as a substantial modification) and in India on 10 February 2026. For each region, is the case expected, unexpected, or not serious?"
      right={top !== null && <Pill tone={top >= 80 ? 'green' : 'amber'}>best {top}</Pill>}>
      <ol className="space-y-3 text-sm">{DRILL_CASES.map((c) => (
        <li key={c.id} className="rounded border border-lab-line p-2">
          <p><span className="font-mono text-xs">{c.id}</span> <b>{c.term}</b>, onset {c.onset}{c.outcome !== 'other' ? `, ${c.outcome}` : ''}. {c.story}</p>
          <div className="grid sm:grid-cols-3 gap-2 mt-1">{REGIONS.map((r) => { const k = key[c.id][r.id], mine = a[c.id]?.[r.id]; return (
            <div key={r.id} className="text-xs"><p className="font-mono text-lab-text-muted">{r.label}</p>
              <div className="flex gap-2 flex-wrap">{OPTS.map((o) => <label key={o.v} className="flex items-center gap-1"><input type="radio" name={`${c.id}-${r.id}`} checked={mine === o.v} onChange={() => pick(c.id, r.id, o.v)} />{o.label}</label>)}</div>
              {done && mine && <p className={mine === k.verdict ? 'text-lab-cdsco' : 'text-lab-amber'}>{mine === k.verdict ? 'Right. ' : `Not quite: ${k.verdict === 'not-susar' ? 'not serious' : k.verdict}. `}{k.why}</p>}
            </div>) })}</div>
        </li>))}</ol>
      <div className="flex items-center gap-3"><Btn disabled={!all} onClick={check}>Check the calls</Btn>{done && <Pill tone={g.score >= 80 ? 'green' : 'amber'}>{g.right} of {g.of} right ({g.score})</Pill>}</div>
    </Panel>
  )
}
