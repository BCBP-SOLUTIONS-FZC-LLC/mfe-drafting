import type { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type {
  AnswerRequest,
  DraftFrame,
  DraftRequest,
  FactResolution,
  RegenerateRequest,
  VerdictFrame,
} from '../../domain/entities/generation'

export type StreamEvent =
  | { kind: 'draft'; frame: DraftFrame }
  | { kind: 'verdict'; frame: VerdictFrame }
  /** The terminal `error` frame (INFERENCE_UNAVAILABLE | INTERNAL_ERROR). */
  | { kind: 'error'; problem: ProblemError }

export type StreamCall = { idempotencyKey: string; signal: AbortSignal }

/**
 * The AI streams (R-2 answers, R-3 section drafts, A-6 regenerate). Each call resolves when the
 * stream is open (2xx) and rejects with a ProblemError for a refusal before the first byte. The
 * iterator ends normally after `verdict` or `error`, and throws on a drop (network, idle timeout).
 */
export interface GenerationStream {
  answer(body: AnswerRequest, o: StreamCall): Promise<AsyncIterable<StreamEvent>>
  draft(body: DraftRequest, o: StreamCall): Promise<AsyncIterable<StreamEvent>>
  regenerateSection(
    artefactId: string,
    ref: string,
    body: RegenerateRequest,
    o: { signal: AbortSignal },
  ): Promise<AsyncIterable<StreamEvent>>
  /** A-7: `{ conflict_id, resolution }`. For keep_established and update_fact the caller then regenerates. */
  resolveFactConflict(
    artefactId: string,
    ref: string,
    body: { conflictId: string; resolution: FactResolution },
    o: { signal: AbortSignal },
  ): Promise<{ proceeds: boolean; flaggedSectionIds: readonly string[] }>
}
