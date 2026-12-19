// @vitest-environment node
// The entry this build writes for web-shell's /remotes/manifest.json (config/remote-manifest-entry.mjs). Needs a build:
// without dist/ the cases skip, as `npm run build` is not part of `npm test`.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import Ajv from 'ajv'
import { describe, expect, it } from 'vitest'

const dist = join(import.meta.dirname, '..', '..', 'dist')
const built = existsSync(join(dist, 'remote-manifest-entry.json')) && existsSync(join(dist, 'remoteEntry.js'))

const schema = {
  type: 'object',
  required: ['drafting'],
  additionalProperties: false,
  properties: {
    drafting: {
      type: 'object',
      required: ['entry', 'version', 'ownerDomain', 'integrity'],
      additionalProperties: false,
      properties: {
        entry: { type: 'string', const: 'remoteEntry.js' },
        version: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+' },
        ownerDomain: { type: 'string', const: 'portal' },
        integrity: { type: 'string', pattern: '^sha384-[A-Za-z0-9+/]{64}$' },
      },
    },
  },
}

describe.skipIf(!built)('dist/remote-manifest-entry.json', () => {
  const entry = () => JSON.parse(readFileSync(join(dist, 'remote-manifest-entry.json'), 'utf8'))

  it('matches the manifest entry schema', () => {
    const validate = new Ajv().compile(schema)
    expect(validate(entry()), JSON.stringify(validate.errors)).toBe(true)
  })

  it('its integrity is the sha384 of the remoteEntry.js built', () => {
    const digest = createHash('sha384').update(readFileSync(join(dist, 'remoteEntry.js'))).digest('base64')
    expect(entry().drafting.integrity).toBe(`sha384-${digest}`)
  })

  it('remoteEntry.js defines the container synchronously and exposes ./App', () => {
    const js = readFileSync(join(dist, 'remoteEntry.js'), 'utf8')
    expect(js).toContain('__platform_mfe_drafting')
    expect(js).toContain('./App')
  })

  it('no environment-specific value is compiled into the build', () => {
    const files = ['remoteEntry.js', 'remote-manifest-entry.json']
    for (const f of files) expect(readFileSync(join(dist, f), 'utf8')).not.toMatch(/auth\.bcbpsolutions\.com|localhost:5001/)
  })
})
