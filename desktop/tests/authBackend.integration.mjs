import assert from 'node:assert/strict'
import { authenticatedFetch, storeTokens } from '../src/authSession.ts'

// Run only against the disposable packaged-backend smoke profile, never a user profile.
assert.equal(process.env.JWT_SECRET_KEY, 'package-smoke-test-secret-that-is-not-used-in-production')
const base = 'http://127.0.0.1:8010'
const memory = () => {
  const values = new Map()
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) }
}
Object.defineProperty(globalThis, 'localStorage', { value: memory(), configurable: true })
Object.defineProperty(globalThis, 'sessionStorage', { value: memory(), configurable: true })
const nativeFetch = globalThis.fetch
const account = { email: 'auth-renewal@example.com', username: 'auth-renewal', full_name: 'Auth renewal test', password: 'isolated-auth-test-password' }
const post = (path, data) => nativeFetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
assert.equal((await post('/api/v1/auth/register', account)).status, 201)
const response = await post('/api/v1/auth/login', account)
assert.equal(response.status, 200)
const tokens = await response.json()
const invalid = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url') + '.' +
  Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url') + '.invalid-signature'
storeTokens({ ...tokens, access_token: invalid }, true)
let renewals = 0
globalThis.fetch = (url, options) => { if (url.endsWith('/auth/refresh')) renewals++; return nativeFetch(url, options) }
try {
  const responses = await Promise.all(['/api/v1/auth/me', '/api/v1/workers', '/api/v1/sessions'].map(path => authenticatedFetch(base, path, {}, invalid)))
  assert.ok(responses.every(row => row.status === 200))
  assert.equal(renewals, 1)
  const saved = JSON.parse(localStorage.getItem('ergoquipt.tokens'))
  assert.notEqual(saved.access_token, invalid)
  assert.notEqual(saved.refresh_token, tokens.refresh_token)
  assert.equal(sessionStorage.getItem('ergoquipt.tokens'), null)
  assert.equal((await post('/api/v1/auth/refresh', { refresh_token: tokens.refresh_token })).status, 401)
  assert.equal((await authenticatedFetch(base, '/api/v1/auth/me', {}, invalid)).status, 200)
  console.log('Real packaged backend: concurrent bearer recovery, one refresh rotation, persistent storage and revoked-token rejection passed.')
} finally { globalThis.fetch = nativeFetch }
