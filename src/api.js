import { useCallback, useEffect, useState } from 'react';

export class ApiError extends Error {
  constructor(message, status, data) { super(message); this.status = status; this.data = data; }
}

const BASE = import.meta.env.VITE_API_URL || '';
export const getToken = () => localStorage.getItem('ms_token');

export async function api(path, { method = 'GET', body, form, raw } = {}) {
  const headers = {};
  if (getToken()) headers.Authorization = `Bearer ${getToken()}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  let res;
  try { res = await fetch(`${BASE}/api${path}`, { method, headers, body: payload }); }
  catch { throw new ApiError('Cannot reach the server. Check that the backend is running.', 0); }
  if (res.status === 401 && path !== '/auth/login') {
    localStorage.removeItem('ms_token');
    window.dispatchEvent(new Event('ms-logout'));
  }
  if (raw && res.ok) return res;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status})`, res.status, data);
  return data;
}

export const qs = o => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null)).toString();

export async function download(path, filename) {
  const res = await api(path, { raw: true });
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  URL.revokeObjectURL(a.href);
}

// Loads data and reloads when deps change. `reload()` refreshes without the full-page spinner.
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const run = useCallback(async (silent) => {
    if (!silent) setState(s => ({ ...s, loading: true, error: '' }));
    try { setState({ data: await fn(), loading: false, error: '' }); }
    catch (e) { setState(s => ({ ...s, loading: false, error: e.message })); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { run(); }, [run]);
  return { ...state, reload: () => run(true) };
}

export const fmtDate = d => (d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '-');
export const fmtDay = d => (d ? String(d).slice(0, 10) : '');
