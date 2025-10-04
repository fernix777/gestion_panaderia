import React, { useEffect, useMemo, useState } from 'react';
import { CreditCard, X } from 'lucide-react';
import { api } from '../lib/api';

function PaymentModal({ open, onClose, total, onConfirm, onMethodChange }) {
  const [paymentMethod, setPaymentMethod] = useState('efectivo');
  const [amountPaid, setAmountPaid] = useState('');
  const [surchargePercent, setSurchargePercent] = useState(4.5);

  useEffect(() => {
    if (open) {
      setPaymentMethod('efectivo');
      setAmountPaid('');
      onMethodChange?.('efectivo');
      // load settings to get surcharge percent
      api.getSettings().then(s => {
        const v = parseFloat(s.surcharge_card_transfer_percent ?? '4.5');
        setSurchargePercent(isNaN(v) ? 4.5 : v);
      }).catch(()=>{});
    }
  }, [open]);

  const surcharge = useMemo(() => {
    const isSurcharge = paymentMethod === 'tarjeta' || paymentMethod === 'transferencia';
    if (!isSurcharge) return 0;
    return Math.round(total * (surchargePercent / 100) * 100) / 100;
  }, [paymentMethod, surchargePercent, total]);

  const finalTotal = useMemo(() => {
    return Math.round((total + surcharge) * 100) / 100;
  }, [total, surcharge]);

  const change = useMemo(() => {
    const paid = parseFloat(amountPaid || '0');
    if (isNaN(paid)) return 0;
    const diff = paid - finalTotal;
    return diff > 0 ? diff : 0;
  }, [amountPaid, finalTotal]);

  if (!open) return null;

  const canConfirm = () => {
    if (paymentMethod === 'efectivo') {
      const paid = parseFloat(amountPaid || '0');
      return !isNaN(paid) && paid >= finalTotal && finalTotal > 0;
    }
    return finalTotal > 0;
  };

  const handleConfirm = async () => {
    if (!canConfirm()) return;
    await onConfirm({ paymentMethod, amountPaid: paymentMethod === 'efectivo' ? parseFloat(amountPaid) : finalTotal });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full max-w-md rounded-2xl shadow-xl border p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold tracking-tight">Cobro</h3>
          <button className="p-2 rounded-lg hover:bg-slate-100" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <div className="text-slate-600">Subtotal</div>
              <div className="text-lg font-semibold">${total.toFixed(2)}</div>
            </div>
            {(paymentMethod === 'tarjeta' || paymentMethod === 'transferencia') && (
              <div className="flex items-center justify-between text-sm text-slate-700">
                <div>Recargo ({surchargePercent}%)</div>
                <div>+ ${surcharge.toFixed(2)}</div>
              </div>
            )}
            <div className="flex items-center justify-between pt-1 border-t">
              <div className="text-slate-700">Total a pagar</div>
              <div className="text-3xl font-bold tracking-tight">${finalTotal.toFixed(2)}</div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Método de pago</label>
            <div className="grid grid-cols-3 gap-2">
              {['efectivo', 'tarjeta', 'transferencia'].map((m) => (
                <button
                  key={m}
                  className={`px-3 py-2 rounded-xl border text-sm capitalize transition ${paymentMethod === m ? 'bg-emerald-600 text-white border-emerald-600 shadow' : 'bg-white hover:bg-slate-50'}`}
                  onClick={() => { setPaymentMethod(m); onMethodChange?.(m); }}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {paymentMethod === 'efectivo' && (
            <div>
              <label className="block text-sm font-medium mb-2">Monto recibido</label>
              <input
                type="number"
                className="w-full border rounded-xl px-3 h-11 focus:outline-none focus:ring-4 focus:ring-emerald-100 focus:border-emerald-500"
                placeholder="0.00"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                min={0}
                step="0.01"
              />
              <div className="mt-1 text-sm text-slate-600">Cambio: <span className="font-semibold">${change.toFixed(2)}</span></div>
            </div>
          )}

          <button
            className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 text-white px-4 h-11 rounded-xl hover:bg-emerald-700 disabled:opacity-50 shadow"
            onClick={handleConfirm}
            disabled={!canConfirm()}
          >
            <CreditCard size={18} /> Confirmar pago
          </button>
        </div>
      </div>
    </div>
  );
}

export default PaymentModal;
