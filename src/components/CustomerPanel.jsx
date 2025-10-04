import React, { useState } from 'react';
import { api } from '../lib/api';

export default function CustomerPanel({ onSelected }) {
  const [phone, setPhone] = useState('');
  const [customer, setCustomer] = useState(null);
  const [form, setForm] = useState({ first_name: '', last_name: '', dni: '', address: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const lookup = async (e) => {
    e?.preventDefault();
    setError(''); setCustomer(null);
    if (!phone.trim()) return;
    setLoading(true);
    try {
      const c = await api.lookupCustomerByPhone(phone.trim());
      setCustomer(c);
      onSelected?.(c);
    } catch (err) {
      // 404 expected if not found
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  };

  const register = async (e) => {
    e.preventDefault(); setError('');
    setLoading(true);
    try {
      const payload = { ...form, phone: phone.trim() };
      const created = await api.createCustomer(payload);
      setCustomer(created);
      onSelected?.(created);
    } catch (err) {
      setError(err.message || 'Error al registrar');
    } finally {
      setLoading(false);
    }
  };

  const hasData = Boolean(customer);

  return (
    <div className="space-y-3">
      <div className="font-semibold">Cliente</div>
      <form onSubmit={lookup} className="flex items-center gap-2">
        <input className="flex-1 border rounded-xl h-11 px-3" placeholder="Teléfono" value={phone} onChange={e=>setPhone(e.target.value)} />
        <button className="px-4 h-11 rounded-xl border bg-white hover:bg-slate-50" disabled={loading}>Buscar</button>
      </form>

      {hasData ? (
        <div className="p-3 border rounded-xl bg-slate-50">
          <div className="font-medium">{customer.first_name} {customer.last_name}</div>
          <div className="text-sm text-slate-600">Tel: {customer.phone}</div>
          {customer.dni && <div className="text-sm text-slate-600">DNI/CUIL: {customer.dni}</div>}
          {customer.address && <div className="text-sm text-slate-600">Dirección: {customer.address}</div>}
        </div>
      ) : (
        <form onSubmit={register} className="grid grid-cols-1 gap-2">
          <div className="text-sm text-slate-600">No registrado. Completa los datos para registrar.</div>
          <input className="border rounded-xl h-11 px-3" placeholder="Nombre" value={form.first_name} onChange={e=>setForm(f=>({ ...f, first_name: e.target.value }))} required />
          <input className="border rounded-xl h-11 px-3" placeholder="Apellido" value={form.last_name} onChange={e=>setForm(f=>({ ...f, last_name: e.target.value }))} required />
          <input className="border rounded-xl h-11 px-3" placeholder="DNI o CUIL" value={form.dni} onChange={e=>setForm(f=>({ ...f, dni: e.target.value }))} />
          <input className="border rounded-xl h-11 px-3" placeholder="Dirección" value={form.address} onChange={e=>setForm(f=>({ ...f, address: e.target.value }))} />
          {error && <div className="text-sm text-red-600">{error}</div>}
          <button className="px-4 h-11 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700" disabled={loading}>Registrar</button>
        </form>
      )}
    </div>
  );
}
