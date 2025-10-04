import React from 'react';
import { Trash2, Minus, Plus } from 'lucide-react';
import usePOSStore from '../store/usePOSStore';

function Cart() {
  const { cart, updateCartQuantity, removeFromCart } = usePOSStore();

  if (cart.length === 0) {
    return (
      <div className="text-slate-500 text-sm bg-slate-50 border rounded-xl p-4">
        El carrito está vacío. Busca o selecciona productos para agregar.
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-lg font-semibold mb-3 tracking-tight">Carrito</h2>
      <div className="divide-y">
        {cart.map(item => (
          <div key={item.id} className="py-3 flex items-start gap-3">
            <div className="flex-1 min-w-0 overflow-hidden">
              <div className="font-medium truncate leading-tight flex items-center gap-2">
                <span className="truncate">{item.name}</span>
                {item.quantity > 1 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-700 shrink-0">x{item.quantity}</span>
                )}
              </div>
              <div className="text-xs text-slate-500 break-all leading-snug">{item.barcode}</div>
            </div>

            <div className="w-28 text-right font-semibold shrink-0">${(item.price * item.quantity).toFixed(2)}</div>

            <button
              className="ml-2 p-2 rounded-lg border text-slate-600 hover:bg-red-50 hover:text-red-600 shrink-0"
              title="Quitar"
              onClick={() => removeFromCart(item.id)}
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Cart;
