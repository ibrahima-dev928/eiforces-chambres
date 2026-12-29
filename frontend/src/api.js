// ✅ En production sur Vercel : /api (même domaine, routé par vercel.json)
// ✅ En local : http://localhost:5000/api (ou VITE_API_URL si défini)
const BASE = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');

// ✅ Cherche le token sous tous les noms possibles
function getToken() {
  return (
    localStorage.getItem('eif_token') ||
    localStorage.getItem('token') ||
    localStorage.getItem('auth_token') ||
    localStorage.getItem('access_token') ||
    null
  );
}

async function request(method, path, body) {
  const token = getToken();
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body)
    });
  } catch {
    throw new Error("Impossible de joindre le serveur. Vérifiez que l'API tourne sur le port 5000.");
  }

  const data = await res.json().catch(() => null);

  if (res.status === 401 && token && !path.startsWith('/auth/login')) {
    window.dispatchEvent(new Event('eif-logout'));
  }
  if (!res.ok) throw new Error(data?.error || `Erreur ${res.status}`);
  return data;
}

// ✅ Construit une query string à partir d'un objet
function buildQuery(params) {
  if (!params) return '';
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    usp.append(k, String(v));
  }
  const qs = usp.toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  get: (path, params) => request('GET', path + buildQuery(params)),
  post: (p, b) => request('POST', p, b ?? {}),
  put: (p, b) => request('PUT', p, b ?? {}),
  patch: (p, b) => request('PATCH', p, b ?? {}),
  del: (p) => request('DELETE', p),
  upload: (p, formData) => request('POST', p, formData)
};