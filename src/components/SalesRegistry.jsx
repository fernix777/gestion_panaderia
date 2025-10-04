import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function SalesRegistry({ onPrint }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try { setList(await api.getSales(100)); } finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-semibold">Registro de ventas</div>
        <button className="px-3 h-10 rounded-xl border bg-white hover:bg-slate-50" onClick={load} disabled={loading}>{loading ? '...' : 'Recargar'}</button>
      </div>
      <div className="overflow-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="p-2">Fecha</th>
              <th className="p-2">Comp.</th>
              <th className="p-2">Número</th>
              <th className="p-2">Total</th>
              <th className="p-2">Items</th>
              <th className="p-2">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {list.map(s => (
              <tr key={s.id} className="border-t">
                <td className="p-2">{new Date(s.created_at).toLocaleString()}</td>
                <td className="p-2">{s.invoice_type}</td>
                <td className="p-2">{s.invoice_number || ''}</td>
                <td className="p-2">${(s.total || 0).toFixed(2)}</td>
                <td className="p-2">{s.items_count}</td>
                <td className="p-2">
                  <button className="px-3 py-1.5 rounded-lg border" onClick={()=>onPrint?.(s.id)}>Ver/Imprimir</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
