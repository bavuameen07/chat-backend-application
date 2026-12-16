const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/$/, '');
export const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || API;
export const getToken = () => typeof window === 'undefined' ? null : sessionStorage.getItem('chit-chat-token');
export const setToken = (token) => { if (typeof window !== 'undefined') token ? sessionStorage.setItem('chit-chat-token', token) : sessionStorage.removeItem('chit-chat-token'); };

export async function api(path, options = {}) {
  const token = getToken();
  const response = await fetch(`${API}/api${path}`, {
    ...options,
    credentials: 'include',
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    if (response.status === 401 && typeof window !== 'undefined') {
      setToken(null);
      window.dispatchEvent(new Event('chit-chat:auth-expired'));
    }
    throw new Error(payload.message || 'Something went wrong. Please try again.');
  }
  return payload;
}
export const json = (method, data) => ({ method, body: JSON.stringify(data) });
