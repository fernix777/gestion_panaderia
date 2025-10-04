import express from 'express';
import { db } from '../lib/db.js';

const router = express.Router();

// Helper to parse ISO date safely
function toISODateOrNull(v) {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

// GET /api/reports/sales?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/sales', (req, res, next) => {
  try {
    const from = toISODateOrNull(req.query.from);
    const to = toISODateOrNull(req.query.to);

    let sql = `
      select s.id, s.created_at, s.payment_method, s.total, s.amount_paid, s.change,
             (select coalesce(sum(quantity),0) from sale_items si where si.sale_id = s.id) as items_count
      from sales s
      where 1=1
    `;
    const params = [];

    if (from) { sql += ' and s.created_at >= ?'; params.push(from); }
    if (to)   { sql += ' and s.created_at <= ?'; params.push(to); }

    sql += ' order by s.created_at desc';

    const rows = db.prepare(sql).all(...params);
    res.json({ rows, count: rows.length });
  } catch (err) {
    next(err);
  }
});

// GET /api/reports/sales.csv?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/sales.csv', (req, res, next) => {
  try {
    const from = toISODateOrNull(req.query.from);
    const to = toISODateOrNull(req.query.to);

    let sql = `
      select s.id, s.created_at, s.payment_method, s.total, s.amount_paid, s.change,
             (select coalesce(sum(quantity),0) from sale_items si where si.sale_id = s.id) as items_count
      from sales s
      where 1=1
    `;
    const params = [];

    if (from) { sql += ' and s.created_at >= ?'; params.push(from); }
    if (to)   { sql += ' and s.created_at <= ?'; params.push(to); }

    sql += ' order by s.created_at desc';

    const rows = db.prepare(sql).all(...params);

    const header = ['id','created_at','payment_method','total','amount_paid','change','items_count'];
    const csv = [header.join(',')]
      .concat(rows.map(r => header.map(h => {
        const val = r[h];
        if (val == null) return '';
        const s = String(val).replaceAll('"','""');
        return /[",\n]/.test(s) ? `"${s}"` : s;
      }).join(',')))
      .join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="sales.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

export default router;
