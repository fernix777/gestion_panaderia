import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';

export default function ProductForm({ initial, onSaved, onCancel }) {
  const [name, setName] = useState(initial?.name || '');
  const [barcode, setBarcode] = useState(initial?.barcode || '');
  const [categoryId, setCategoryId] = useState(initial?.category_id || '');
  const [purchasePrice, setPurchasePrice] = useState(initial?.purchase_price ?? 0);
  const [salePrice, setSalePrice] = useState(initial?.sale_price ?? initial?.price ?? 0);
  const [stock, setStock] = useState(initial?.stock ?? 0);
  const [description, setDescription] = useState(initial?.description || '');
  const [image, setImage] = useState(null);
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const fd = new FormData();
      fd.append('name', name);
      fd.append('barcode', barcode);
      if (categoryId) fd.append('category_id', String(categoryId));
      fd.append('purchase_price', String(purchasePrice || 0));
      fd.append('sale_price', String(salePrice || 0));
      fd.append('stock', String(stock || 0));
      fd.append('description', description || '');
      if (image) fd.append('image', image);

      let res;
      if (initial?.id) res = await api.updateProduct(initial.id, fd);
      else res = await api.createProduct(fd);
      onSaved?.(res);
    } catch (err) {
      setError(err.message || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Nombre</label>
          <input className="w-full border rounded-xl h-11 px-3" value={name} onChange={e=>setName(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Código de barras</label>
          <input className="w-full border rounded-xl h-11 px-3" value={barcode} onChange={e=>setBarcode(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Categoría</label>
          <select className="w-full border rounded-xl h-11 px-3" value={categoryId} onChange={e=>setCategoryId(e.target.value)}>
            <option value="">Sin categoría</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Precio compra</label>
          <input type="number" step="0.01" className="w-full border rounded-xl h-11 px-3" value={purchasePrice} onChange={e=>setPurchasePrice(parseFloat(e.target.value||'0'))} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Precio venta</label>
          <input type="number" step="0.01" className="w-full border rounded-xl h-11 px-3" value={salePrice} onChange={e=>setSalePrice(parseFloat(e.target.value||'0'))} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Stock</label>
          <input type="number" className="w-full border rounded-xl h-11 px-3" value={stock} onChange={e=>setStock(parseInt(e.target.value||'0',10))} />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium mb-1">Descripción</label>
          <textarea className="w-full border rounded-xl px-3 py-2" rows={3} value={description} onChange={e=>setDescription(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium mb-1">Imagen (png, jpg, jpeg, webp)</label>
          <input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={e=>setImage(e.target.files?.[0]||null)} />
          {initial?.image_url && (
            <div className="mt-2 text-sm text-slate-500">Actual: <a className="text-emerald-600 underline" href={initial.image_url} target="_blank" rel="noreferrer">ver imagen</a></div>
          )}
        </div>
      </div>
      {error && <div className="text-sm text-red-600">{error}</div>}
      <div className="flex items-center gap-2">
        <button type="submit" className="px-4 h-11 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50" disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" className="px-4 h-11 rounded-xl border bg-white hover:bg-slate-50" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}
