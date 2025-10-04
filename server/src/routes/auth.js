import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { stmts, db } from '../lib/db.js';

const router = express.Router();

const LoginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

function signToken(user) {
  const payload = { sub: user.id, username: user.username, role: user.role };
  const secret = process.env.JWT_SECRET || 'dev_secret_change_me';
  return jwt.sign(payload, secret, { expiresIn: '8h' });
}

export function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'No token' });
    const secret = process.env.JWT_SECRET || 'dev_secret_change_me';
    const payload = jwt.verify(token, secret);
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// POST /api/auth/login
router.post('/login', (req, res, next) => {
  try {
    const { username, password } = LoginSchema.parse(req.body);
    const user = stmts.getUserByUsername.get(username);
    if (!user) return res.status(401).json({ error: 'Credenciales inválidas' });
    const ok = bcrypt.compareSync(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Credenciales inválidas' });
    // Start session if none open
    const open = stmts.getOpenSessionByUser.get(user.id);
    if (!open) stmts.insertSession.run(user.id);
    const token = signToken(user);
    res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
  } catch (err) {
    next(err);
  }
});
// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

function hoursBetween(isoStart, isoEnd) {
  const a = new Date(isoStart).getTime();
  const b = new Date(isoEnd).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return (b - a) / (1000 * 60 * 60);
}

// POST /api/auth/logout (guarded by 8h shift)
router.post('/logout', authMiddleware, (req, res) => {
  const userId = req.user?.sub;
  const open = stmts.getOpenSessionByUser.get(userId);
  if (!open) return res.status(400).json({ error: 'No hay sesión abierta' });
  const nowIso = new Date().toISOString();
  const hours = hoursBetween(open.start_time, nowIso);
  if (hours < 8) {
    const remaining = Math.max(0, 8 - hours);
    return res.status(403).json({ error: 'Sesión menor a 8 horas', remainingHours: Number(remaining.toFixed(2)) });
  }
  stmts.closeSession.run(open.id);
  return res.json({ ok: true });
});

// GET /api/auth/session - info about current open session
router.get('/session', authMiddleware, (req, res) => {
  const userId = req.user?.sub;
  const open = stmts.getOpenSessionByUser.get(userId);
  if (!open) return res.json({ open: false });
  const nowIso = new Date().toISOString();
  const hours = hoursBetween(open.start_time, nowIso);
  const remaining = Math.max(0, 8 - hours);
  res.json({ open: true, start_time: open.start_time, hoursElapsed: Number(hours.toFixed(2)), hoursRemaining: Number(remaining.toFixed(2)), canLogout: remaining <= 0 });
});

export default router;
