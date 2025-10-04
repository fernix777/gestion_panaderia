import 'dotenv/config';
import express from 'express';
import morgan from 'morgan';
import path from 'node:path';
import fs from 'node:fs';
import cors from 'cors';

import productsRouter from './routes/products.js';
import salesRouter from './routes/sales.js';
import reportsRouter from './routes/reports.js';
import authRouter from './routes/auth.js';
import categoriesRouter from './routes/categories.js';
import usersRouter from './routes/users.js';
import settingsRouter from './routes/settings.js';
import customersRouter from './routes/customers.js';

const app = express();

const PORT = process.env.PORT || 5174;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json());
app.use(morgan('dev'));

// Static uploads (with fallback if unwritable)
let UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(process.cwd(), 'server', 'uploads');
try {
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
} catch (e) {
  console.warn(`[uploads] Cannot create ${UPLOADS_DIR} (${e?.code}). Falling back to project path.`);
  UPLOADS_DIR = path.join(process.cwd(), 'server', 'uploads');
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'pos-supermercado-server' });
});

app.use('/api/products', productsRouter);
app.use('/api/sales', salesRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/auth', authRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/users', usersRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/customers', customersRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
