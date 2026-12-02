CREATE TABLE IF NOT EXISTS products (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  price_cents integer NOT NULL CHECK (price_cents > 0),
  stock integer NOT NULL CHECK (stock >= 0)
);

CREATE TABLE IF NOT EXISTS sales (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id integer NOT NULL REFERENCES products(id),
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 20),
  total_cents integer NOT NULL CHECK (total_cents > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO products (name, price_cents, stock)
SELECT v.name, v.price_cents, v.stock FROM (VALUES
  ('Cuaderno de muestra', 2500, 30),
  ('Bolígrafo de muestra', 700, 50),
  ('Mochila de muestra', 12000, 10)
) AS v(name, price_cents, stock)
WHERE NOT EXISTS (SELECT 1 FROM products);
