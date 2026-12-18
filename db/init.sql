CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE diamonds (
  id           SERIAL PRIMARY KEY,
  stock_id     TEXT,
  shape        TEXT NOT NULL,
  carat        NUMERIC(5,2) NOT NULL,
  color        TEXT NOT NULL,
  clarity      TEXT NOT NULL,
  cut          TEXT,
  polish       TEXT,
  symmetry     TEXT,
  fluorescence TEXT,
  lab          TEXT,
  cert_no      TEXT,
  inscription  TEXT,
  price_inr    INTEGER NOT NULL,
  depth_pct    NUMERIC(5,2),
  table_pct    NUMERIC(5,2),
  length_mm    NUMERIC(6,2),
  width_mm     NUMERIC(6,2),
  depth_mm     NUMERIC(6,2),
  ratio        NUMERIC(5,2),
  availability TEXT NOT NULL DEFAULT 'available'
);

-- Sample data covering all filter dimensions
INSERT INTO diamonds
  (stock_id, shape, carat, color, clarity, cut, polish, symmetry, fluorescence, lab, cert_no, price_inr, depth_pct, table_pct, length_mm, width_mm, depth_mm, ratio, availability)
VALUES
  ('STK001', 'Round',    1.00, 'F', 'VS1',  'Excellent', 'Excellent', 'Excellent', 'None',   'GIA', 'GIA2345001', 320000, 61.5, 57.0, 6.42, 6.45, 3.96, 1.00, 'available'),
  ('STK002', 'Round',    0.70, 'G', 'VS2',  'Very Good', 'Very Good', 'Very Good', 'Faint',  'GIA', 'GIA2345002', 165000, 62.1, 58.0, 5.71, 5.74, 3.55, 1.00, 'available'),
  ('STK003', 'Oval',     1.50, 'H', 'VS2',  'Excellent', 'Excellent', 'Excellent', 'None',   'GIA', 'GIA2345003', 295000, 60.8, 56.0, 9.12, 6.08, 3.70, 1.50, 'available'),
  ('STK004', 'Oval',     1.52, 'E', 'VVS2', 'Excellent', 'Excellent', 'Excellent', 'None',   'GIA', 'GIA2345004', 510000, 61.2, 57.0, 9.18, 6.12, 3.74, 1.50, 'available'),
  ('STK005', 'Oval',     1.01, 'G', 'SI1',  'Very Good', 'Very Good', 'Good',      'Medium', 'IGI', 'IGI2345005', 180000, 62.5, 58.0, 7.85, 5.24, 3.28, 1.50, 'available'),
  ('STK006', 'Princess', 1.20, 'F', 'VS2',  'Excellent', 'Excellent', 'Excellent', 'None',   'GIA', 'GIA2345006', 260000, 70.2, 74.0, 5.42, 5.38, 3.79, 1.01, 'available'),
  ('STK007', 'Emerald',  2.00, 'I', 'VS1',  'Excellent', 'Excellent', 'Excellent', 'None',   'GIA', 'GIA2345007', 590000, 61.8, 60.0, 8.95, 6.62, 4.10, 1.35, 'available'),
  ('STK008', 'Cushion',  1.50, 'G', 'SI1',  'Very Good', 'Very Good', 'Very Good', 'Faint',  'IGI', 'IGI2345008', 275000, 63.0, 62.0, 6.98, 6.90, 4.37, 1.01, 'available'),
  ('STK009', 'Pear',     0.90, 'D', 'VVS1', 'Excellent', 'Excellent', 'Excellent', 'None',   'GIA', 'GIA2345009', 310000, 61.5, 57.0, 8.42, 5.28, 3.25, 1.60, 'available'),
  ('STK010', 'Round',    1.51, 'H', 'SI1',  'Good',      'Good',      'Good',      'Strong', 'IGI', 'IGI2345010', 390000, 63.5, 60.0, 7.28, 7.24, 4.61, 1.01, 'available'),
  ('STK011', 'Round',    2.01, 'D', 'IF',   'Excellent', 'Excellent', 'Excellent', 'None',   'GIA', 'GIA2345011', 980000, 61.2, 56.0, 8.12, 8.15, 4.97, 1.00, 'available'),
  ('STK012', 'Oval',     0.80, 'F', 'VVS1', 'Excellent', 'Excellent', 'Excellent', 'None',   'GIA', 'GIA2345012', 220000, 60.5, 55.0, 7.42, 4.95, 3.00, 1.50, 'available'),
  ('STK013', 'Cushion',  2.50, 'J', 'VS2',  'Very Good', 'Very Good', 'Very Good', 'Medium', 'IGI', 'IGI2345013', 450000, 64.0, 63.0, 8.10, 7.98, 5.18, 1.02, 'hold'),
  ('STK014', 'Pear',     1.25, 'G', 'VS1',  'Excellent', 'Excellent', 'Excellent', 'Faint',  'GIA', 'GIA2345014', 380000, 61.8, 57.0, 9.85, 6.16, 3.81, 1.60, 'available'),
  ('STK015', 'Marquise', 1.10, 'E', 'VVS2', 'Very Good', 'Excellent', 'Very Good', 'None',   'GIA', 'GIA2345015', 340000, 60.2, 56.0,11.20, 5.60, 3.37, 2.00, 'available'),
  ('STK016', 'Radiant',  1.75, 'H', 'VS1',  'Very Good', 'Very Good', 'Very Good', 'None',   'IGI', 'IGI2345016', 420000, 62.5, 68.0, 7.82, 7.10, 4.44, 1.10, 'available'),
  ('STK017', 'Asscher',  1.30, 'F', 'VS2',  'Excellent', 'Excellent', 'Excellent', 'None',   'GIA', 'GIA2345017', 360000, 68.5, 65.0, 5.82, 5.78, 3.98, 1.01, 'available'),
  ('STK018', 'Heart',    0.75, 'G', 'SI1',  'Good',      'Good',      'Good',      'Faint',  'IGI', 'IGI2345018', 140000, 62.0, 60.0, 5.68, 5.72, 3.54, 0.99, 'available'),
  ('STK019', 'Round',    0.50, 'D', 'VVS2', 'Excellent', 'Excellent', 'Excellent', 'None',   'GIA', 'GIA2345019',  95000, 61.0, 56.0, 5.10, 5.12, 3.12, 1.00, 'available'),
  ('STK020', 'Oval',     3.02, 'I', 'SI2',  'Very Good', 'Very Good', 'Very Good', 'Strong', 'IGI', 'IGI2345020', 720000, 63.8, 59.0,11.45, 7.63, 4.87, 1.50, 'available');
