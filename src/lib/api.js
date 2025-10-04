const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5174';

function getToken() {
  try { return localStorage.getItem('token') || ''; } catch { return ''; }
}

async function http(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_URL}${path}`, { headers, ...options });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || `HTTP ${res.status}`);
  }
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return res.json();
  return res.text();
}

export const api = {
  getProducts: (search = '') => {
    const q = search ? `?search=${encodeURIComponent(search)}` : '';
    return http(`/api/products${q}`);
  },
  createSale: (payload) => http('/api/sales', { method: 'POST', body: JSON.stringify(payload) }),
  health: () => http('/health'),
  authLogin: (username, password) => http('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  authMe: () => http('/api/auth/me'),
  authLogout: () => http('/api/auth/logout', { method: 'POST' }),
  authSession: () => http('/api/auth/session'),
  // settings
  getSettings: () => http('/api/settings'),
  setSetting: (key, value) => http('/api/settings', { method: 'PATCH', body: JSON.stringify({ key, value }) }),
  // categories
  getCategories: () => http('/api/categories'),
  createCategory: (name) => http('/api/categories', { method: 'POST', body: JSON.stringify({ name }) }),
  updateCategory: (id, name) => http(`/api/categories/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) }),
  deleteCategory: (id) => http(`/api/categories/${id}`, { method: 'DELETE' }),
  // users
  getUsers: () => http('/api/users'),
  createUser: (formData) => fetch(`${API_URL}/api/users`, {
    method: 'POST',
    headers: (() => { const t = getToken(); return t ? { Authorization: `Bearer ${t}` } : {}; })(),
    body: formData,
  }).then(async r => { if (!r.ok) throw new Error(await r.text()); return r.json(); }),
  updateUser: (id, formData) => fetch(`${API_URL}/api/users/${id}`, {
    method: 'PATCH',
    headers: (() => { const t = getToken(); return t ? { Authorization: `Bearer ${t}` } : {}; })(),
    body: formData,
  }).then(async r => { if (!r.ok) throw new Error(await r.text()); return r.json(); }),
  deleteUser: (id) => http(`/api/users/${id}`, { method: 'DELETE' }),
  // products multipart
  createProduct: (formData) => fetch(`${API_URL}/api/products`, {
    method: 'POST',
    headers: (() => { const t = getToken(); return t ? { Authorization: `Bearer ${t}` } : {}; })(),
    body: formData,
  }).then(async r => { if (!r.ok) throw new Error(await r.text()); return r.json(); }),
  updateProduct: (id, formData) => fetch(`${API_URL}/api/products/${id}`, {
    method: 'PATCH',
    headers: (() => { const t = getToken(); return t ? { Authorization: `Bearer ${t}` } : {}; })(),
    body: formData,
  }).then(async r => { if (!r.ok) throw new Error(await r.text()); return r.json(); }),
  deleteProduct: (id) => http(`/api/products/${id}`, { method: 'DELETE' }),
  // customers
  lookupCustomerByPhone: (phone) => http(`/api/customers/lookup?phone=${encodeURIComponent(phone)}`),
  createCustomer: (payload) => http('/api/customers', { method: 'POST', body: JSON.stringify(payload) }),
  // invoices
  getSaleDetails: (id) => http(`/api/sales/${id}/details`),
  getSales: (limit = 50) => http(`/api/sales?limit=${encodeURIComponent(limit)}`),
};

export default api;
