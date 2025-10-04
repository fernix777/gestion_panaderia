import express from 'express';
import { z } from 'zod';
import { stmts } from '../lib/db.js';
import { authMiddleware } from './auth.js';

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

router.get('/', (_req, res) => {
  // return as object
  const keys = [
    'session_counter_enabled', 'session_counter_label', 'session_counter_color',
    'company_name', 'company_address', 'company_cuit', 'company_activity_start', 'ticket_footer',
    'pos_number', 'invoice_counter_A', 'invoice_counter_B', 'invoice_counter_C',
    'surcharge_card_transfer_percent'
  ];
  const out = {};
  for (const k of keys) {
    const row = stmts.getSetting.get(k);
    out[k] = row?.value ?? null;
  }
  res.json(out);
});

const Schema = z.object({ key: z.enum([
  'session_counter_enabled', 'session_counter_label', 'session_counter_color',
  'company_name', 'company_address', 'company_cuit', 'company_activity_start', 'ticket_footer',
  'pos_number', 'invoice_counter_A', 'invoice_counter_B', 'invoice_counter_C',
  'surcharge_card_transfer_percent'
]), value: z.string() });

// Only admin can update settings
router.patch('/', (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  try {
    const { key, value } = Schema.parse(req.body);
    stmts.setSetting.run(key, value);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
