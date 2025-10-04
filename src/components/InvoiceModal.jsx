import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';

export default function InvoiceModal({ open, saleId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open || !saleId) return;
    setLoading(true);
    Promise.all([
      api.getSaleDetails(saleId),
      api.getSettings(),
    ]).then(([detail, settings]) => {
      setData({ ...detail, settings });
    }).finally(()=>setLoading(false));
  }, [open, saleId]);

  const isA = useMemo(() => data?.sale?.invoice_type === 'A', [data]);

  const print = () => {
    if (!ref.current) return;
    const printContents = ref.current.innerHTML;
    const w = window.open('', 'PRINT', 'height=650,width=380');
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>Factura</title><style>
      *{font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Noto Sans,Ubuntu,Cantarell,Helvetica Neue,Arial}
      body{margin:0;padding:10px}
      .ticket{width:320px}
      .center{text-align:center}
      .right{text-align:right}
      .small{font-size:12px}
      .bold{font-weight:600}
      .row{display:flex;justify-content:space-between}
      .hr{border-top:1px dashed #999;margin:6px 0}
    </style></head><body>`);
    w.document.write(`<div class="ticket">${printContents}</div>`);
    w.document.write('</body></html>');
    w.document.close();
    w.focus();
    w.print();
    w.close();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center">
      <div className="bg-white w-[360px] max-w-full rounded-xl border shadow-lg">
        <div className="p-3 border-b flex items-center justify-between">
          <div className="font-semibold">Factura {data?.sale?.invoice_type || ''}</div>
          <button className="text-slate-500 hover:text-slate-700" onClick={onClose}>Cerrar</button>
        </div>
        <div className="p-3 space-y-3">
          {loading && <div className="text-sm">Cargando…</div>}
          {data && (
            <div ref={ref}>
              {/* Company header */}
              {data.settings && (
                <div className="small center">
                  <div className="bold">{data.settings.company_name || ''}</div>
                  {data.settings.company_address && <div>{data.settings.company_address}</div>}
                  {data.settings.company_cuit && <div>CUIT: {data.settings.company_cuit}</div>}
                  {data.settings.company_activity_start && <div>Inicio actividades: {data.settings.company_activity_start}</div>}
                </div>
              )}
              <div className="center bold" style={{marginTop: 4}}>Comprobante {data.sale.invoice_type}</div>
              {(data.sale.invoice_number || data.sale.pos_number) && (
                <div className="small center">{data.sale.invoice_number || `PV ${data.sale.pos_number}`}</div>
              )}
              <div className="center small">Fecha: {new Date(data.sale.created_at).toLocaleString()}</div>
              {data.customer && (
                <div className="small">
                  <div className="bold">{data.customer.first_name} {data.customer.last_name}</div>
                  <div>Tel: {data.customer.phone}</div>
                  {data.customer.dni && <div>DNI/CUIL: {data.customer.dni}</div>}
                  {data.customer.address && <div>Dir: {data.customer.address}</div>}
                </div>
              )}
              <div className="hr"></div>
              <div className="small">
                {data.items.map(it => (
                  <div key={it.id}>
                    <div className="row"><span>{it.product_name} x{it.quantity}</span><span>${(it.line_total).toFixed(2)}</span></div>
                  </div>
                ))}
              </div>
              <div className="hr"></div>
              {/* Surcharge line if exists */}
              {data.sale?.surcharge > 0 && (
                <div className="small">
                  <div className="row"><span>Recargo (tarjeta/transferencia)</span><span>${(data.sale.surcharge || 0).toFixed(2)}</span></div>
                </div>
              )}
              {isA ? (
                <div className="small">
                  <div className="row"><span>Neto</span><span>${(data.sale.net_amount || 0).toFixed(2)}</span></div>
                  <div className="row"><span>IVA 21%</span><span>${(data.sale.vat_amount || 0).toFixed(2)}</span></div>
                  <div className="row bold"><span>Total</span><span>${(data.sale.total || 0).toFixed(2)}</span></div>
                </div>
              ) : (
                <div className="small bold row"><span>Total</span><span>${(data.sale.total || 0).toFixed(2)}</span></div>
              )}
              <div className="hr"></div>
              <div className="small center">{data.settings?.ticket_footer || 'NO VÁLIDO COMO FACTURA'}</div>
            </div>
          )}
        </div>
        <div className="p-3 border-t flex items-center justify-end gap-2">
          <button className="px-3 h-10 rounded-xl border" onClick={onClose}>Cerrar</button>
          <button className="px-3 h-10 rounded-xl bg-emerald-600 text-white" onClick={print} disabled={!data}>Imprimir</button>
        </div>
      </div>
    </div>
  );
}
