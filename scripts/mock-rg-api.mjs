// A mock Retrieval & Generation (R&G) API for the local stack (docker-compose.yml, behind the Envoy gateway).
// Plain Node, no dependencies. The wire is snake_case, as R&G's. The ids are the ones the fixtures use (`art-1`,
// `gen-*`, `rs-*`, `ch-*`, `user-*`), so the screens and web-shell's Drafting links resolve against it. State is in
// memory: acting on a run changes what the next read returns. No authentication; local only.
//
// Routes (all under /api): W-2 runs and their actions, A-1..A-4 and A-9 artefacts, R-1 search, R-2/R-3/A-6 AI streams
// (server-sent events), R-5 retrieval sets, A-7 fact conflicts, users:batch, the stream-gateway ticket and events.
//
// AI stream cases: the request's instruction/question picks the case, so a screen can be driven by what it asks.
//   (anything)  a partial verdict with one miscited claim        "quota"      429 QUOTA_EXHAUSTED, Retry-After 3600
//   "supported" a fully supported verdict                        "missing"    422 REQUIRED_INPUT_MISSING
//   "refuse"    a refusal (INSUFFICIENT)                         "conflict"   a verdict that carries a fact conflict
//   "error"     an `error` frame after two draft frames          "drop"       the connection ends after two draft frames
import { createServer } from 'node:http'

const PORT = Number(process.env.PORT ?? 8099)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// ---- data ---------------------------------------------------------------------------------------------------------
const row = (ref, n, over = {}) => ({ ref, section_id: `sec-id-${n}`, state: 'pending', flagged_for_review: false, ...over })
const done = (ref, n, over = {}) =>
  row(ref, n, { state: 'complete', evidence_tier: 'SUPPORTED', section_version_no: 2, section_version_id: `sv-${n}`, retrieval_set_id: 'rs-1', ...over })
const OUTLINE = ['executive_summary', 'organization_profile', 'technical_approach', 'delivery_plan', 'risk_matrix'].map((t) => ({ ref: t, type: t }))
const ASSEMBLY = () => [done('sec-method', 1), row('sec-team', 2, { state: 'generating' }), row('sec-risk', 3)]
const counts = (s) => ({ total: s.length, complete: s.filter((x) => x.state === 'complete').length, gap: s.filter((x) => x.state === 'gap').length, failed: s.filter((x) => x.state === 'failed').length })
const run = (id, over = {}) => {
  const sections = over.sections ?? []
  return {
    generation_id: id, artefact_id: 'art-1', status: 'generating', current_stage: 'stage2', progress: counts(sections),
    outline: { state: 'approved', version: 2, sections: sections.map((s) => ({ ref: s.ref, type: s.ref })) },
    sections, established_facts: {}, coherence: { verdict: 'not_computed' }, scope_narrowed: false, origin: 'original', ...over,
  }
}
const seedRuns = () => [
  run('gen-tech-1', { status: 'awaiting_outline_approval', current_stage: 'outline', outline: { state: 'ready', version: 1, sections: OUTLINE, ready_at: '2026-12-18T09:00:00Z', gate_expires_at: '2030-01-15T00:00:00Z' }, sections: OUTLINE.map((e, i) => row(e.ref, i + 10)) }),
  run('gen-quota', { status: 'suspended', failure_reason: 'quota_exhausted', sections: [done('sec-method', 1), row('sec-team', 2, { state: 'generating' }), row('sec-risk', 3)] }),
  run('gen-finished', { status: 'complete', current_stage: 'coherence', coherence: { verdict: 'consistent', computed_at: '2026-12-18T10:00:00Z' }, established_facts: { access_method: 'crane', programme_length: '18 months' },
    sections: [done('sec-method', 1, { evidence_tier: 'PARTIAL' }), row('sec-team', 2, { state: 'gap', gap_reason: 'insufficient_twice' }), row('sec-risk', 3, { state: 'failed', failure_reason: 'inference_unavailable' })] }),
  run('gen-pending', { status: 'pending', current_stage: undefined, outline: { state: 'none', sections: [] }, sections: [] }),
  run('gen-outline-building', { status: 'outline_building', current_stage: 'outline', outline: { state: 'building', version: 1, sections: [] }, sections: [] }),
  run('gen-generating', { current_stage: 'stage1', established_facts: { access_method: 'crane' }, sections: [done('sec-method', 1, { flagged_for_review: true }), row('sec-team', 2, { state: 'generating' }), row('sec-risk', 3)] }),
  run('gen-suspended-tenant', { status: 'suspended', failure_reason: 'tenant_suspended', sections: ASSEMBLY() }),
  run('gen-failed', { status: 'failed', failure_reason: 'inference_unavailable', failed_at_stage: 'stage2', sections: ASSEMBLY() }),
  run('gen-cancelled', { status: 'cancelled', sections: ASSEMBLY() }),
  run('gen-scope-narrowed', { status: 'complete', current_stage: 'coherence', scope_narrowed: true, coherence: { verdict: 'conflicted', computed_at: '2026-12-18T10:00:00Z' }, established_facts: { access_method: 'crane' },
    sections: [done('sec-method', 1, { flagged_for_review: true }), done('sec-team', 2, { evidence_tier: undefined }), row('sec-risk', 3, { state: 'gap', gap_reason: 'insufficient_twice' })] }),
]
let runs = new Map(seedRuns().map((r) => [r.generation_id, r]))
let regenerations = 0

const eligibility = { state: 'GENERATABLE', requested_mode: 'assistance', effective_mode: 'assistance', clamped: false, profile_version: 'dp-1' }
const version = (n) => ({
  id: `av-${n}`, version_no: n, origin: n === 1 ? 'original' : 'regeneration', created_at: `2026-12-1${n}T10:00:00Z`,
  evidence_tier: n === 1 ? 'PARTIAL' : 'SUPPORTED', completeness: n === 1 ? 'partial' : 'complete', eligibility, superseded_by_section_edit: false,
})
const VERSIONS = [version(1), version(2)].reverse()
const ARTEFACT = {
  id: 'art-1', kind: 'tender_response', capability: 'drafting', status: 'active', archive_state: 'active', tender_id: 'tender-1', tender_section_ref: 'sec-method',
  created_by: 'user-1', created_at: '2026-12-11T10:00:00Z', updated_at: '2026-12-13T10:00:00Z', current_run_id: 'gen-finished', current_version: VERSIONS[0], record_version: 3,
}
const detail = (n) => ({
  ...version(n), instruction: n === 2 ? 'Make the transition plan more specific' : undefined, degradation_markers: [], delivery: 'delivered', model_profile_id: 'mp-1',
  prompt_hash: 'sha256:abc', domain_profile_version: 'dp-1', language_pack_version: 'lp-1', review_context_read: false,
  sections: [{
    section_version_id: `sv-${n}`, section_ref: 'sec-method', retrieval_set_id: 'rs-1', evidence_tier: n === 1 ? 'PARTIAL' : 'SUPPORTED', completeness: n === 1 ? 'partial' : 'complete',
    completeness_detail: { items_total: 4, items_addressed: n === 1 ? 3 : 4, missed_items: n === 1 ? ['Describe the transition plan'] : [] },
    groundedness: {
      supported: n === 1 ? 17 : 18, unsupported: n === 1 ? 1 : 0, miscited: n === 1 ? 1 : 0, gaps: 0, tiers_run: ['deterministic', 'judge'],
      claims: [
        { claim_ordinal: 1, outcome: 'supported', cited_chunk_ids: ['ch-1'] },
        { claim_ordinal: 2, outcome: n === 1 ? 'miscited' : 'supported', cited_chunk_ids: ['ch-2'], ...(n === 1 ? { corrected_chunk_ids: ['ch-7'] } : {}) },
      ],
      cited_document_versions: [{ document_id: 'doc-1', document_version: 2 }],
    },
    citation_map: { 'c-01': 'ch-1', 'c-02': 'ch-2' },
  }],
})
const SECTIONS = [
  { section_id: 'sec-id-1', section_ref: 'sec-method', section_type: 'method_statement', ordinal: 1, state: 'complete', is_foundation: true, evidence_tier: 'SUPPORTED', section_version_id: 'sv-2', section_version_no: 2, flagged_for_review: false },
  { section_id: 'sec-id-2', section_ref: 'sec-team', section_type: 'team', ordinal: 2, state: 'gap', is_foundation: false, flagged_for_review: false, gap_reason: 'insufficient_sources' },
]
const TEXTS = {
  1: 'The proposed approach follows a phased delivery model [c-01]. Reporting is monthly [c-02].',
  2: 'The proposed approach follows a phased delivery model covering discovery, build and transition [c-01]. Reporting is monthly [c-02].',
}

const chunk = (n, over = {}) => ({
  chunk_id: `ch-${n}`, rank: n, document_id: `doc-${n}`, document_title: n === 1 ? 'Master Services Agreement' : n === 2 ? 'Security Policy' : 'Delivery Playbook', document_version: 2,
  heading_path: '3 › 3.4 Access', clause_ref: `3.4.${n}`, document_role: 'requirements', language: 'en',
  excerpt: `Mock excerpt ${n}: the supplier shall deliver in phases and report progress monthly.`, excerpt_is_translation: false, collection_id: 'col-tender', collection_weight: 1, purged: false,
  rerank_score: 0.9 - n / 20, fused_score: 0.8 - n / 20, ...over,
})
const setBase = { tender_id: 'tender-1', artefact_id: 'art-1', grant_level_applied: 'search', domain_profile_version: 'dp-1', language_pack_version: 'lp-1', profile_source: 'tenant', reranker_ran: true, grant_level_clamped: false, purges: [] }
const ok = { verdict: 'sufficient', degradation_markers: [], values_provisional: false }
const SETS = {
  'rs-1': { ...setBase, id: 'rs-1', verdict: ok, chunks: [chunk(1), chunk(2, { excerpt_is_translation: true, language: 'de', collection_id: 'col-history', collection_weight: 0.6 }), chunk(7, { document_role: 'reference' })] },
  'rs-purged': { ...setBase, id: 'rs-purged', verdict: ok, chunks: [chunk(1, { purged: true, excerpt: '' }), chunk(2)], purges: [{ chunk_ids: ['ch-1'] }] },
  'rs-clamped': { ...setBase, id: 'rs-clamped', grant_level_clamped: true, verdict: { verdict: 'insufficient', verdict_reason: 'few_matches', degradation_markers: [{ stage: 'embed', reason: 'quota_refused', applied_fallback: 'lexical_only' }], values_provisional: true }, chunks: [chunk(1)] },
  'rs-empty': { ...setBase, id: 'rs-empty', verdict: { verdict: 'failed', verdict_reason: 'no_matches', degradation_markers: [], values_provisional: false }, chunks: [] },
}
const USERS = { 'user-1': 'Amina Rahman', 'user-2': 'Jonas Becker', 'user-3': 'Priya Nair' }

// ---- the AI streams -----------------------------------------------------------------------------------------------
const TEXT = ['The proposed implementation ', 'approach follows a phased ', 'delivery model covering discovery, ', 'build and transition activities [c-01].']
const verdictFrame = (over = {}) => ({
  artefact_id: 'art-1', generation_id: 'gen-1', artefact_version_id: 'av-1', version_no: 1, section_version_no: 1, citation_map: { 'c-01': 'ch-1' }, retrieval_set_id: 'rs-1',
  citations: [
    { claim_ordinal: 1, outcome: 'supported', cited_chunk_ids: ['ch-1'] },
    { claim_ordinal: 2, outcome: 'miscited', cited_chunk_ids: ['ch-2'], corrected_chunk_ids: ['ch-7'] },
    { claim_ordinal: 3, outcome: 'unsupported', cited_chunk_ids: [] },
  ],
  groundedness: { supported: 17, unsupported: 1, miscited: 1, gaps: 0, tiers_run: ['deterministic', 'judge'] },
  completeness: { verdict: 'partial', missed_items: ['Describe the transition plan'] },
  evidence_tier: 'PARTIAL', eligibility, degradation_markers: [], delivery: 'delivered', ...over,
})
const supported = { evidence_tier: 'SUPPORTED', citations: [{ claim_ordinal: 1, outcome: 'supported', cited_chunk_ids: ['ch-1'] }], groundedness: { supported: 18, unsupported: 0, miscited: 0, gaps: 0, tiers_run: ['deterministic'] }, completeness: { verdict: 'complete', missed_items: [] } }
const problemBody = (status, code, title, extra = {}) => ({ type: `https://errors.example/${code.toLowerCase()}`, title, status, errorCode: code, ...extra })

function streamCase(text) {
  const t = String(text ?? '').toLowerCase()
  if (t.includes('quota')) return { refuse: [429, problemBody(429, 'QUOTA_EXHAUSTED', 'AI allowance used up'), { 'retry-after': '3600' }] }
  if (t.includes('missing')) return { refuse: [422, problemBody(422, 'REQUIRED_INPUT_MISSING', 'Required input is missing', { missing_roles: ['project_manager'], unresolved_entities: [], empty_collections: ['past_projects'] })] }
  if (t.includes('error')) return { text: 2, end: ['error', problemBody(503, 'INFERENCE_UNAVAILABLE', 'The AI service is unavailable')] }
  if (t.includes('drop')) return { text: 2, end: 'drop' }
  if (t.includes('refuse')) return { text: 0, end: ['verdict', verdictFrame({ evidence_tier: 'INSUFFICIENT', citations: [], refusal: { reason: 'insufficient_evidence' } })] }
  if (t.includes('supported')) return { text: 4, end: ['verdict', verdictFrame(supported)] }
  if (t.includes('conflict')) return { text: 4, end: ['verdict', verdictFrame({ fact_conflict: { conflict_id: 'fc-1', fact_key: 'contract_duration', established_value: '24 months', established_by_section_id: 'sec-scope', choices: ['keep_established', 'update_fact', 'override_once'] } })] }
  return { text: 4, end: ['verdict', verdictFrame()] }
}
const frame = (event, data) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`

async function sse(req, res, text) {
  const c = streamCase(text)
  if (c.refuse) {
    const [status, body, headers = {}] = c.refuse
    res.writeHead(status, { 'content-type': 'application/problem+json', ...headers }).end(JSON.stringify(body))
    return
  }
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', 'x-accel-buffering': 'no' })
  let closed = false
  req.on('close', () => { closed = true })
  for (let i = 0; i < c.text && !closed; i++) {
    res.write(frame('draft', { delta: TEXT[i], citation_refs: i === 3 ? ['c-01'] : [] }))
    await sleep(280)
  }
  if (closed) return
  if (c.end === 'drop') return res.destroy()
  res.write(frame(c.end[0], c.end[1]))
  res.end()
}

// ---- the server ---------------------------------------------------------------------------------------------------
const send = (res, status, body, headers = {}) => res.writeHead(status, { 'content-type': 'application/json', ...headers }).end(body === undefined ? '' : JSON.stringify(body))
const problem = (res, status, code, title = code) => send(res, status, problemBody(status, code, title), { 'content-type': 'application/problem+json' })
const page = (items, q) => {
  const offset = Number(q.get('offset') ?? 0)
  const limit = Number(q.get('limit') ?? items.length)
  return { items: items.slice(offset, offset + limit), total: items.length, limit, offset }
}
const readJson = (req) => new Promise((resolve) => {
  let b = ''
  req.on('data', (d) => (b += d))
  req.on('end', () => { try { resolve(b ? JSON.parse(b) : {}) } catch { resolve({}) } })
})
const signal = (r) => ({ generation_id: r.generation_id, artefact_id: r.artefact_id, status: r.status, outline_state: r.outline.state, outline_version: r.outline.version })
const find = (id) => runs.get(id)

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  const path = decodeURIComponent(url.pathname).replace(/^\/api/, '')
  const q = url.searchParams
  const m = (re) => path.match(re)
  const method = req.method
  let g

  if (path === '/healthz') return send(res, 200, { status: 'ok' })
  if (method === 'POST' && path === '/v1/users:batch') {
    const { ids = [] } = await readJson(req)
    return send(res, 200, { users: ids.filter((i) => USERS[i]).map((id) => ({ id, display_name: USERS[id] })), missing: ids.filter((i) => !USERS[i]) })
  }
  if (method === 'POST' && path === '/v1/stream/tickets') return send(res, 200, { ticket: `tk-${Date.now()}`, expires_in: 60 })
  if (method === 'GET' && path === '/v1/stream') {
    // The gateway's event stream: no events are produced here (the screens poll), only keep-alives.
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
    res.write(': ready\n\n')
    const t = setInterval(() => res.write(': keep-alive\n\n'), 15000)
    req.on('close', () => clearInterval(t))
    return
  }

  if (method === 'GET' && (g = m(/^\/v1\/generations\/([^/]+)$/))) return find(g[1]) ? send(res, 200, find(g[1])) : problem(res, 404, 'ARTEFACT_NOT_FOUND', 'Not found')
  if (method === 'POST' && (g = m(/^\/v1\/generations\/([^/]+)\/(cancel|resume|outline\/approve|outline)$/))) {
    const r = find(g[1])
    const body = await readJson(req)
    if (!r) return problem(res, 404, 'ARTEFACT_NOT_FOUND', 'Not found')
    const conflict = () => problem(res, 409, 'WORKFLOW_STATE_CONFLICT', 'The run is not in a state that allows this')
    const gated = () => r.status === 'awaiting_outline_approval' && r.outline.version === body.outline_version
    if (g[2] === 'cancel') {
      if (['complete', 'failed', 'cancelled'].includes(r.status)) return conflict()
      r.status = 'cancelled'
    } else if (g[2] === 'resume') {
      if (r.status !== 'suspended' || r.failure_reason !== 'quota_exhausted') return conflict()
      r.status = 'generating'
      delete r.failure_reason
    } else if (g[2] === 'outline/approve') {
      if (!gated()) return conflict()
      Object.assign(r, { status: 'generating', current_stage: 'stage1' })
      r.outline = { ...r.outline, state: 'approved' }
    } else {
      if (!gated()) return conflict()
      r.outline = { ...r.outline, version: r.outline.version + 1, sections: (body.sections ?? []).map((s) => ({ ref: s.ref, type: s.type })) }
      r.sections = r.outline.sections.map((s, i) => row(s.ref, 100 + i))
      r.progress = counts(r.sections)
    }
    return send(res, 200, signal(r))
  }
  if (method === 'POST' && (g = m(/^\/v1\/artefacts\/([^/]+)\/regenerate$/))) {
    const id = `gen-regen-${++regenerations}`
    runs.set(id, run(id, { artefact_id: g[1], status: 'pending', current_stage: undefined, origin: 'regeneration', outline: { state: 'none', sections: [] }, sections: [] }))
    return send(res, 202, { generation_id: id, artefact_id: g[1], status: 'pending', domain_profile_version: 'dp-1', language_pack_version: 'lp-1', eligibility: { clamped: false } })
  }

  if (method === 'GET' && (g = m(/^\/v1\/artefacts\/([^/]+)(\/.*)?$/))) {
    if (g[1] !== 'art-1') return problem(res, 404, 'ARTEFACT_NOT_FOUND', 'Not found')
    const rest = g[2] ?? ''
    if (rest === '') return send(res, 200, ARTEFACT)
    if (rest === '/versions') return send(res, 200, page(VERSIONS, q))
    if (rest === '/sections') return send(res, 200, page(SECTIONS, q))
    let h
    if ((h = rest.match(/^\/versions\/(\d+)$/))) return VERSIONS.some((v) => v.version_no === +h[1]) ? send(res, 200, detail(+h[1])) : problem(res, 404, 'ARTEFACT_NOT_FOUND', 'Not found')
    if ((h = rest.match(/^\/sections\/([^/]+)\/versions\/(\d+)\/content$/))) {
      const n = +h[2]
      if (!TEXTS[n]) return problem(res, 404, 'ARTEFACT_NOT_FOUND', 'Not found')
      return send(res, 200, { content: TEXTS[n], content_type: 'text/plain', evidence_tier: n === 1 ? 'PARTIAL' : 'SUPPORTED', origin: n === 1 ? 'original' : 'regeneration', retrieval_set_id: 'rs-1', section_version_id: `sv-${n}`, version_no: n })
    }
  }
  if (method === 'GET' && (g = m(/^\/v1\/retrieval-sets\/([^/]+)$/))) return SETS[g[1]] ? send(res, 200, SETS[g[1]]) : problem(res, 404, 'RETRIEVAL_SET_NOT_FOUND', 'Not found')
  if (method === 'POST' && path === '/v1/search') {
    const body = await readJson(req)
    await sleep(300)
    const none = String(body.query ?? '').toLowerCase().includes('nothing')
    return send(res, 200, {
      verdict: none ? { verdict: 'failed', verdict_reason: 'no_matches', degradation_markers: [], values_provisional: false } : { ...ok, retrieval_set_id: 'rs-1' },
      chunks: none ? [] : [chunk(1), chunk(2), chunk(7)],
    })
  }

  if (method === 'POST' && (path === '/v1/answers' || path === '/v1/sections/drafts')) {
    const body = await readJson(req)
    return sse(req, res, body.question ?? body.user_prompt)
  }
  if (method === 'POST' && m(/^\/v1\/artefacts\/[^/]+\/sections\/[^/]+\/regenerate$/)) {
    const body = await readJson(req)
    return sse(req, res, body.instruction)
  }
  if (method === 'POST' && m(/^\/v1\/artefacts\/[^/]+\/sections\/[^/]+\/fact-conflict-resolution$/)) return send(res, 200, { proceeds: true, flagged_section_ids: [] })

  problem(res, 404, 'NOT_FOUND', `No mock route for ${method} ${path}`)
}).listen(PORT, '0.0.0.0', () => console.log(`mock R&G API on :${PORT}`))
