import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';
import bcrypt from 'bcryptjs';

const DEFAULT_DATA_DIR = path.join(process.cwd(), 'server', 'data');
const DB_PATH_ENV = process.env.DB_PATH;
let DB_PATH = DB_PATH_ENV || path.join(DEFAULT_DATA_DIR, 'pos.sqlite');
let DB_DIR = path.dirname(DB_PATH);
try {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
} catch (e) {
  // Fallback to default project path if not writable (e.g., /data without disk)
  console.warn(`[db] Cannot create directory ${DB_DIR} (${e?.code}). Falling back to default project path.`);
  DB_PATH = path.join(DEFAULT_DATA_DIR, 'pos.sqlite');
  DB_DIR = path.dirname(DB_PATH);
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
}

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize schema if not exists
const initSQL = `
create table if not exists products (
  id integer primary key autoincrement,
  name text not null,
  barcode text not null unique,
  category text not null,
  price real not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  created_at text not null default (datetime('now'))
);

create table if not exists sales (
  id integer primary key autoincrement,
  total real not null check (total >= 0),
  payment_method text not null check (payment_method in ('efectivo','tarjeta','transferencia')),
  amount_paid real not null default 0,
  change real not null default 0,
  customer_id integer references customers(id),
  invoice_type text not null default 'B' check (invoice_type in ('A','B','C')),
  net_amount real,
  vat_amount real,
  invoice_number text,
  pos_number text,
  created_at text not null default (datetime('now'))
);

create table if not exists sale_items (
  id integer primary key autoincrement,
  sale_id integer not null references sales(id) on delete cascade,
  product_id integer not null references products(id),
  quantity integer not null check (quantity > 0),
  unit_price real not null check (unit_price >= 0),
  line_total real not null
);

create index if not exists idx_products_barcode on products(barcode);
create index if not exists idx_sale_items_sale on sale_items(sale_id);
create index if not exists idx_sale_items_product on sale_items(product_id);

create table if not exists categories (
  id integer primary key autoincrement,
  name text not null unique
);

create table if not exists users (
  id integer primary key autoincrement,
  username text not null unique,
  password_hash text not null,
  role text not null check (role in ('admin','cashier')),
  created_at text not null default (datetime('now'))
);

create index if not exists idx_users_username on users(username);
`;

db.exec(initSQL);

// Ensure new columns exist on products (idempotent migrations)
try {
  const cols = db.prepare("PRAGMA table_info(products)").all();
  const names = new Set(cols.map(c => c.name));
  const alters = [];
  if (!names.has('purchase_price')) alters.push("alter table products add column purchase_price real not null default 0");
  if (!names.has('sale_price')) alters.push("alter table products add column sale_price real not null default 0");
  if (!names.has('image_url')) alters.push("alter table products add column image_url text");
  if (!names.has('category_id')) alters.push("alter table products add column category_id integer references categories(id)");
  if (!names.has('description')) alters.push("alter table products add column description text");
  for (const sql of alters) db.exec(sql);
  // Initialize sale_price from price if it was just added
  if (!names.has('sale_price')) {
    db.exec('update products set sale_price = price where sale_price = 0');
  }
} catch {}

// Ensure new columns on sales for customer/invoicing
try {
  const scols = db.prepare("PRAGMA table_info(sales)").all();
  const snames = new Set(scols.map(c => c.name));
  const alters = [];
  if (!snames.has('customer_id')) alters.push("alter table sales add column customer_id integer references customers(id)");
  if (!snames.has('invoice_type')) alters.push("alter table sales add column invoice_type text not null default 'B' check (invoice_type in ('A','B','C'))");
  if (!snames.has('net_amount')) alters.push("alter table sales add column net_amount real");
  if (!snames.has('vat_amount')) alters.push("alter table sales add column vat_amount real");
  if (!snames.has('invoice_number')) alters.push("alter table sales add column invoice_number text");
  if (!snames.has('pos_number')) alters.push("alter table sales add column pos_number text");
  for (const sql of alters) db.exec(sql);
} catch {}

// Ensure new user columns and sessions table
try {
  const ucols = db.prepare("PRAGMA table_info(users)").all();
  const unames = new Set(ucols.map(c => c.name));
  if (!unames.has('photo_url')) db.exec("alter table users add column photo_url text");
  if (!unames.has('hire_date')) db.exec("alter table users add column hire_date text");
  db.exec(`
    create table if not exists sessions (
      id integer primary key autoincrement,
      user_id integer not null references users(id),
      start_time text not null,
      end_time text,
      created_at text not null default (datetime('now'))
    );
    create index if not exists idx_sessions_user on sessions(user_id);
    create table if not exists settings (
      key text primary key,
      value text
    );
    create table if not exists customers (
      id integer primary key autoincrement,
      first_name text not null,
      last_name text not null,
      phone text not null unique,
      dni text,
      address text,
      created_at text not null default (datetime('now'))
    );
    create index if not exists idx_customers_phone on customers(phone);
  `);
} catch {}

// Convenience prepared statements
export const stmts = {
  // products
  listProducts: db.prepare('select * from products where name like ? or barcode like ? order by name'),
  listAllProducts: db.prepare('select * from products order by name'),
  getProductById: db.prepare('select * from products where id = ?'),
  insertProduct: db.prepare('insert into products (name, barcode, category, price, stock, purchase_price, sale_price, image_url, category_id, description) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'),
  updateProduct: (fields) => {
    const sets = [];
    const values = [];
    for (const [k, v] of Object.entries(fields)) {
      sets.push(`${k} = ?`);
      values.push(v);
    }
    const sql = `update products set ${sets.join(', ')} where id = ?`;
    return { stmt: db.prepare(sql), values };
  },
  deleteProduct: db.prepare('delete from products where id = ?'),

  // sales
  insertSale: db.prepare('insert into sales (total, payment_method, amount_paid, change, customer_id, invoice_type, net_amount, vat_amount, invoice_number, pos_number) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'),
  insertSaleItem: db.prepare('insert into sale_items (sale_id, product_id, quantity, unit_price, line_total) values (?, ?, ?, ?, ?)'),
  getStockForUpdate: db.prepare('select stock from products where id = ?'),
  updateStock: db.prepare('update products set stock = stock - ? where id = ?'),
  listSales: db.prepare(`
    select s.id, s.created_at, s.payment_method, s.total, s.amount_paid, s.change,
           s.invoice_type, s.customer_id, s.net_amount, s.vat_amount, s.invoice_number, s.pos_number,
           (select coalesce(sum(quantity),0) from sale_items si where si.sale_id = s.id) as items_count
    from sales s
    order by s.created_at desc
    limit ?
  `),
  getSaleById: db.prepare('select * from sales where id = ?'),
  listSaleItems: db.prepare('select * from sale_items where sale_id = ?'),
  // auth
  getUserByUsername: db.prepare('select * from users where username = ?'),
  // categories
  listCategories: db.prepare('select * from categories order by name'),
  getCategoryById: db.prepare('select * from categories where id = ?'),
  insertCategory: db.prepare('insert into categories (name) values (?)'),
  updateCategory: db.prepare('update categories set name = ? where id = ?'),
  deleteCategory: db.prepare('delete from categories where id = ?'),
  // sessions
  insertSession: db.prepare("insert into sessions (user_id, start_time) values (?, datetime('now'))"),
  getOpenSessionByUser: db.prepare('select * from sessions where user_id = ? and end_time is null order by start_time desc limit 1'),
  closeSession: db.prepare("update sessions set end_time = datetime('now') where id = ?"),
  // settings
  getSetting: db.prepare('select value from settings where key = ?'),
  setSetting: db.prepare('insert into settings (key, value) values (?, ?) on conflict(key) do update set value=excluded.value'),
  // customers
  getCustomerByPhone: db.prepare('select * from customers where phone = ?'),
  insertCustomer: db.prepare('insert into customers (first_name, last_name, phone, dni, address) values (?, ?, ?, ?, ?)'),
};

export default db;

// Optional seed on first run
try {
  const count = db.prepare('select count(*) as c from products').get().c;
  if (count === 0) {
    const seed = db.transaction(() => {
      const insert = db.prepare('insert into products (name, barcode, category, price, stock) values (?, ?, ?, ?, ?)');
      const rows = [
        ['Arroz 1kg', '7501234567890', 'Abarrotes', 2.50, 100],
        ['Frijoles 1kg', '7501234567891', 'Abarrotes', 3.20, 80],
        ['Aceite 1L', '7501234567892', 'Abarrotes', 4.50, 60],
        ['Leche 1L', '7501234567893', 'Lácteos', 1.80, 120],
        ['Pan Blanco', '7501234567894', 'Panadería', 1.50, 50],
        ['Huevos 12pz', '7501234567895', 'Lácteos', 3.00, 90],
        ['Azúcar 1kg', '7501234567896', 'Abarrotes', 1.90, 110],
        ['Café 500g', '7501234567897', 'Abarrotes', 8.50, 40],
        ['Pasta 500g', '7501234567898', 'Abarrotes', 1.20, 150],
        ['Atún Lata', '7501234567899', 'Enlatados', 2.80, 70],
        ['Jabón Líquido', '7501234567800', 'Limpieza', 3.50, 55],
        ['Papel Higiénico 4pz', '7501234567801', 'Higiene', 4.20, 65],
      ];
      for (const r of rows) insert.run(...r);
    });
    seed();
  }
} catch (e) {
  // ignore seed errors
}

// Seed default users if none
try {
  const ucount = db.prepare('select count(*) as c from users').get().c;
  if (ucount === 0) {
    const tx = db.transaction(() => {
      const ins = db.prepare('insert into users (username, password_hash, role) values (?, ?, ?)');
      ins.run('admin', bcrypt.hashSync('admin123', 10), 'admin');
      ins.run('cajero', bcrypt.hashSync('cajero123', 10), 'cashier');
    });
    tx();
  }
} catch (e) {
  // ignore
}

// Seed categories if empty using distinct product categories
try {
  const ccount = db.prepare('select count(*) as c from categories').get().c;
  if (ccount === 0) {
    const names = db.prepare('select distinct category from products').all().map(r => r.category);
    const tx = db.transaction(() => {
      const ins = db.prepare('insert into categories (name) values (?)');
      for (const n of names) ins.run(n);
    });
    tx();
  }
} catch (e) {
  // ignore
}
