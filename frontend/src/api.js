const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
export async function apiFetch(path, options = {}) {
  const { skipRefresh = false, ...fetchOptions } = options
  const headers = { ...(fetchOptions.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...fetchOptions.headers }
  const request = () => fetch(`${BASE}${path}`, { ...fetchOptions, headers, credentials: 'include' })
  let response = await request()
  if (response.status === 401 && !skipRefresh && !path.includes('/login/') && !path.includes('/token/refresh/')) {
    const refresh = await fetch(`${BASE}/api/users/token/refresh/`, { method: 'POST', credentials: 'include' })
    if (refresh.ok) response = await request()
  }
  if (!response.ok) { const data = await response.json().catch(() => ({})); const error = new Error(data.detail || Object.values(data).flat().join(' ') || 'Something went wrong. Try again.'); error.status = response.status; throw error }
  if (response.status === 204 || response.status === 205) return null
  return response.json()
}
