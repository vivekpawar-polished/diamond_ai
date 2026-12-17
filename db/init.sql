CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE diamonds (
  id        SERIAL PRIMARY KEY,
  shape     TEXT NOT NULL,
  carat     NUMERIC(4,2) NOT NULL,
  color     TEXT NOT NULL,
  clarity   TEXT NOT NULL,
  price_inr INTEGER NOT NULL
);

-- Sample data for practice only
INSERT INTO diamonds (shape, carat, color, clarity, price_inr) VALUES
  ('round', 1.00, 'F', 'VS1', 320000),
  ('round', 0.70, 'G', 'VS2', 165000),
  ('oval',  1.50, 'H', 'VS2', 295000),
  ('oval',  1.52, 'E', 'VVS2', 510000),
  ('oval',  1.01, 'G', 'SI1', 180000),
  ('princess', 1.20, 'F', 'VS2', 260000),
  ('emerald',  2.00, 'I', 'VS1', 590000),
  ('cushion',  1.50, 'G', 'SI1', 275000),
  ('pear',     0.90, 'D', 'VVS1', 310000),
  ('round',    1.51, 'H', 'SI1', 390000);
