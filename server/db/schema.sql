-- Tables
create table if not exists products (
  id bigserial primary key,
  name text not null,
  barcode text unique not null,
  category text not null,
  price numeric(12,2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  created_at timestamptz not null default now()
);

create table if not exists sales (
  id bigserial primary key,
  total numeric(14,2) not null check (total >= 0),
  payment_method text not null check (payment_method in ('efectivo','tarjeta','transferencia')),
  amount_paid numeric(14,2) not null default 0,
  change numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists sale_items (
  id bigserial primary key,
  sale_id bigint not null references sales(id) on delete cascade,
  product_id bigint not null references products(id),
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  line_total numeric(14,2) generated always as (quantity * unit_price) stored
);

create index if not exists idx_products_barcode on products(barcode);
create index if not exists idx_sale_items_sale on sale_items(sale_id);
create index if not exists idx_sale_items_product on sale_items(product_id);

-- View for listing sales quickly
create or replace view sales_view as
select s.id,
       s.created_at,
       s.payment_method,
       s.total,
       s.amount_paid,
       s."change",
       (select coalesce(sum(si.quantity),0) from sale_items si where si.sale_id = s.id) as items_count
from sales s
order by s.created_at desc;

-- Function to create a sale transactionally
create or replace function create_sale(
  p_payment_method text,
  p_amount_paid numeric,
  p_items jsonb
) returns jsonb
language plpgsql
as $$
declare
  v_total numeric(14,2) := 0;
  v_change numeric(14,2) := 0;
  v_sale_id bigint;
  v_item jsonb;
  v_product_id bigint;
  v_qty integer;
  v_price numeric(12,2);
  v_stock integer;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Items inválidos';
  end if;

  -- Calculate total and validate products
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item ->> 'product_id')::bigint;
    v_qty := (v_item ->> 'quantity')::int;
    v_price := (v_item ->> 'unit_price')::numeric;

    if v_product_id is null or v_qty is null or v_price is null then
      raise exception 'Item inválido: %', v_item;
    end if;

    select stock into v_stock from products where id = v_product_id for update;
    if not found then
      raise exception 'Producto % no existe', v_product_id;
    end if;
    if v_stock < v_qty then
      raise exception 'Stock insuficiente para producto % (stock %, requerido %)', v_product_id, v_stock, v_qty;
    end if;

    v_total := v_total + (v_qty * v_price);
  end loop;

  v_change := greatest(coalesce(p_amount_paid,0) - v_total, 0);

  -- Create sale header
  insert into sales(total, payment_method, amount_paid, "change")
  values (v_total, p_payment_method, coalesce(p_amount_paid,0), v_change)
  returning id into v_sale_id;

  -- Insert items and update stock
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item ->> 'product_id')::bigint;
    v_qty := (v_item ->> 'quantity')::int;
    v_price := (v_item ->> 'unit_price')::numeric;

    insert into sale_items(sale_id, product_id, quantity, unit_price)
    values (v_sale_id, v_product_id, v_qty, v_price);

    update products
      set stock = stock - v_qty
      where id = v_product_id;
  end loop;

  return jsonb_build_object(
    'id', v_sale_id,
    'total', v_total,
    'payment_method', p_payment_method,
    'amount_paid', coalesce(p_amount_paid,0),
    'change', v_change
  );
end;
$$;
