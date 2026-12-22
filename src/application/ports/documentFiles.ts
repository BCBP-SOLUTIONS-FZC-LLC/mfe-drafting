import type { RichNode } from '../../domain/entities/richText'

/** Word files in and out. The conversion happens in the browser; no file leaves it. */
export interface DocumentFiles {
  /** The file as HTML, which the editor parses against its own schema: what it does not know is dropped. */
  readDocx(data: ArrayBuffer): Promise<string>
  writeDocx(title: string, body: RichNode): Promise<Blob>
}
