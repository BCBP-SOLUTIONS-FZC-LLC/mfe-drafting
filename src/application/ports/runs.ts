import type { Recipient, Run, RunEvent, RunHandle, RunSignal } from '../../domain/entities/run'
import type { OutlineSection } from '../../domain/entities/drafting'

export type RunCallOptions = { signal: AbortSignal }

/**
 * R&G's workflow routes for one long-form run. Each rejects with a ProblemError: 404 ARTEFACT_NOT_FOUND (also what a
 * withdrawn grant looks like), 409 WORKFLOW_STATE_CONFLICT (a stale outline version, a run that is not paused),
 * 503 WORKFLOW_ENGINE_UNAVAILABLE, and the usual 403s.
 */
export interface Runs {
  /** W-2. Read from R&G's own store, never from the workflow engine. */
  get(generationId: string, o: RunCallOptions): Promise<Run>
  /** W-5. Completed sections stay durable and readable. The reason is free text of at most 256 characters. */
  cancel(generationId: string, reason: string | undefined, o: RunCallOptions): Promise<RunSignal>
  /** W-7: resume a run suspended on quota. */
  resume(generationId: string, o: RunCallOptions): Promise<RunSignal>
  /** W-3. `outlineVersion` is the version the user saw. */
  approveOutline(generationId: string, outlineVersion: number, o: RunCallOptions): Promise<RunSignal>
  /** W-4. Entries are refs and types, never content; at most 200. */
  reviseOutline(generationId: string, outlineVersion: number, sections: readonly OutlineSection[], o: RunCallOptions): Promise<RunSignal>
  /** A-5: regenerate a whole document from `baseVersionId`. 202 with the new run, or the existing one on a repeat. */
  regenerateDocument(
    artefactId: string,
    body: { baseVersionId: string; instruction?: string; recipients?: readonly Recipient[] },
    o: RunCallOptions & { idempotencyKey?: string },
  ): Promise<RunHandle>
}

/**
 * The Workflow Stream Gateway for one run. Events are an enhancement: they only say "read W-2 again", and polling
 * alone keeps the screen correct. `subscribe` returns the function that closes the subscription.
 */
export interface RunEvents {
  subscribe(target: { generationId: string; artefactId: string }, handlers: { onEvent: (e: RunEvent) => void; onResync: () => void }): () => void
}

/** What Tender knows about a tender's section types. Tender has no API yet: a fixture stands in (blocked on Tender). */
export interface OutlineCatalogue {
  /**
   * `labels`: section type to its Domain Profile display name. `skeleton`: the section types of the Deliverable,
   * which a person may add to an outline.
   */
  read(tenderId: string, o: RunCallOptions): Promise<{ labels: Readonly<Record<string, string>>; skeleton: readonly string[] }>
}
