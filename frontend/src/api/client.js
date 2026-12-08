const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

// Small fetch wrapper: adds the token, parses JSON and throws on error statuses.
export async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.errors?.join(', ') || data.message || 'Request failed');
    error.status = res.status;
    throw error;
  }
  return data;
}
