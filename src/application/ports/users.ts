/** IAM `POST /users:batch`: display names for up to 200 user ids (LLM-UX-13: never show a bare id). */
export type UserBatch = { users: Readonly<Record<string, string>>; missing: readonly string[] }

export interface Users {
  batch(ids: readonly string[], o: { signal: AbortSignal }): Promise<UserBatch>
}
