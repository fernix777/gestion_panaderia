import { create } from 'zustand';
import api from '../lib/api';

const usePOSStore = create((set, get) => ({
  // Productos obtenidos desde el backend
  products: [],

  // Cargar productos desde API
  loadProducts: async () => {
    try {
      const data = await api.getProducts();
      const list = Array.isArray(data) ? data : [];
      set({ products: list });
      console.log('[POS] Productos cargados:', list.length);
    } catch (err) {
      console.error('[POS] Error cargando productos:', err);
      set({ products: [] });
    }
  },

  // Carrito de compras
  cart: [],

  // Historial de ventas
  sales: [],

  // Agregar producto al carrito
  addToCart: (product) => {
    const cart = get().cart;
    const existingItem = cart.find(item => item.id === product.id);

    if (existingItem) {
      set({
        cart: cart.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      });
    } else {
      set({ cart: [...cart, { ...product, quantity: 1 }] });
    }
  },

  // Remover producto del carrito
  removeFromCart: (productId) => {
    set({ cart: get().cart.filter(item => item.id !== productId) });
  },

  // Actualizar cantidad en carrito
  updateCartQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeFromCart(productId);
    } else {
      set({
        cart: get().cart.map(item =>
          item.id === productId ? { ...item, quantity } : item
        )
      });
    }
  },

  // Limpiar carrito
  clearCart: () => {
    set({ cart: [] });
  },

  // Calcular total del carrito
  getCartTotal: () => {
    return get().cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  },

  // Procesar venta vía backend
  processSale: async (paymentMethod, amountPaid, extra = {}) => {
    const cart = get().cart;
    const payload = {
      payment_method: paymentMethod,
      amount_paid: Number(amountPaid) || 0,
      items: cart.map((item) => ({
        product_id: item.id,
        quantity: item.quantity,
        unit_price: item.price,
      })),
      ...(extra.customer_id ? { customer_id: extra.customer_id } : {}),
      ...(extra.invoice_type ? { invoice_type: extra.invoice_type } : {}),
    };

    const sale = await api.createSale(payload);

    set({
      sales: [sale, ...get().sales],
      cart: [],
    });

    // Refrescar productos para reflejar stock actualizado
    try { await get().loadProducts(); } catch (_) {}

    return sale;
  },

  // Buscar producto por código de barras o nombre
  searchProduct: (query) => {
    const products = get().products;
    const lowerQuery = query.toLowerCase();
    return products.filter(p => 
      p.barcode.includes(query) || 
      p.name.toLowerCase().includes(lowerQuery)
    );
  }
}));

export default usePOSStore;
