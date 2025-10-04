import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';

export default function UserManager() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState({ username: '', password: '', role: 'cashier', hire_date: '', photo: null });
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    try { setList(await api.getUsers()); } catch { setList([]); }
  }
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault(); setError('');
    try {
      const fd = new FormData();
      fd.append('username', form.username);
      if (form.password) fd.append('password', form.password);
      fd.append('role', form.role);
      if (form.hire_date) fd.append('hire_date', form.hire_date);
      if (form.photo) fd.append('photo', form.photo);
      if (editing) await api.updateUser(editing.id, fd);
      else await api.createUser(fd);
      setForm({ username: '', password: '', role: 'cashier', hire_date: '', photo: null }); setEditing(null); load();
    } catch (err) { setError(err.message || 'Error'); }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-end">
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium mb-1">Usuario</label>
          <input className="w-full border rounded-xl h-11 px-3" value={form.username} onChange={e=>setForm(f=>({ ...f, username: e.target.value }))} required />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium mb-1">Contraseña {editing && <span className="text-xs text-slate-500">(vacío: no cambiar)</span>}</label>
          <input type="password" className="w-full border rounded-xl h-11 px-3" value={form.password} onChange={e=>setForm(f=>({ ...f, password: e.target.value }))} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Rol</label>
          <select className="w-full border rounded-xl h-11 px-3" value={form.role} onChange={e=>setForm(f=>({ ...f, role: e.target.value }))}>
            <option value="admin">admin</option>
            <option value="cashier">cashier</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Fecha de ingreso</label>
          <input type="date" className="w-full border rounded-xl h-11 px-3" value={form.hire_date} onChange={e=>setForm(f=>({ ...f, hire_date: e.target.value }))} />
        </div>
        <div className="sm:col-span-3">
          <label className="block text-sm font-medium mb-1">Foto</label>
          <input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={e=>setForm(f=>({ ...f, photo: e.target.files?.[0] || null }))} />
          {editing?.photo_url && (
            <div className="mt-1 text-xs text-slate-500">Actual: <a href={editing.photo_url} target="_blank" rel="noreferrer" className="text-emerald-600 underline">ver</a></div>
          )}
        </div>
        <div className="flex gap-2 sm:col-span-3">
          <button className="px-4 h-11 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700">{editing ? 'Actualizar' : 'Agregar'}</button>
          {editing && <button type="button" className="px-3 h-11 rounded-xl border" onClick={()=>{ setEditing(null); setForm({ username: '', password: '', role: 'cashier', hire_date: '', photo: null }); }}>Cancelar</button>}
        </div>
      </form>
      {error && <div className="text-sm text-red-600">{error}</div>}

      <div className="overflow-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="p-2">Foto</th>
              <th className="p-2">Usuario</th>
              <th className="p-2">Rol</th>
              <th className="p-2">Ingreso</th>
              <th className="p-2">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {list.map(u => (
              <tr key={u.id} className="border-t">
                <td className="p-2">{u.photo_url ? <img src={u.photo_url} alt="" className="h-10 w-10 rounded object-cover" /> : <div className="h-10 w-10 rounded bg-slate-100" />}</td>
                <td className="p-2">{u.username}</td>
                <td className="p-2">{u.role}</td>
                <td className="p-2">{u.hire_date || '-'}</td>
                <td className="p-2">
                  <div className="flex items-center gap-2">
                    <button className="px-3 py-1.5 rounded-lg border" onClick={()=>{ setEditing(u); setForm({ username: u.username, password: '', role: u.role, hire_date: u.hire_date || '', photo: null }); }}>Editar</button>
                    <button className="px-3 py-1.5 rounded-lg border text-red-600 hover:bg-red-50" onClick={async ()=>{ if(confirm('¿Eliminar usuario?')){ await api.deleteUser(u.id); load(); } }}>Eliminar</button>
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
