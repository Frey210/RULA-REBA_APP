export type AuthTokens = { access_token: string; refresh_token: string; token_type: string }
const storageKey = 'ergoquipt.tokens'
type Session = { tokens: AuthTokens; persistent: boolean; generation: number; accepted: Set<string> }
type Listener = (tokens: AuthTokens | null) => void
const listeners = new Set<Listener>()
const responseSessions = new WeakMap<Response, number>()
let generation = 0
let session: Session | null = null
let refresh: { generation: number; promise: Promise<string> } | null = null

export function readStoredTokens(): AuthTokens | null {
  const persistent = localStorage.getItem(storageKey)
  const raw = persistent ?? sessionStorage.getItem(storageKey)
  if (!raw) return null
  try {
    const tokens = JSON.parse(raw) as AuthTokens
    if (typeof tokens.access_token !== 'string' || typeof tokens.refresh_token !== 'string') throw new Error('Invalid stored session')
    if (!session || session.tokens.access_token !== tokens.access_token) {
      session = { tokens, persistent: persistent !== null, generation: ++generation, accepted: new Set([tokens.access_token]) }
    }
    return tokens
  } catch {
    clearAuthentication()
    return null
  }
}

function persist(tokens: AuthTokens, persistent: boolean) {
  localStorage.removeItem(storageKey)
  sessionStorage.removeItem(storageKey)
  const storage = persistent ? localStorage : sessionStorage
  storage.setItem(storageKey, JSON.stringify(tokens))
}

export function storeTokens(tokens: AuthTokens, persistent: boolean) {
  persist(tokens, persistent)
  session = { tokens, persistent, generation: ++generation, accepted: new Set([tokens.access_token]) }
  listeners.forEach(listener => listener(tokens))
}

export function clearAuthentication() {
  generation += 1
  session = null
  localStorage.removeItem(storageKey)
  sessionStorage.removeItem(storageKey)
  listeners.forEach(listener => listener(null))
}

export function subscribeAuthentication(listener: Listener) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function assertResponseSession(response: Response) {
  const owner = responseSessions.get(response)
  if (owner !== undefined && session?.generation !== owner) throw new DOMException('Session changed', 'AbortError')
}

function expiresSoon(token: string) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')))
    return typeof payload.exp === 'number' && payload.exp * 1000 - Date.now() <= 60000
  } catch { return false }
}

async function renew(baseUrl: string, captured: Session): Promise<string> {
  if (refresh?.generation === captured.generation) return refresh.promise
  const promise = (async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: captured.tokens.refresh_token }), signal: AbortSignal.timeout(10000),
    })
    if (session?.generation !== captured.generation) throw new DOMException('Session changed', 'AbortError')
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) clearAuthentication()
      throw new Error(response.status === 401 || response.status === 403
        ? 'Your login session has expired. Please sign in again.' : 'Login renewal is temporarily unavailable. Retrying automatically.')
    }
    const tokens = await response.json() as AuthTokens
    if (session?.generation !== captured.generation) throw new DOMException('Session changed', 'AbortError')
    if (!tokens || typeof tokens.access_token !== 'string' || typeof tokens.refresh_token !== 'string') throw new Error('Invalid login renewal response')
    persist(tokens, captured.persistent)
    captured.tokens = tokens
    captured.accepted.add(tokens.access_token)
    if (captured.accepted.size > 8) captured.accepted.delete(captured.accepted.values().next().value!)
    listeners.forEach(listener => listener(tokens))
    return tokens.access_token
  })()
  const pending = { generation: captured.generation, promise }
  refresh = pending
  try { return await promise } finally { if (refresh === pending) refresh = null }
}

export async function freshAccessToken(baseUrl: string, token: string): Promise<string> {
  if (!session) readStoredTokens()
  const captured = session
  if (!captured?.accepted.has(token)) return token
  return expiresSoon(captured.tokens.access_token) ? renew(baseUrl, captured) : captured.tokens.access_token
}

export async function authenticatedFetch(baseUrl: string, path: string, options: RequestInit, token?: string | null): Promise<Response> {
  if (!session) readStoredTokens()
  const captured = token && session?.accepted.has(token) ? session : null
  const access = token ? await freshAccessToken(baseUrl, token) : null
  const send = (value: string | null) => {
    const headers = new Headers(options.headers)
    if (value) headers.set('Authorization', `Bearer ${value}`)
    return fetch(`${baseUrl}${path}`, { ...options, headers })
  }
  let response = await send(access)
  if (captured) responseSessions.set(response, captured.generation)
  if (captured && session?.generation !== captured.generation) throw new DOMException('Session changed', 'AbortError')
  if (response.status !== 401 || !captured) return response
  const next = captured.tokens.access_token !== access ? captured.tokens.access_token : await renew(baseUrl, captured)
  if (session?.generation !== captured.generation) throw new DOMException('Session changed', 'AbortError')
  response = await send(next)
  responseSessions.set(response, captured.generation)
  if (session?.generation !== captured.generation) throw new DOMException('Session changed', 'AbortError')
  if (response.status === 401 && captured.tokens.access_token === next) clearAuthentication()
  return response
}
