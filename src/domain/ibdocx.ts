// The Investigator's Brochure as a Word document, built from the same outline as the print layout:
// title page, table of contents, every section with its tables, and the reference safety
// information boxed in its own section. Header: product code and edition; footer: page numbers.
import { AlignmentType, BorderStyle, Document, Footer, Header, HeadingLevel, PageNumber, Packer, Paragraph, ShadingType, Table, TableCell, TableOfContents, TableRow, TextRun, WidthType } from 'docx'
import { estimatePageNumbers } from 'docx/layout'
import type { Ib } from './ib'
import type { ProtocolData } from './types'
import { blankFront, ibOutline } from './ibdoc'

const P = (text: string, o: { bold?: boolean; size?: number; italics?: boolean } = {}) => new Paragraph({ children: [new TextRun({ text, bold: o.bold, italics: o.italics, size: o.size })], spacing: { after: 120 } })
const cell = (text: string, head = false) => new TableCell({ children: text.split('\n').map((t) => new Paragraph({ children: [new TextRun({ text: t, bold: head, size: 16 })] })), shading: head ? { type: ShadingType.CLEAR, fill: 'E7E6E6', color: 'auto' } : undefined })
const table = (head: string[], rows: string[][]) => new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ tableHeader: true, children: head.map((h) => cell(h, true)) }), ...rows.map((r) => new TableRow({ children: r.map((c) => cell(c)) }))] })
const HEAD = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3]

export function ibDocx(ib: Ib, d?: ProtocolData | null): Document {
  const fr = ib.front ?? blankFront(), name = fr.productName || ib.productId
  const body: (Paragraph | Table)[] = []
  for (const o of ibOutline(ib, d)) {
    const depth = o.num.split('.').length
    body.push(new Paragraph({ text: `${o.num} ${o.title}`, heading: HEAD[Math.min(depth - 1, 2)] }))
    const box = o.id === 'rsiIntro' ? { border: { top: { style: BorderStyle.SINGLE, size: 12, color: '333333' }, bottom: { style: BorderStyle.SINGLE, size: 12, color: '333333' }, left: { style: BorderStyle.SINGLE, size: 12, color: '333333' }, right: { style: BorderStyle.SINGLE, size: 12, color: '333333' } } } : {}
    for (const t of o.text.split(/\n{2,}/).filter((x) => x.trim())) body.push(new Paragraph({ children: [new TextRun(t)], spacing: { after: 120 }, ...box }))
    for (const t of o.tables) body.push(P(t.caption, { bold: true, size: 18 }), table(t.head, t.rows), P(''))
    if (o.refs.length) body.push(P('References', { bold: true, size: 18 }), ...o.refs.map((r, i) => P(`${i + 1}. ${r}`, { size: 18 })))
  }
  const tp = [
    P("Fictional Investigator's Brochure written in the Protocol Builder (training only). ICH E6(R3) Appendix A.", { italics: true, size: 18 }),
    new Paragraph({ children: [new TextRun({ text: `Investigator's Brochure: ${name}`, bold: true, size: 32 })], spacing: { after: 300 } }),
    table(['Title page element', 'Value'], [['Sponsor', fr.sponsor], ['Investigational product', name], ['Product code', fr.code], ['Edition', String(ib.edition)], ['Edition replaced', fr.editionReplaced ? String(fr.editionReplaced) : (ib.edition === 1 ? 'None (first edition)' : '')], ['Release date', ib.date], ['Data cut-off date', fr.dataCutoff]].filter((r) => r[1])),
    ...(fr.confidentiality ? [P(fr.confidentiality, { italics: true, size: 18 })] : []),
    ...(fr.signatory ? [P('Sponsor approval', { bold: true }), table(['Name', 'Title', 'Date'], [[fr.signatory.name, fr.signatory.title, fr.signatory.date]])] : []),
    new Paragraph({ children: [new TextRun({ text: 'Table of contents', bold: true, size: 28 })], pageBreakBefore: true, spacing: { after: 200 } }),
    new TableOfContents('Table of contents', { hyperlink: true, headingStyleRange: '1-3' }),
  ]
  const header = new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `${fr.code || name} · IB edition ${ib.edition}`, size: 16, color: '666666' })] })] })
  const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: ['Page ', PageNumber.CURRENT, ' of ', PageNumber.TOTAL_PAGES], size: 16 })] })] })
  return new Document({ creator: 'Protocol Builder', title: `${name} Investigator's Brochure edition ${ib.edition}`, description: "Fictional training Investigator's Brochure (ICH E6(R3) Appendix A)", pageNumbers: estimatePageNumbers,
    styles: { default: { document: { run: { font: 'Calibri', size: 21 } } } },
    sections: [{ headers: { default: header }, footers: { default: footer }, children: [...tp, new Paragraph({ text: '', pageBreakBefore: true }), ...body] }] })
}
export const ibDocxBlob = (ib: Ib, d?: ProtocolData | null) => Packer.toBlob(ibDocx(ib, d))
export const ibDocxBuffer = (ib: Ib, d?: ProtocolData | null) => Packer.toBuffer(ibDocx(ib, d))
