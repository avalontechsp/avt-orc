/*
# Cash Flow Management for Accounting

1. Tables:
- `cash_entries`: Track income and expenses with categories, payment methods, and tax-related flags

2. Categories include:
- Income: services, products, other_income
- Expenses: taxes, tributes, accounting_fees, operational, other_expenses

3. Payment methods: pix, card_paypal, ted

4. Indexes on date and category for efficient filtering
*/

CREATE TYPE cash_entry_type AS ENUM ('income', 'expense');

CREATE TYPE cash_category AS ENUM (
  -- Income categories
  'services',
  'products',
  'other_income',
  -- Expense categories
  'taxes',
  'tributes',
  'iss',
  'icms',
  'pis_cofins',
  'irpj',
  'csll',
  'accounting_fees',
  'operational',
  'payroll',
  'rent',
  'utilities',
  'other_expenses'
);

CREATE TYPE payment_method AS ENUM ('pix', 'card_paypal', 'ted', 'cash', 'boleto');

CREATE TABLE IF NOT EXISTS cash_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type cash_entry_type NOT NULL,
  category cash_category NOT NULL,
  description text NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  payment_method payment_method NOT NULL,
  entry_date date NOT NULL DEFAULT CURRENT_DATE,
  reference_month date NOT NULL DEFAULT CURRENT_DATE,
  document_number text DEFAULT '',
  notes text DEFAULT '',
  is_tax_deductible boolean DEFAULT false,
  client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
  service_order_id uuid REFERENCES service_orders(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE cash_entries ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_cash_entries_date ON cash_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_cash_entries_reference_month ON cash_entries(reference_month);
CREATE INDEX IF NOT EXISTS idx_cash_entries_category ON cash_entries(category);
CREATE INDEX IF NOT EXISTS idx_cash_entries_type ON cash_entries(type);
CREATE INDEX IF NOT EXISTS idx_cash_entries_client_id ON cash_entries(client_id);
CREATE INDEX IF NOT EXISTS idx_cash_entries_service_order_id ON cash_entries(service_order_id);

DROP POLICY IF EXISTS "anon_select_cash_entries" ON cash_entries;
CREATE POLICY "anon_select_cash_entries" ON cash_entries FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_cash_entries" ON cash_entries;
CREATE POLICY "anon_insert_cash_entries" ON cash_entries FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_cash_entries" ON cash_entries;
CREATE POLICY "anon_update_cash_entries" ON cash_entries FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_cash_entries" ON cash_entries;
CREATE POLICY "anon_delete_cash_entries" ON cash_entries FOR DELETE TO anon, authenticated USING (true);

DROP TRIGGER IF EXISTS trg_cash_entries_updated_at ON cash_entries;
CREATE TRIGGER trg_cash_entries_updated_at BEFORE UPDATE ON cash_entries FOR EACH ROW EXECUTE FUNCTION update_updated_at();