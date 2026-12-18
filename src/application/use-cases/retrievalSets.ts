import type { RetrievalSet } from '../../domain/entities/sources'
import type { RetrievalSets } from '../ports/retrievalSets'

/**
 * Reads retrieval sets through the port and keeps each one for the session: a set is immutable apart from
 * `purged`, and the drawer opens several chunks of the same set. A failed read is not kept. The read is not
 * tied to one caller's signal (a cached read must not be cancelled by the first caller leaving); callers
 * ignore a result they no longer need. `refresh` always reads again (C9b does when it opens).
 */
export class RetrievalSetCache {
  private readonly reads = new Map<string, Promise<RetrievalSet>>()

  private readonly port: RetrievalSets

  constructor(port: RetrievalSets) {
    this.port = port
  }

  get(id: string): Promise<RetrievalSet> {
    return this.reads.get(id) ?? this.read(id)
  }

  refresh(id: string): Promise<RetrievalSet> {
    return this.read(id)
  }

  private read(id: string): Promise<RetrievalSet> {
    const pending = this.port.get(id, { signal: new AbortController().signal })
    this.reads.set(id, pending)
    pending.catch(() => {
      if (this.reads.get(id) === pending) this.reads.delete(id)
    })
    return pending
  }
}
