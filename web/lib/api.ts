// web/lib/api.ts
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });

  if (response.status === 401 && token) {
    // The session is no longer valid, so the user has to sign in again
    localStorage.removeItem('token');
    if (window.location.pathname !== '/') {
      window.location.assign('/auth/login');
      return new Promise(() => {}); // Never settles, so no error shows while the page changes
    }
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'An unexpected error occurred' }));
    // For invalid input, details says what is wrong with each field
    const details = error.details?.map((d: { message: string }) => d.message).join('. ');
    throw new Error(details || error.error || response.statusText);
  }

  if (response.status === 204) return null;
  return response.json();
}
