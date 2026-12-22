// Both libraries are large, so each loads only when a file is opened or downloaded.
import type { IRunOptions, Paragraph, Table } from 'docx'
import type { DocumentFiles } from '../../application/ports/documentFiles'
import type { RichNode } from '../../domain/entities/richText'

const NUMBERED = 'numbered'

async function writeDocx(title: string, body: RichNode): Promise<Blob> {
  const docx = await import('docx')
  const align: Record<string, (typeof docx.AlignmentType)[keyof typeof docx.AlignmentType]> = {
    left: docx.AlignmentType.LEFT,
    center: docx.AlignmentType.CENTER,
    right: docx.AlignmentType.RIGHT,
    justify: docx.AlignmentType.JUSTIFIED,
  }
  const headings = [docx.HeadingLevel.HEADING_1, docx.HeadingLevel.HEADING_2, docx.HeadingLevel.HEADING_3]

  const run = (node: RichNode) => {
    const has = (type: string) => node.marks?.some((mark) => mark.type === type) ?? false
    const options: IRunOptions = {
      text: node.text ?? '',
      bold: has('bold'),
      italics: has('italic'),
      strike: has('strike'),
      ...(has('underline') ? { underline: {} } : {}),
      ...(has('highlight') ? { highlight: 'yellow' as const } : {}),
    }
    return new docx.TextRun(options)
  }

  type List = { kind: 'bullet' | 'numbered'; level: number }
  const blocks = (node: RichNode, list?: List): (Paragraph | Table)[] => {
    const inner = (next?: List) => (node.content ?? []).flatMap((child) => blocks(child, next))
    switch (node.type) {
      case 'paragraph':
      case 'heading':
      case 'codeBlock': {
        const textAlign = node.attrs?.textAlign as string | undefined
        return [
          new docx.Paragraph({
            children: (node.content ?? []).map(run),
            ...(node.type === 'heading' ? { heading: headings[Number(node.attrs?.level ?? 1) - 1] } : {}),
            ...(textAlign ? { alignment: align[textAlign] } : {}),
            ...(list?.kind === 'bullet' ? { bullet: { level: list.level } } : {}),
            ...(list?.kind === 'numbered' ? { numbering: { reference: NUMBERED, level: list.level } } : {}),
          }),
        ]
      }
      case 'bulletList':
        return inner({ kind: 'bullet', level: list ? list.level + 1 : 0 })
      case 'orderedList':
        return inner({ kind: 'numbered', level: list ? list.level + 1 : 0 })
      case 'table':
        return [
          new docx.Table({
            width: { size: 100, type: docx.WidthType.PERCENTAGE },
            rows: (node.content ?? []).map(
              (row) =>
                new docx.TableRow({
                  children: (row.content ?? []).map(
                    (cell) => new docx.TableCell({ children: (cell.content ?? []).flatMap((child) => blocks(child)) }),
                  ),
                }),
            ),
          }),
        ]
      default:
        return inner(list)
    }
  }

  const file = new docx.Document({
    numbering: {
      config: [
        {
          reference: NUMBERED,
          levels: [0, 1, 2, 3].map((level) => ({
            level,
            format: docx.LevelFormat.DECIMAL,
            text: `%${level + 1}.`,
            alignment: docx.AlignmentType.START,
            style: { paragraph: { indent: { left: 720 * (level + 1), hanging: 360 } } },
          })),
        },
      ],
    },
    sections: [
      { children: [new docx.Paragraph({ text: title, heading: docx.HeadingLevel.TITLE }), ...blocks(body)] },
    ],
  })
  return docx.Packer.toBlob(file)
}

async function readDocx(data: ArrayBuffer): Promise<string> {
  const mammoth = (await import('mammoth')).default
  // The browser build reads `arrayBuffer`, the Node build (tests) reads `buffer`.
  const input = { arrayBuffer: data, buffer: data } as unknown as { arrayBuffer: ArrayBuffer }
  return (await mammoth.convertToHtml(input)).value
}

export const docxFiles: DocumentFiles = { readDocx, writeDocx }
