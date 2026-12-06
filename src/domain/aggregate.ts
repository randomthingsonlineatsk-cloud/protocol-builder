// RSI change proposals from the Aggregate Report Planner (a separate app). When a PBRER or DSUR
// finds a new important risk while trials are running, the planner exports an "aggregate/rsi-change"
// file; the IB module lists it on the RSI tab until the writer adds the reaction to the RSI (to be
// completed with its frequency and cases, as every RSI row is) or records why it is not added.
// Keep in step with aggregate-report-planner/src/domain/pbrer.ts (rsiChangeFile, schema 1).
import type { Ib } from './ib'

export const RSI_CHANGE_FORMAT = 'aggregate/rsi-change'
export interface RsiProposal {
  id: string; term: string; category: string; proposal: string
  foundIn: { report: string; dataLockPoint: string }
  product: string; received: string; from: { userId: string | null; classId: string | null }
  status: 'open' | 'added' | 'not added'; note: string
}

export function parseRsiChange(text: string, productName: string): { proposal: RsiProposal; warnings: string[] } {
  let d: Record<string, any>
  try { d = JSON.parse(text) } catch { throw new Error('This file is not valid JSON.') }
  if (d?.format !== RSI_CHANGE_FORMAT) throw new Error('This is not an RSI change file from the Aggregate Report Planner.')
  if ((d.schema ?? 1) > 1) throw new Error('This RSI change file was made by a newer version of the Aggregate Report Planner.')
  if (!d.change?.term) throw new Error('The RSI change file names no reaction.')
  const warnings: string[] = []
  const names = [d.product?.brand, d.product?.inn].filter(Boolean).map((x: string) => x.toLowerCase())
  if (productName && names.length && !names.some((n) => productName.toLowerCase().includes(n))) warnings.push(`The file is for ${d.product?.brand ?? d.product?.inn}; this IB is for ${productName}.`)
  return {
    warnings,
    proposal: {
      id: `rsi-${Date.now().toString(36)}`, term: String(d.change.term), category: String(d.change.category ?? ''), proposal: String(d.change.proposal ?? ''),
      foundIn: { report: String(d.foundIn?.report ?? 'periodic report'), dataLockPoint: String(d.foundIn?.dataLockPoint ?? '') },
      product: String(d.product?.brand ?? d.product?.inn ?? ''), received: new Date().toISOString().slice(0, 10),
      from: { userId: d.userId ?? null, classId: d.classId ?? null }, status: 'open', note: '',
    },
  }
}

/** Adds the reaction to the RSI as a new row to complete (frequency and cases are the writer's job). */
export function addToRsi(ib: Ib, id: string, term: string) {
  const p = (ib.pendingRsi ?? []).find((x) => x.id === id)
  if (!p) return
  if (!ib.rsi.some((r) => r.term.toLowerCase() === term.toLowerCase())) ib.rsi.push({ term, soc: '', frequency: '', aka: [], added: true, note: `Proposed by the ${p.foundIn.report} with DLP ${p.foundIn.dataLockPoint} (${p.category}).` })
  p.status = 'added'; p.note = p.note || `Added as ${term}.`
}
export const openProposals = (ib: Ib) => (ib.pendingRsi ?? []).filter((p) => p.status === 'open')
