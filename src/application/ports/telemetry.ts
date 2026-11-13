/** What application and presentation report. Infrastructure implements it with the platform SDK. */
export const SCREENS = ['info', 'sections', 'section', 'generation', 'approval'] as const
export type DraftingScreen = (typeof SCREENS)[number]
export type LoadTrigger = 'initial' | 'refresh'
export type LoadOutcome = 'success' | 'error'
export const ACTIONS = ['save', 'submit', 'review', 'regenerate', 'approve_outline', 'sign', 'insert'] as const
export type DraftingAction = (typeof ACTIONS)[number]
export type ActionOutcome = 'success' | 'failure' | 'error'

export interface DraftingTelemetry {
  screenLoadFinished(e: { screen: DraftingScreen; trigger: LoadTrigger; outcome: LoadOutcome; seconds: number }): void
  stepUpRequested(): void
  stepUpFinished(outcome: ActionOutcome): void
  actionFinished(action: DraftingAction, outcome: ActionOutcome): void
}
