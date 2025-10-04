import React, { useMemo, useState } from 'react';
import { Search, Plus } from 'lucide-react';
import usePOSStore from '../store/usePOSStore';

function ProductSearch() {
  const { searchProduct, addToCart } = usePOSStore();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return searchProduct(query).slice(0, 10);
  }, [query, searchProduct]);

  const addFirstResult = () => {
    if (results.length > 0) {
      addToCart(results[0]);
      setQuery('');
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            className="w-full pl-10 pr-3 h-12 border rounded-xl outline-none focus:ring-4 focus:ring-emerald-100 focus:border-emerald-500 transition"
            placeholder="Buscar por código de barras o nombre..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addFirstResult();
            }}
          />
        </div>
        <button
          className="inline-flex items-center gap-2 h-12 px-4 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow"
          onClick={addFirstResult}
        >
          <Plus size={18} /> Añadir
        </button>
      </div>

      {results.length > 0 && (
        <div className="mt-3 border rounded-xl overflow-hidden shadow-sm max-h-72 overflow-auto">
          {results.map((p) => (
            <button
              key={p.id}
              className="w-full text-left px-4 py-3 hover:bg-slate-50 flex items-center justify-between"
              onClick={() => {
                addToCart(p);
                setQuery('');
              }}
            >
              <div>
                <div className="font-medium leading-tight">{p.name}</div>
                <div className="text-xs text-slate-500">{p.barcode} • {p.category}</div>
              </div>
              <div className="font-semibold">${p.price.toFixed(2)}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default ProductSearch;
