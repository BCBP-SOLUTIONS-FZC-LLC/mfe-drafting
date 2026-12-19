// Logs and traces reach the platform SDK and nothing else: the test platform's in-memory collector is the only sink.
import { createApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { mockApi, mockSse } from '@bcbp-solutions-fzc-llc/frontend-sdk/testing'
import { describe, expect, it } from 'vitest'
import { httpGenerationStream } from '../../../src/infrastructure/api/generationStream.http'
import { log } from '../../../src/infrastructure/telemetry/logs'
import { metricsTelemetry } from '../../../src/infrastructure/telemetry/metrics'
import { span, startSpan } from '../../../src/infrastructure/telemetry/traces'
import { startPlatform } from '../../fixtures/platform'

const call = () => ({ idempotencyKey: 'k', signal: new AbortController().signal })
const BODY = { question: 'q', scope: { collectionTypes: ['tenant'] }, requestedMode: 'assistance' } as never

async function drain(it: AsyncIterable<unknown>) {
  try {
    for await (const e of it) void e
  } catch {
    /* the stream's own failure is the case */
  }
}

describe('logs', () => {
  it('go to the SDK logger, tagged with this remote, and redact sensitive fields', () => {
    const platform = startPlatform()
    log('warn', 'drafting thing failed', { screen: 'run', token: 'secret-value' })
    const record = platform.logs.find((l) => l.body === 'drafting thing failed')
    expect(record).toMatchObject({ level: 'warn', attributes: { mfe: 'drafting', screen: 'run', token: '[REDACTED]' } })
  })

  it('is part of the telemetry port', () => {
    const platform = startPlatform()
    metricsTelemetry.log('info', 'via the port')
    expect(platform.logs.map((l) => l.body)).toContain('via the port')
  })
})

describe('traces', () => {
  it('span() records an ended span with its attributes, and marks a thrown error', async () => {
    const platform = startPlatform()
    await span('drafting.test.ok', async () => 1, { screen: 'run' })
    await expect(span('drafting.test.bad', async () => { throw new Error('boom') })).rejects.toThrow('boom')
    expect(platform.spans.find((s) => s.name === 'drafting.test.ok')).toMatchObject({ attributes: { screen: 'run' }, status: expect.not.stringMatching('error') })
    expect(platform.spans.find((s) => s.name === 'drafting.test.bad')?.status).toBe('error')
  })

  it('startSpan() is ended by the caller', () => {
    const platform = startPlatform()
    const s = startSpan('drafting.test.manual', { kind: 'draft' })
    expect(platform.spans.some((x) => x.name === 'drafting.test.manual')).toBe(false)
    s.end()
    expect(platform.spans.some((x) => x.name === 'drafting.test.manual')).toBe(true)
  })
})

describe('the AI stream span', () => {
  const stream = () => httpGenerationStream(createApiClient({ mfe: 'drafting' }))

  it('covers one stream and ends with it', async () => {
    const platform = startPlatform()
    mockApi({ 'POST /v1/answers': () => mockSse([{ event: 'verdict', data: JSON.stringify({ evidence_tier: 'SUPPORTED' }) }]) })
    await drain(await stream().answer(BODY, call()))
    expect(platform.spans.filter((s) => s.name === 'drafting.ai.stream')).toEqual([expect.objectContaining({ attributes: { kind: 'answer' }, status: expect.not.stringMatching('error') })])
  })

  it('marks a dropped stream as failed', async () => {
    const platform = startPlatform()
    mockApi({ 'POST /v1/answers': () => mockSse([{ event: 'draft', data: JSON.stringify({ delta: 'x' }) }]) })
    await drain(await stream().answer(BODY, call()))
    expect(platform.spans.find((s) => s.name === 'drafting.ai.stream')?.status).toBe('error')
  })

  it('ends the span when the stream could not be opened', async () => {
    const platform = startPlatform()
    mockApi({ 'POST /v1/answers': () => new Response('{}', { status: 500, headers: { 'content-type': 'application/problem+json' } }) })
    await expect(stream().answer(BODY, call())).rejects.toBeDefined()
    expect(platform.spans.find((s) => s.name === 'drafting.ai.stream')?.status).toBe('error')
  })
})
