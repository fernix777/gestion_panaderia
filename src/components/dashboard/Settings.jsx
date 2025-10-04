import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';

export default function Settings() {
  const [enabled, setEnabled] = useState(true);
  const [label, setLabel] = useState('');
  const [color, setColor] = useState('blue');
  const [company, setCompany] = useState({ name: '', address: '', cuit: '', activity_start: '', ticket_footer: 'NO VÁLIDO COMO FACTURA' });
  const [pos, setPos] = useState({ number: '0001', counterA: '0', counterB: '0', counterC: '0' });
  const [surchargePercent, setSurchargePercent] = useState('4.5');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getSettings().then(s => {
      const v = (s.session_counter_enabled ?? 'on');
      setEnabled(v !== 'off');
      setLabel(s.session_counter_label || '');
      setColor(s.session_counter_color || 'blue');
      setCompany({
        name: s.company_name || '',
        address: s.company_address || '',
        cuit: s.company_cuit || '',
        activity_start: s.company_activity_start || '',
        ticket_footer: s.ticket_footer || 'NO VÁLIDO COMO FACTURA',
      });
      setPos({
        number: s.pos_number || '0001',
        counterA: s.invoice_counter_A || '0',
        counterB: s.invoice_counter_B || '0',
        counterC: s.invoice_counter_C || '0',
      });
      setSurchargePercent(s.surcharge_card_transfer_percent || '4.5');
    }).catch(() => {});
  }, []);

  const save = async () => {
    setSaving(true); setError('');
    try {
      await api.setSetting('session_counter_enabled', enabled ? 'on' : 'off');
      await api.setSetting('session_counter_label', label || '');
      await api.setSetting('session_counter_color', color || 'blue');
      await api.setSetting('company_name', company.name || '');
      await api.setSetting('company_address', company.address || '');
      await api.setSetting('company_cuit', company.cuit || '');
      await api.setSetting('company_activity_start', company.activity_start || '');
      await api.setSetting('ticket_footer', company.ticket_footer || '');
      await api.setSetting('pos_number', pos.number || '0001');
      await api.setSetting('invoice_counter_A', pos.counterA || '0');
      await api.setSetting('invoice_counter_B', pos.counterB || '0');
      await api.setSetting('invoice_counter_C', pos.counterC || '0');
      await api.setSetting('surcharge_card_transfer_percent', surchargePercent || '4.5');
    } catch (e) {
      setError(e.message || 'Error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="text-lg font-semibold">Configuración</div>

      <div className="flex items-center justify-between p-4 border rounded-xl">
          <div className="font-medium">Mostrar contador de sesión en POS</div>
          <div className="text-sm text-slate-500">Si está deshabilitado, no se mostrará el chip con horas restantes.</div>
        </div>

      <div className="p-4 border rounded-xl space-y-2">
        <div className="font-medium mb-1">Punto de venta y contadores</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="block text-sm font-medium mb-1">Punto de venta</label>
            <input className="w-full border rounded-xl h-11 px-3" value={pos.number} onChange={e=>setPos(v=>({ ...v, number: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Contador A</label>
            <input type="number" className="w-full border rounded-xl h-11 px-3" value={pos.counterA} onChange={e=>setPos(v=>({ ...v, counterA: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Contador B</label>
            <input type="number" className="w-full border rounded-xl h-11 px-3" value={pos.counterB} onChange={e=>setPos(v=>({ ...v, counterB: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Contador C</label>
            <input type="number" className="w-full border rounded-xl h-11 px-3" value={pos.counterC} onChange={e=>setPos(v=>({ ...v, counterC: e.target.value }))} />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="block text-sm font-medium mb-1">Recargo tarjeta/transferencia (%)</label>
            <input type="number" step="0.1" className="w-full border rounded-xl h-11 px-3" value={surchargePercent} onChange={e=>setSurchargePercent(e.target.value)} />
          </div>
        </div>
        <div className="pt-1">
          <button className="px-4 h-10 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50" onClick={save} disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </div>

      <div className="p-4 border rounded-xl">
        <div className="font-medium mb-2">Color del chip</div>
        <div className="text-sm text-slate-500 mb-2">Elige el color de acento para el contador en POS.</div>
        <select className="w-full border rounded-xl h-11 px-3" value={color} onChange={e=>setColor(e.target.value)}>
          <option value="blue">Azul</option>
          <option value="green">Verde</option>
          <option value="amber">Amarillo</option>
          <option value="red">Rojo</option>
          <option value="purple">Violeta</option>
        </select>
        <div className="mt-3">
          <button className="px-4 h-10 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50" onClick={save} disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </div>
      <div className="p-4 border rounded-xl">
        <div className="font-medium mb-2">Contador de sesión</div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center cursor-pointer select-none">
            <input type="checkbox" className="sr-only" checked={enabled} onChange={e=>setEnabled(e.target.checked)} />
            <span className={`w-11 h-6 inline-flex items-center rounded-full p-0.5 transition ${enabled ? 'bg-emerald-600' : 'bg-slate-300'}`}>
              <span className={`h-5 w-5 bg-white rounded-full transition ${enabled ? 'translate-x-5' : ''}`}></span>
            </span>
          </label>
          <button className="px-4 h-10 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50" onClick={save} disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </div>

      <div className="p-4 border rounded-xl">
        <div className="font-medium mb-2">Leyenda del contador</div>
        <div className="text-sm text-slate-500 mb-2">Texto que se mostrará junto a las horas en el POS (opcional).</div>
        <input className="w-full border rounded-xl h-11 px-3" placeholder="Ej: Turno en curso" value={label} onChange={e=>setLabel(e.target.value)} />
        <div className="mt-3">
          <button className="px-4 h-10 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50" onClick={save} disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </div>

      {error && <div className="text-sm text-red-600">{error}</div>}
    </div>
  );
}
