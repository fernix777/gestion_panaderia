import express from 'express';
import { z } from 'zod';
import { stmts } from '../lib/db.js';
import { authMiddleware } from './auth.js';

const router = express.Router();

// All customer routes require authentication (cashier or admin)
router.use(authMiddleware);

const CreateSchema = z.object({
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  phone: z.string().min(5),
  dni: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
});

// GET /api/customers/lookup?phone=...
router.get('/lookup', (req, res) => {
  const phone = String(req.query.phone || '').trim();
  if (!phone) return res.status(400).json({ error: 'phone requerido' });
  const row = stmts.getCustomerByPhone.get(phone);
  if (!row) return res.status(404).json({ error: 'No encontrado' });
  res.json(row);
});

// POST /api/customers
router.post('/', (req, res, next) => {
  try {
    const body = CreateSchema.parse(req.body);
    const info = stmts.insertCustomer.run(
      body.first_name,
      body.last_name,
      body.phone,
      body.dni || null,
      body.address || null,
    );
    const created = stmts.getCustomerByPhone.get(body.phone);
    res.status(201).json(created);
  } catch (err) {
    if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ error: 'Teléfono ya registrado' });
    next(err);
  }
});

export default router;
