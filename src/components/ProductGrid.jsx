import React, { useEffect } from 'react';
import { PlusCircle } from 'lucide-react';
import usePOSStore from '../store/usePOSStore';

function ProductGrid() {
  const { products, addToCart, loadProducts } = usePOSStore();

  useEffect(() => {
    if (!products || products.length === 0) {
      loadProducts().catch(() => {});
    }
  }, [products, loadProducts]);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight">Productos</h2>
        <div className="flex items-center gap-3">
          <div className="text-sm text-slate-500">{products.length} disponibles</div>
          <button
            className="text-xs px-3 py-1.5 rounded-lg border bg-white hover:bg-slate-50"
            onClick={() => loadProducts()}
          >
            Recargar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {products.map((p) => (
          <button
            key={p.id}
            className="border rounded-xl p-4 text-left group bg-white shadow-sm hover:shadow transition transform hover:-translate-y-[1px]"
            onClick={() => addToCart(p)}
          >
            <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-100 mb-3">
              {p.image_url ? (
                <img
                  src={`${import.meta.env.VITE_API_URL || 'http://localhost:5174'}${p.image_url}`}
                  alt={p.name}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                  Sin imagen
                </div>
              )}
            </div>
            <div className="font-medium leading-snug line-clamp-2 min-h-[2.5rem]">{p.name}</div>
            <div className="mt-1 text-xs inline-flex px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">{p.category}</div>
            <div className="mt-3 flex items-center justify-between">
              <div className="text-lg font-semibold tracking-tight">${p.price.toFixed(2)}</div>
              <PlusCircle className="text-emerald-600 opacity-80 group-hover:opacity-100" size={20} />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export default ProductGrid;
