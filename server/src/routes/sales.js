import express from 'express';
import { z } from 'zod';
import { db, stmts } from '../lib/db.js';

const router = express.Router();

const saleItemSchema = z.object({
  product_id: z.number().int().positive(),
  quantity: z.number().int().positive(),
  unit_price: z.number().nonnegative(),
});

const saleSchema = z.object({
  payment_method: z.enum(['efectivo', 'tarjeta', 'transferencia']),
  amount_paid: z.number().nonnegative().optional(),
  items: z.array(saleItemSchema).min(1),
  customer_id: z.number().int().positive().optional().nullable(),
  invoice_type: z.enum(['A','B','C']).default('B'),
});

// GET /api/sales?limit=50
router.get('/', (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit || '50', 10), 200);
    const rows = stmts.listSales.all(limit);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/sales  { payment_method, amount_paid?, items: [ { product_id, quantity, unit_price } ] }
router.post('/', (req, res, next) => {
  try {
    const payload = saleSchema.parse(req.body);

    const tx = db.transaction((p) => {
      // Validar stock y calcular total
      let total = 0;
      for (const it of p.items) {
        const row = stmts.getStockForUpdate.get(it.product_id);
        if (!row) {
          const e = new Error(`Producto ${it.product_id} no existe`);
          e.status = 400; throw e;
        }
        if (row.stock < it.quantity) {
          const e = new Error(`Stock insuficiente para producto ${it.product_id} (stock ${row.stock}, requerido ${it.quantity})`);
          e.status = 400; throw e;
        }
        total += it.quantity * it.unit_price;
      }

      // Recargo configurable para tarjeta o transferencia (default 4.5%)
      const isSurcharge = p.payment_method === 'tarjeta' || p.payment_method === 'transferencia';
      let surcharge = 0;
      if (isSurcharge) {
        const percRow = stmts.getSetting.get('surcharge_card_transfer_percent');
        const perc = parseFloat(percRow?.value ?? '4.5');
        const rate = isNaN(perc) ? 4.5 : perc;
        surcharge = Math.round(total * (rate / 100) * 100) / 100;
      }
      total = Math.round((total + surcharge) * 100) / 100;

      const amountPaid = Number(p.amount_paid ?? 0);
      const change = Math.max(amountPaid - total, 0);

      // Facturación
      let net_amount = null;
      let vat_amount = null;
      let customer_id = p.customer_id ?? null;
      const invoice_type = p.invoice_type ?? 'B';
      if (invoice_type === 'A') {
        if (!customer_id) { const e = new Error('Factura A requiere cliente'); e.status = 400; throw e; }
        const cust = db.prepare('select * from customers where id = ?').get(customer_id);
        if (!cust) { const e = new Error('Cliente no existe'); e.status = 400; throw e; }
        if (!cust.dni) { const e = new Error('Factura A requiere DNI/CUIL/CUIT del cliente'); e.status = 400; throw e; }
        // IVA 21% sobre total: net = total/1.21, vat = total - net
        net_amount = Math.round((total / 1.21) * 100) / 100;
        vat_amount = Math.round((total - net_amount) * 100) / 100;
      }

      // Obtener POS y contador
      const posRow = stmts.getSetting.get('pos_number');
      const pos_number = posRow?.value || '0001';
      const counterKey = `invoice_counter_${invoice_type}`;
      const cRow = stmts.getSetting.get(counterKey);
      const current = parseInt(cRow?.value || '0', 10) || 0;
      const next = current + 1;
      // Persistir incremento
      stmts.setSetting.run(counterKey, String(next));
      // Formatear número: tipo-pos-numero (7 dígitos)
      const padded = String(next).padStart(7, '0');
      const invoice_number = `${invoice_type}-${pos_number}-${padded}`;

      const saleInfo = stmts.insertSale.run(total, p.payment_method, amountPaid, change, customer_id, invoice_type, net_amount, vat_amount, invoice_number, pos_number);
      const saleId = saleInfo.lastInsertRowid;

      for (const it of p.items) {
        const lineTotal = it.quantity * it.unit_price;
        stmts.insertSaleItem.run(saleId, it.product_id, it.quantity, it.unit_price, lineTotal);
        stmts.updateStock.run(it.quantity, it.product_id);
      }

      return { id: saleId, total, payment_method: p.payment_method, amount_paid: amountPaid, change, invoice_type, customer_id, net_amount, vat_amount, invoice_number, pos_number, surcharge };
    });

    const sale = tx(payload);
    res.status(201).json(sale);
  } catch (err) {
    next(err);
  }
});

export default router;
// GET /api/sales/:id/details
router.get('/:id/details', (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const sale = stmts.getSaleById.get(id);
    if (!sale) return res.status(404).json({ error: 'Venta no encontrada' });
    // items with product info
    const items = db.prepare(`
      select si.*, p.name as product_name, p.barcode
      from sale_items si
      join products p on p.id = si.product_id
      where si.sale_id = ?
    `).all(id);
    let customer = null;
    if (sale.customer_id) {
      customer = db.prepare('select * from customers where id = ?').get(sale.customer_id);
    }
    res.json({ sale, items, customer });
  } catch (err) {
    next(err);
  }
});
