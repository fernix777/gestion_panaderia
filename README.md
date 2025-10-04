# POS Supermercado (Frontend + Backend)

Monorepo con:
- Frontend (Vite + React) en la raíz (`src/`, `index.html`)
- Backend (Express + SQLite) en `server/`

## Requisitos
- Node.js 18+
- Git

## Variables de entorno

Frontend (Vercel):
- `VITE_API_URL` → URL pública del backend. Ej: `https://your-backend.onrender.com`

Backend (Render):
- `CORS_ORIGIN` → URL del frontend. Ej: `https://your-frontend.vercel.app`
- `DB_PATH` → ruta del archivo SQLite (usar volumen). Ej: `/data/pos.sqlite`
- `UPLOADS_DIR` → ruta de imágenes persistentes. Ej: `/data/uploads`
- `PORT` → opcional (Render asigna uno interno)
- `JWT_SECRET` → si tu app lo usa

Ejemplos:
- `ENV_EXAMPLE_ROOT.txt`
- `server/ENV_EXAMPLE_SERVER.txt`

## Desarrollo local

1. Instalar dependencias del backend:
```bash
cd server
npm install
npm run start
```
Backend por defecto en `http://localhost:5174`.

2. Instalar dependencias del frontend (desde raíz):
```bash
npm install
npm run dev
```
Frontend por defecto en `http://localhost:5173`.

3. Crear `.env` en raíz con:
```
VITE_API_URL=http://localhost:5174
```

## Deploy

### Backend en Render
- Crear servicio Web apuntando a `server/`.
- Build command: `npm install`
- Start command: `node src/app.js`
- Node 18+
- Agregar Disco (volumen) y mapear `/data`.
- Variables:
  - `CORS_ORIGIN=https://TU-FRONT.vercel.app`
  - `DB_PATH=/data/pos.sqlite`
  - `UPLOADS_DIR=/data/uploads`
  - `PORT=10000` (opcional)

### Frontend en Vercel
- Importar repo.
- Framework preset: Vite.
- Build: `npm run build`
- Output: `dist`
- Variables:
  - `VITE_API_URL=https://TU-BACK.onrender.com`

## Funcionalidades clave
- Clientes y Facturación A/B/C (A con Neto + IVA 21%).
- Impresión térmica 80mm, encabezado/pie configurables.
- Numeración por tipo y punto de venta.
- Registro de ventas y reimpresión.
- Recargo configurable para tarjeta/transferencia.

## Rutas útiles
- Backend health: `GET /health`
- Productos: `GET /api/products`
- Ventas: `POST /api/sales` y `GET /api/sales/:id/details`
- Ajustes: `GET/PATCH /api/settings`

## Notas
- Las imágenes se sirven desde `/uploads/...` en el backend.
- Asegúrate que `VITE_API_URL` apunte al backend correcto.
