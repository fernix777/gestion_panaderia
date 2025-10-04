import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import ProductForm from '../components/dashboard/ProductForm';
import CategoryManager from '../components/dashboard/CategoryManager';
import UserManager from '../components/dashboard/UserManager';
import Settings from '../components/dashboard/Settings';

export default function Dashboard() {
  const navigate = useNavigate();
  let user = null;
  try { const raw = localStorage.getItem('user'); user = raw ? JSON.parse(raw) : null; } catch {}

  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null); // product or null
  const [loading, setLoading] = useState(false);

  const filtered = useMemo(() => {
    if (!search) return products;
    const s = search.toLowerCase();
    return products.filter(p => `${p.name} ${p.barcode}`.toLowerCase().includes(s));
  }, [products, search]);

  async function loadProducts() {
    setLoading(true);
    try { setProducts(await api.getProducts()); } finally { setLoading(false); }
  }

  useEffect(() => { loadProducts(); }, []);

  const logout = async () => {
    try {
      await api.authLogout();
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/');
    } catch (e) {
      // Show remaining hours if provided
      let msg = 'No se puede cerrar sesión hasta completar 8 horas.';
      try {
        const data = JSON.parse(e.message);
        if (data?.error) msg = `${data.error}${data.remainingHours ? ` • Restan ${data.remainingHours}h` : ''}`;
      } catch (_) {}
      alert(msg);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <h1 className="text-xl font-semibold">Dashboard</h1>
          <div className="ml-auto flex items-center gap-2 text-sm text-slate-600">
            <button className="px-3 py-1.5 rounded-lg border bg-white hover:bg-slate-50" onClick={() => navigate('/pos')}>Ir al POS</button>
            <span>{user?.username} ({user?.role})</span>
            <button className="px-3 py-1.5 rounded-lg border bg-white hover:bg-slate-50" onClick={logout}>Cerrar sesión</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4">
        <div className="bg-white border rounded-xl">
          <div className="px-4 pt-3">
            <nav className="flex gap-2">
              <button onClick={() => setTab('products')} className={`px-3 py-2 rounded-t-lg border-b-2 ${tab==='products' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-600 hover:text-slate-800'}`}>Productos</button>
              <button onClick={() => setTab('categories')} className={`px-3 py-2 rounded-t-lg border-b-2 ${tab==='categories' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-600 hover:text-slate-800'}`}>Categorías</button>
              <button onClick={() => setTab('users')} className={`px-3 py-2 rounded-t-lg border-b-2 ${tab==='users' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-600 hover:text-slate-800'}`}>Usuarios</button>
              {user?.role === 'admin' && (
                <button onClick={() => setTab('settings')} className={`px-3 py-2 rounded-t-lg border-b-2 ${tab==='settings' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-600 hover:text-slate-800'}`}>Configuración</button>
              )}
            </nav>
          </div>

          <div className="p-4 border-t">
            {tab === 'products' && (
              <div className="space-y-4">
                {!editing ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <input className="flex-1 border rounded-xl h-11 px-3" placeholder="Buscar por nombre o barcode" value={search} onChange={e=>setSearch(e.target.value)} />
                      {user?.role === 'admin' && (
                        <button className="px-4 h-11 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => setEditing({})}>Nuevo</button>
                      )}
                      <button className="px-3 h-11 rounded-xl border bg-white hover:bg-slate-50" onClick={loadProducts}>{loading ? '...' : 'Recargar'}</button>
                    </div>

                    <div className="overflow-auto">
                      <table className="min-w-full text-sm">
                        <thead>
                          <tr className="text-left text-slate-500">
                            <th className="p-2">Imagen</th>
                            <th className="p-2">Nombre</th>
                            <th className="p-2">Barcode</th>
                            <th className="p-2">Compra</th>
                            <th className="p-2">Venta</th>
                            <th className="p-2">Stock</th>
                            <th className="p-2">Acciones</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filtered.map(p => (
                            <tr key={p.id} className="border-t">
                              <td className="p-2">
                                {p.image_url ? <img src={p.image_url} alt="" className="h-10 w-10 rounded object-cover" /> : <div className="h-10 w-10 rounded bg-slate-100" />}
                              </td>
                              <td className="p-2">
                                <div className="font-medium">{p.name}</div>
                                <div className="text-xs text-slate-500 line-clamp-1">{p.description}</div>
                              </td>
                              <td className="p-2">{p.barcode}</td>
                              <td className="p-2">${(p.purchase_price ?? 0).toFixed(2)}</td>
                              <td className="p-2">${(p.sale_price ?? p.price ?? 0).toFixed(2)}</td>
                              <td className="p-2">{p.stock}</td>
                              <td className="p-2">
                                {user?.role === 'admin' && (
                                  <div className="flex items-center gap-2">
                                    <button className="px-3 py-1.5 rounded-lg border" onClick={() => setEditing(p)}>Editar</button>
                                    <button className="px-3 py-1.5 rounded-lg border text-red-600 hover:bg-red-50" onClick={async ()=>{ if(confirm('¿Eliminar producto?')){ await api.deleteProduct(p.id); loadProducts(); } }}>Eliminar</button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="max-w-2xl">
                    <div className="mb-3 text-lg font-semibold">{editing?.id ? 'Editar producto' : 'Nuevo producto'}</div>
                    <ProductForm initial={editing?.id ? editing : null} onSaved={()=>{ setEditing(null); loadProducts(); }} onCancel={()=>setEditing(null)} />
                  </div>
                )}
              </div>
            )}

            {tab === 'categories' && <CategoryManager />}
            {tab === 'users' && <UserManager />}
            {tab === 'settings' && user?.role === 'admin' && <Settings />}
          </div>
        </div>
      </main>
    </div>
  );
}
