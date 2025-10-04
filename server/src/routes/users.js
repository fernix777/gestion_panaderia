import express from 'express';
import { z } from 'zod';
import { db, stmts } from '../lib/db.js';
import { authMiddleware } from './auth.js';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';

const router = express.Router();

const CreateUser = z.object({ username: z.string().min(1), password: z.string().min(6), role: z.enum(['admin','cashier']), hire_date: z.string().optional() });
const UpdateUser = z.object({ username: z.string().min(1).optional(), password: z.string().min(6).optional(), role: z.enum(['admin','cashier']).optional(), hire_date: z.string().optional() });

// multer for user photos
const UPLOADS_DIR = path.join(process.cwd(), 'server', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    cb(null, base + ext);
  }
});
const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const ok = ['.png', '.jpg', '.jpeg', '.webp'].includes(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('Formato no permitido'), ok);
  },
  limits: { fileSize: 3 * 1024 * 1024 },
});

// All routes require admin
router.use(authMiddleware, (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  next();
});

router.get('/', (_req, res) => {
  const rows = db.prepare('select id, username, role, created_at, photo_url, hire_date from users order by username').all();
  res.json(rows);
});

router.post('/', upload.single('photo'), (req, res, next) => {
  try {
    const { username, password, role, hire_date } = CreateUser.parse(req.body);
    const hash = bcrypt.hashSync(password, 10);
    const photo_url = req.file ? `/uploads/${req.file.filename}` : null;
    const info = db.prepare('insert into users (username, password_hash, role, photo_url, hire_date) values (?, ?, ?, ?, ?)').run(username, hash, role, photo_url, hire_date || null);
    const row = db.prepare('select id, username, role, created_at, photo_url, hire_date from users where id = ?').get(info.lastInsertRowid);
    res.status(201).json(row);
  } catch (err) {
    if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ error: 'Usuario ya existe' });
    next(err);
  }
});

router.patch('/:id', upload.single('photo'), (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const body = UpdateUser.parse(req.body);
    const fields = [];
    const values = [];
    if (body.username) { fields.push('username = ?'); values.push(body.username); }
    if (body.role) { fields.push('role = ?'); values.push(body.role); }
    if (body.password) { fields.push('password_hash = ?'); values.push(bcrypt.hashSync(body.password, 10)); }
    if (body.hire_date !== undefined) { fields.push('hire_date = ?'); values.push(body.hire_date || null); }
    if (req.file) { fields.push('photo_url = ?'); values.push(`/uploads/${req.file.filename}`); }
    if (fields.length === 0) return res.json(db.prepare('select id, username, role, created_at from users where id = ?').get(id));
    const sql = `update users set ${fields.join(', ')} where id = ?`;
    const info = db.prepare(sql).run(...values, id);
    if (info.changes === 0) return res.status(404).json({ error: 'No encontrado' });
    const row = db.prepare('select id, username, role, created_at, photo_url, hire_date from users where id = ?').get(id);
    res.json(row);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const info = db.prepare('delete from users where id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'No encontrado' });
  res.status(204).end();
});

export default router;
