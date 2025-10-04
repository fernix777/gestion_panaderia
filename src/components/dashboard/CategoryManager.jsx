import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';

export default function CategoryManager() {
  const [list, setList] = useState([]);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    try { setList(await api.getCategories()); } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault(); setError('');
    try {
      if (!name.trim()) return;
      if (editing) await api.updateCategory(editing.id, name.trim());
      else await api.createCategory(name.trim());
      setName(''); setEditing(null); load();
    } catch (err) {
      setError(err.message || 'Error');
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={save} className="flex items-center gap-2">
        <input className="flex-1 border rounded-xl h-11 px-3" placeholder="Nombre de categoría" value={name} onChange={e=>setName(e.target.value)} />
        <button className="px-4 h-11 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700" disabled={loading}>
          {editing ? 'Actualizar' : 'Agregar'}
        </button>
        {editing && (
          <button type="button" className="px-3 h-11 rounded-xl border" onClick={()=>{ setEditing(null); setName(''); }}>Cancelar</button>
        )}
      </form>
      {error && <div className="text-sm text-red-600">{error}</div>}

      <div className="overflow-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="p-2">Nombre</th>
              <th className="p-2">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {list.map(c => (
              <tr key={c.id} className="border-t">
                <td className="p-2">{c.name}</td>
                <td className="p-2">
                  <div className="flex items-center gap-2">
                    <button className="px-3 py-1.5 rounded-lg border" onClick={()=>{ setEditing(c); setName(c.name); }}>Editar</button>
                    <button className="px-3 py-1.5 rounded-lg border text-red-600 hover:bg-red-50" onClick={async ()=>{ if(confirm('¿Eliminar categoría?')){ await api.deleteCategory(c.id); load(); } }}>Eliminar</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
