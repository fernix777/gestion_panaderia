import express from 'express';
import { z } from 'zod';
import path from 'node:path';
import fs from 'node:fs';
import multer from 'multer';
import { db, stmts } from '../lib/db.js';
import { authMiddleware } from './auth.js';

const router = express.Router();

// Multer setup for product images
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(process.cwd(), 'server', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = `prod_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    cb(null, base + ext);
  }
});
const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const ok = ['.png', '.jpg', '.jpeg', '.webp'].includes(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('Formato no permitido'), ok);
  },
  limits: { fileSize: 3 * 1024 * 1024 }, // 3MB
});

// GET /api/products?search=
router.get('/', (req, res, next) => {
  try {
    const search = (req.query.search || '').toString().trim();
    let rows;
    if (search) {
      const like = `%${search}%`;
      rows = stmts.listProducts.all(like, like);
    } else {
      rows = stmts.listAllProducts.all();
    }
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

const productSchema = z.object({
  name: z.string().min(1),
  barcode: z.string().min(1),
  category: z.string().min(1).optional(), // legacy text category
  price: z.number().nonnegative().optional(), // legacy price
  stock: z.number().int().nonnegative().default(0),
  purchase_price: z.number().nonnegative().default(0),
  sale_price: z.number().nonnegative().default(0),
  category_id: z.preprocess(v => (v === '' || v === undefined ? undefined : Number(v)), z.number().int().positive()).optional(),
  description: z.string().max(2000).optional().default(''),
});

// POST /api/products
// Create product (admin only) - accepts multipart/form-data
router.post('/', authMiddleware, upload.single('image'), (req, res, next) => {
  try {
    if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    const body = { ...req.body };
    // Convert numeric fields from strings
    ['price','stock','purchase_price','sale_price','category_id'].forEach(k => {
      if (body[k] !== undefined && body[k] !== '') body[k] = Number(body[k]);
    });
    const parsed = productSchema.parse(body);
    const image_url = req.file ? `/uploads/${req.file.filename}` : null;
    const categoryText = parsed.category ?? '';
    const priceLegacy = parsed.price ?? parsed.sale_price;
    const info = stmts.insertProduct.run(
      parsed.name,
      parsed.barcode,
      categoryText,
      priceLegacy,
      parsed.stock ?? 0,
      parsed.purchase_price ?? 0,
      parsed.sale_price ?? priceLegacy ?? 0,
      image_url,
      parsed.category_id ?? null,
      parsed.description ?? '',
    );
    const created = stmts.getProductById.get(info.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      err.status = 409; err.message = 'Barcode ya existe';
    }
    next(err);
  }
});

// PATCH /api/products/:id
router.patch('/:id', authMiddleware, upload.single('image'), (req, res, next) => {
  try {
    if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    const id = parseInt(req.params.id, 10);
    const body = { ...req.body };
    ['price','stock','purchase_price','sale_price','category_id'].forEach(k => {
      if (body[k] !== undefined && body[k] !== '') body[k] = Number(body[k]);
    });
    const partial = productSchema.partial().parse(body);
    const update = { ...partial };
    if (req.file) update.image_url = `/uploads/${req.file.filename}`;
    // keep legacy fields in sync
    if (update.sale_price !== undefined && update.price === undefined) update.price = update.sale_price;
    const { stmt, values } = stmts.updateProduct(update);
    const info = stmt.run(...values, id);
    if (info.changes === 0) return res.status(404).json({ error: 'No encontrado' });
    res.json(stmts.getProductById.get(id));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/products/:id
router.delete('/:id', authMiddleware, (req, res, next) => {
  try {
    if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    const id = parseInt(req.params.id, 10);
    const info = stmts.deleteProduct.run(id);
    if (info.changes === 0) return res.status(404).json({ error: 'No encontrado' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
