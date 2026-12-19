import type { Users } from '../ports/users'

const MAX_BATCH = 200

/**
 * Display names for `created_by` and `principal_id`, kept for the session. Ids are asked for in batches of at
 * most 200 and never twice. A failed batch (429 when rate-limited, or any error) is not an error for the page:
 * those ids read as unknown now and are asked for again on the next `load`. A person who is not found
 * (`missing`) stays unknown. `nameOf` is synchronous so a render can use it.
 */
export class UserNames {
  private readonly names = new Map<string, string>()
  private readonly gone = new Set<string>()
  private readonly asking = new Set<string>()
  private readonly port: Users

  constructor(port: Users) {
    this.port = port
  }

  /** The display name, or undefined while unknown, missing or failed. */
  nameOf(id: string | undefined): string | undefined {
    return id ? this.names.get(id) : undefined
  }

  /** Asks for the ids not known yet. Resolves true when it learned something new. */
  async load(ids: readonly (string | undefined)[], signal: AbortSignal): Promise<boolean> {
    const want = [...new Set(ids.filter((id): id is string => Boolean(id)))].filter(
      (id) => !this.names.has(id) && !this.gone.has(id) && !this.asking.has(id),
    )
    let learned = false
    for (let i = 0; i < want.length; i += MAX_BATCH) {
      const chunk = want.slice(i, i + MAX_BATCH)
      chunk.forEach((id) => this.asking.add(id))
      try {
        const res = await this.port.batch(chunk, { signal })
        for (const [id, name] of Object.entries(res.users)) {
          this.names.set(id, name)
          learned = true
        }
        res.missing.forEach((id) => this.gone.add(id))
      } catch {
        // Rate-limited or down: the page shows no name for now and asks again on its next load.
      } finally {
        chunk.forEach((id) => this.asking.delete(id))
      }
    }
    return learned
  }
}
