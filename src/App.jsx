import React, { useEffect, useMemo, useState } from 'react';
import { ShoppingCart, CreditCard, History, Trash2, Barcode, Loader2, AlertTriangle, X } from 'lucide-react';
import { api } from './lib/api';
import usePOSStore from './store/usePOSStore';
import ProductSearch from './components/ProductSearch.jsx';
import ProductGrid from './components/ProductGrid.jsx';
import Cart from './components/Cart.jsx';
import PaymentModal from './components/PaymentModal.jsx';
import CustomerPanel from './components/CustomerPanel.jsx';
import InvoiceModal from './components/InvoiceModal.jsx';
import SalesRegistry from './components/SalesRegistry.jsx';

function App() {
  const { cart, getCartTotal, processSale, clearCart, sales, loadProducts, products } = usePOSStore();
  const [isPayOpen, setIsPayOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hideLowStock, setHideLowStock] = useState(false);
  const [session, setSession] = useState(null);
  const [settingsEnabled, setSettingsEnabled] = useState(true);
  const [settingsLabel, setSettingsLabel] = useState('');
  const [settingsColor, setSettingsColor] = useState('blue');
  const [surchargePercent, setSurchargePercent] = useState(4.5);
  const [customer, setCustomer] = useState(null);
  const [invoiceType, setInvoiceType] = useState('B');
  const [printedSaleId, setPrintedSaleId] = useState(null);
  const [view, setView] = useState('products'); // 'products' | 'sales'
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('efectivo');

  const total = useMemo(() => getCartTotal(), [cart, getCartTotal]);
  const lowStock = useMemo(() => (products || []).filter(p => (p?.stock ?? 0) < 5), [products]);

  function formatRemaining(hours) {
    if (hours <= 0) return '0h';
    if (hours < 1) {
      const mins = Math.ceil(hours * 60);
      return `${mins} min`;
    }
    const h = Math.round(hours * 10) / 10; // one decimal
    return `${h}h`;
  }

  function chipClasses() {
    const color = settingsColor || 'blue';
    switch (color) {
      case 'green': return 'bg-green-50 text-green-700';
      case 'amber': return 'bg-amber-50 text-amber-800';
      case 'red': return 'bg-red-50 text-red-700';
      case 'purple': return 'bg-purple-50 text-purple-700';
      default: return 'bg-blue-50 text-blue-700';
    }
  }

  useEffect(() => {
    // Cargar productos desde el backend al iniciar
    loadProducts().catch(() => {});
    // Cargar sesión y actualizar cada 60s
    let active = true;
    const loadSession = async () => {
      try {
        const s = await api.authSession();
        if (active) setSession(s);
      } catch {}
    };
    const loadSettings = async () => {
      try {
        const s = await api.getSettings();
        const v = s?.session_counter_enabled ?? 'on';
        if (active) setSettingsEnabled(v !== 'off');
        if (active) setSettingsLabel(s?.session_counter_label || '');
        if (active) setSettingsColor(s?.session_counter_color || 'blue');
        if (active) {
          const perc = parseFloat(s?.surcharge_card_transfer_percent ?? '4.5');
          setSurchargePercent(isNaN(perc) ? 4.5 : perc);
        }
      } catch {}
    };
    loadSession();
    loadSettings();
    const id = setInterval(loadSession, 60000);
    return () => { active = false; clearInterval(id); };
  }, [loadProducts]);

  const onConfirmPayment = async ({ paymentMethod, amountPaid }) => {
    try {
      setLoading(true);
      await new Promise(r => setTimeout(r, 600)); // pequeña simulación de proceso
      // Validación de Factura A: requiere cliente con DNI/CUIL/CUIT
      if (invoiceType === 'A') {
        if (!customer?.id) throw new Error('Factura A requiere cliente asociado');
        if (!customer?.dni) throw new Error('Factura A requiere DNI/CUIL/CUIT del cliente');
      }
      const sale = await processSale(paymentMethod, amountPaid, { customer_id: customer?.id, invoice_type: invoiceType });
      setIsPayOpen(false);
      setPrintedSaleId(sale.id);
      return sale;
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      <header className="bg-white/80 backdrop-blur border-b sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="inline-flex items-center justify-center h-10 w-10 rounded-lg bg-emerald-50 text-emerald-600">
            <Barcode />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">POS Supermercado</h1>
          <div className="ml-auto flex items-center gap-3 text-sm">
            {settingsEnabled && session?.open && session?.hoursRemaining > 0 && (
              <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${chipClasses()}`}>
                <History size={16} />
                {settingsLabel && <span className="font-medium">{settingsLabel}</span>}
                <span className="font-medium">Restan {formatRemaining(session.hoursRemaining)}</span>
              </div>
            )}
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
              <History size={16} />
              <span className="font-medium">{sales.length}</span>
              <span className="text-slate-500">ventas</span>
            </div>
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
              <ShoppingCart size={16} />
              <span className="font-medium">{cart.reduce((a, b) => a + b.quantity, 0)}</span>
              <span className="text-emerald-700/70">items</span>
            </div>
          </div>
        </div>
        {lowStock.length > 0 && !hideLowStock && (
          <div className="border-t bg-amber-50 text-amber-800">
            <div className="max-w-7xl mx-auto px-4 py-2 flex items-start gap-3">
              <AlertTriangle size={18} className="mt-0.5" />
              <div className="text-sm flex-1">
                <span className="font-medium">Stock bajo:</span> {lowStock.length} producto(s) con menos de 5 unidades.
                <span className="ml-2 text-amber-700/80">{lowStock.slice(0,3).map(p=>p.name).join(', ')}{lowStock.length>3?'…':''}</span>
              </div>
              <button className="p-1 rounded hover:bg-amber-100" onClick={() => setHideLowStock(true)} title="Ocultar aviso">
                <X size={16} />
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="max-w-7xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 flex flex-col gap-5">
          <div className="bg-white border rounded-xl p-4 shadow-sm">
            <ProductSearch />
          </div>
          <div className="bg-white border rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <button className={`px-3 h-10 rounded-lg border ${view==='products'?'bg-emerald-50 border-emerald-200 text-emerald-700':'bg-white'}`} onClick={()=>setView('products')}>Productos</button>
              <button className={`px-3 h-10 rounded-lg border ${view==='sales'?'bg-emerald-50 border-emerald-200 text-emerald-700':'bg-white'}`} onClick={()=>setView('sales')}>Registro de ventas</button>
            </div>
            {view==='products' ? (
              <ProductGrid />
            ) : (
              <SalesRegistry onPrint={(id)=>setPrintedSaleId(id)} />
            )}
          </div>
        </section>

        <aside className="lg:col-span-1 flex flex-col gap-5">
          <div className="bg-white border rounded-xl p-4 shadow-sm">
            <CustomerPanel onSelected={setCustomer} />
          </div>
          <div className="bg-white border rounded-xl p-4 shadow-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-sm font-medium mb-1">Tipo de factura</label>
                <select className="w-full border rounded-xl h-11 px-3" value={invoiceType} onChange={e=>setInvoiceType(e.target.value)}>
                  <option value="A">A (Monotributista, discrimina IVA)</option>
                  <option value="B">B (Consumidor final)</option>
                  <option value="C">C (Consumidor final)</option>
                </select>
              </div>
            </div>
            <Cart />
            <div className="mt-4 border-t pt-4 flex items-center justify-between">
              <div className="text-base font-medium text-slate-600">Total</div>
              <div className="text-3xl font-bold tracking-tight">${total.toFixed(2)}</div>
            </div>
            {(selectedPaymentMethod === 'tarjeta' || selectedPaymentMethod === 'transferencia') && (
              <div className="mt-2 text-sm text-slate-700">
                <div className="flex items-center justify-between">
                  <span>Recargo tarjeta/transferencia ({surchargePercent}%)</span>
                  <span>+ ${(Math.round(total * (surchargePercent/100) * 100)/100).toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between font-medium">
                  <span>Total con recargo</span>
                  <span>${(Math.round((total + (Math.round(total * (surchargePercent/100) * 100)/100)) * 100)/100).toFixed(2)}</span>
                </div>
              </div>
            )}
            {customer && (
              <div className="mt-2 text-sm inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                <span className="font-medium">Cliente:</span>
                <span>{customer.first_name} {customer.last_name}</span>
                <span className="text-slate-500">• {customer.phone}</span>
              </div>
            )}
            <div className="mt-4 flex items-center gap-2">
              <button
                className="flex-1 inline-flex items-center justify-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 disabled:opacity-50 shadow"
                onClick={() => setIsPayOpen(true)}
                disabled={cart.length === 0 || loading}
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <CreditCard size={18} />}
                Cobrar
              </button>
              <button
                className="inline-flex items-center justify-center gap-2 bg-slate-100 text-slate-700 px-3 py-2 rounded-lg hover:bg-slate-200"
                onClick={clearCart}
                disabled={cart.length === 0}
                title="Vaciar carrito"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        </aside>
      </main>

      <PaymentModal
        open={isPayOpen}
        onClose={() => setIsPayOpen(false)}
        total={total}
        onConfirm={onConfirmPayment}
        onMethodChange={setSelectedPaymentMethod}
      />
      <InvoiceModal open={Boolean(printedSaleId)} saleId={printedSaleId} onClose={()=>setPrintedSaleId(null)} />
    </div>
  );
}

export default App;
