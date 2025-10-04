import express from 'express';
import { z } from 'zod';
import { stmts } from '../lib/db.js';
import { authMiddleware } from './auth.js';

const router = express.Router();

const CategorySchema = z.object({ name: z.string().min(1) });

// All routes require admin
router.use(authMiddleware, (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  next();
});

router.get('/', (_req, res) => {
  const rows = stmts.listCategories.all();
  res.json(rows);
});

router.post('/', (req, res, next) => {
  try {
    const { name } = CategorySchema.parse(req.body);
    const info = stmts.insertCategory.run(name);
    const row = stmts.getCategoryById.get(info.lastInsertRowid);
    res.status(201).json(row);
  } catch (err) {
    if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ error: 'Ya existe' });
    next(err);
  }
});

router.patch('/:id', (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { name } = CategorySchema.parse(req.body);
    const info = stmts.updateCategory.run(name, id);
    if (info.changes === 0) return res.status(404).json({ error: 'No encontrado' });
    res.json(stmts.getCategoryById.get(id));
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const info = stmts.deleteCategory.run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'No encontrado' });
  res.status(204).end();
});

export default router;
