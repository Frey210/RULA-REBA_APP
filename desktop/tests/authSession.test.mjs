import assert from 'node:assert/strict'
import test, { beforeEach } from 'node:test'
import { authenticatedFetch, assertResponseSession, clearAuthentication, freshAccessToken, readStoredTokens, storeTokens } from '../src/authSession.ts'

const key = 'ergoquipt.tokens'
const memory = () => {
  const values = new Map()
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) }
}
const pair = (access = 'old') => ({ access_token: access, refresh_token: 'refresh-' + access, token_type: 'bearer' })
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', { value: memory(), configurable: true })
  Object.defineProperty(globalThis, 'sessionStorage', { value: memory(), configurable: true })
  clearAuthentication()
})

test('simultaneous JSON/image/heartbeat 401s share one rotating refresh and retry with new bearer', async () => {
  storeTokens(pair(), true)
  let refreshes = 0
  let release
  const gate = new Promise(resolve => { release = resolve })
  globalThis.fetch = async (url, options) => {
    if (url.endsWith('/auth/refresh')) { refreshes++; await gate; return json(pair('new')) }
    return options.headers.get('Authorization') === 'Bearer new' ? json({ ok: true }) : json({}, 401)
  }
  const calls = ['/data', '/image', '/heartbeat'].map(path => authenticatedFetch('http://test', path, {}, 'old'))
  await new Promise(resolve => setTimeout(resolve, 10))
  release()
  assert.ok((await Promise.all(calls)).every(response => response.ok))
  assert.equal(refreshes, 1)
  assert.equal(JSON.parse(localStorage.getItem(key)).access_token, 'new')
  assert.equal(sessionStorage.getItem(key), null)
  assert.equal(await freshAccessToken('http://test', 'old'), 'new')
})

test('proactive refresh after long idle preserves session-only storage when Keep logged in is unchecked', async () => {
  const token = 'header.' + Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) - 3600 })).toString('base64url') + '.signature'
  storeTokens(pair(token), false)
  let calls = 0
  globalThis.fetch = async (_url, options) => {
    calls++
    assert.equal(JSON.parse(options.body).refresh_token, 'refresh-' + token)
    return json(pair('renewed'))
  }
  assert.equal(await freshAccessToken('http://test', token), 'renewed')
  assert.equal(calls, 1)
  assert.equal(localStorage.getItem(key), null)
  assert.equal(JSON.parse(sessionStorage.getItem(key)).access_token, 'renewed')
})

test('temporary renewal failure does not remove remembered login; next request recovers', async () => {
  storeTokens(pair(), true)
  let unavailable = true
  globalThis.fetch = async (url, options) => url.endsWith('/auth/refresh')
    ? json(unavailable ? {} : pair('new'), unavailable ? 503 : 200)
    : json({}, options.headers.get('Authorization') === 'Bearer new' ? 200 : 401)
  await assert.rejects(authenticatedFetch('http://test', '/data', {}, 'old'), /temporarily unavailable/)
  assert.equal(readStoredTokens().access_token, 'old')
  unavailable = false
  assert.equal((await authenticatedFetch('http://test', '/data', {}, 'old')).status, 200)
})

test('invalid refresh expires login rather than looping or extending server authorization', async () => {
  storeTokens(pair(), true)
  let calls = 0
  globalThis.fetch = async () => { calls++; return json({}, 401) }
  await assert.rejects(authenticatedFetch('http://test', '/data', {}, 'old'), /sign in again/)
  assert.equal(calls, 2)
  assert.equal(readStoredTokens(), null)
})

test('permission denied never refreshes and an invalid retry cannot loop', async () => {
  storeTokens(pair(), true)
  let calls = 0
  globalThis.fetch = async () => { calls++; return json({}, 403) }
  assert.equal((await authenticatedFetch('http://test', '/data', {}, 'old')).status, 403)
  assert.equal(calls, 1)
  globalThis.fetch = async url => { calls++; return url.endsWith('/auth/refresh') ? json(pair('new')) : json({}, 401) }
  assert.equal((await authenticatedFetch('http://test', '/data', {}, 'old')).status, 401)
  assert.equal(calls, 4)
  assert.equal(readStoredTokens(), null)
})

test('logout or switching users during refresh cannot resurrect the previous account', async () => {
  storeTokens(pair(), true)
  let release
  const gate = new Promise(resolve => { release = resolve })
  globalThis.fetch = async url => {
    if (url.endsWith('/auth/refresh')) { await gate; return json(pair('stale')) }
    return json({}, 401)
  }
  const request = authenticatedFetch('http://test', '/data', {}, 'old')
  await new Promise(resolve => setTimeout(resolve, 10))
  clearAuthentication()
  storeTokens(pair('different-user'), false)
  release()
  await assert.rejects(request, { name: 'AbortError' })
  assert.equal(readStoredTokens().access_token, 'different-user')
  assert.equal(localStorage.getItem(key), null)
})

test('a cancelled camera fetch does not cancel the shared token renewal', async () => {
  const token = 'header.' + Buffer.from(JSON.stringify({ exp: 1 })).toString('base64url') + '.signature'
  storeTokens(pair(token), true)
  let release, refreshes = 0
  const gate = new Promise(resolve => { release = resolve })
  globalThis.fetch = async (url, options) => {
    if (url.endsWith('/auth/refresh')) { refreshes++; await gate; return json(pair('new')) }
    if (options.signal?.aborted) throw new DOMException('Cancelled frame', 'AbortError')
    return json({ ok: true })
  }
  const controller = new AbortController()
  const a = authenticatedFetch('http://test', '/image', { signal: controller.signal }, token)
  const b = authenticatedFetch('http://test', '/heartbeat', {}, token)
  controller.abort()
  release()
  await assert.rejects(a, { name: 'AbortError' })
  assert.equal((await b).status, 200)
  assert.equal(refreshes, 1)
  assert.equal(readStoredTokens().access_token, 'new')
})

test('a delayed successful response from a previous account cannot cross a login boundary', async () => {
  storeTokens(pair(), true)
  let release
  const gate = new Promise(resolve => { release = resolve })
  globalThis.fetch = async () => { await gate; return json({ private: 'previous user data' }) }
  const request = authenticatedFetch('http://test', '/workers', {}, 'old')
  await new Promise(resolve => setTimeout(resolve, 10))
  clearAuthentication()
  storeTokens(pair('different-user'), false)
  release()
  await assert.rejects(request, { name: 'AbortError' })
})

test('switching accounts while a response body streams invalidates its eventual data', async () => {
  storeTokens(pair(), true)
  let stream
  globalThis.fetch = async () => new Response(new ReadableStream({ start(controller) { stream = controller } }))
  const response = await authenticatedFetch('http://test', '/workers', {}, 'old')
  const body = response.text()
  clearAuthentication()
  storeTokens(pair('different-user'), false)
  stream.enqueue(new TextEncoder().encode('private previous account data'))
  stream.close()
  await body
  assert.throws(() => assertResponseSession(response), { name: 'AbortError' })
})
