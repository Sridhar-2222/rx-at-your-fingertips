-- Mega Pharmacy: separate schema for customer website + owner dashboard
-- Data isolated from Rx Fingertip. Users sign in with email OTP (no phone codes).

CREATE SCHEMA IF NOT EXISTS mega_pharmacy;

-- Users: customers + owners
CREATE TABLE mega_pharmacy.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('customer', 'owner', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Customers: profile data
CREATE TABLE mega_pharmacy.customers (
  id UUID PRIMARY KEY REFERENCES mega_pharmacy.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  age INT CHECK (age >= 0 AND age <= 120),
  allergies TEXT[] DEFAULT '{}',
  medical_conditions TEXT[] DEFAULT '{}',
  phone TEXT UNIQUE,
  address TEXT
);

-- Businesses: pharmacy profiles
CREATE TABLE mega_pharmacy.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES mega_pharmacy.users(id),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  location TEXT NOT NULL,
  delivery_zones TEXT[] DEFAULT '{}',
  logo TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Staff: business team members
CREATE TABLE mega_pharmacy.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES mega_pharmacy.businesses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES mega_pharmacy.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('manager', 'assistant')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(business_id, user_id)
);

-- Products: medicines in stock
CREATE TABLE mega_pharmacy.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES mega_pharmacy.businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  strength TEXT,
  form TEXT,
  quantity INT CHECK (quantity >= 0),
  unit_price INT NOT NULL CHECK (unit_price >= 0),
  stock_on_hand INT DEFAULT 0,
  expiry_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Inquiries: customer asks what medicine the shop has
CREATE TABLE mega_pharmacy.inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES mega_pharmacy.customers(id),
  business_id UUID NOT NULL REFERENCES mega_pharmacy.businesses(id),
  medicine_wanted TEXT NOT NULL,
  quantity INT CHECK (quantity > 0),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'responded', 'fulfilled', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Inquiry Responses: pharmacist replies with options
CREATE TABLE mega_pharmacy.inquiry_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id UUID NOT NULL REFERENCES mega_pharmacy.inquiries(id) ON DELETE CASCADE,
  product_id UUID REFERENCES mega_pharmacy.products(id),
  unit_price INT CHECK (unit_price >= 0),
  notes TEXT,
  responded_at TIMESTAMPTZ DEFAULT NOW()
);

-- Prescriptions: customer uploads proof + text
CREATE TABLE mega_pharmacy.prescriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES mega_pharmacy.customers(id),
  business_id UUID NOT NULL REFERENCES mega_pharmacy.businesses(id),
  photo_url TEXT,
  text_description TEXT,
  verified BOOLEAN DEFAULT FALSE,
  verified_by UUID REFERENCES mega_pharmacy.users(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Prescription Lines: each medicine on the prescription
CREATE TABLE mega_pharmacy.prescription_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id UUID NOT NULL REFERENCES mega_pharmacy.prescriptions(id) ON DELETE CASCADE,
  medicine_name TEXT NOT NULL,
  strength TEXT,
  quantity INT CHECK (quantity > 0),
  dose TEXT,
  duration TEXT,
  notes TEXT
);

-- Refills: auto-reminders for repeat medicines
CREATE TABLE mega_pharmacy.refills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES mega_pharmacy.customers(id),
  business_id UUID NOT NULL REFERENCES mega_pharmacy.businesses(id),
  medicine_name TEXT NOT NULL,
  next_refill_date DATE NOT NULL,
  repeat_days INT CHECK (repeat_days > 0),
  reminder_sent BOOLEAN DEFAULT FALSE,
  reminder_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Orders: customer places order
CREATE TABLE mega_pharmacy.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES mega_pharmacy.customers(id),
  business_id UUID NOT NULL REFERENCES mega_pharmacy.businesses(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'cancelled')),
  total_amount_paise INT CHECK (total_amount_paise >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Order Lines: medicines in this order
CREATE TABLE mega_pharmacy.order_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES mega_pharmacy.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES mega_pharmacy.products(id),
  medicine_name TEXT NOT NULL,
  quantity INT CHECK (quantity > 0),
  unit_price_paise INT CHECK (unit_price_paise >= 0),
  line_total_paise INT CHECK (line_total_paise >= 0)
);

-- Deliveries: order tracking
CREATE TABLE mega_pharmacy.deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES mega_pharmacy.orders(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES mega_pharmacy.businesses(id),
  estimated_arrival DATE,
  actual_arrival DATE,
  tracking_link TEXT,
  tracking_status TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Feedback: customer ratings + reviews
CREATE TABLE mega_pharmacy.feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES mega_pharmacy.customers(id),
  business_id UUID NOT NULL REFERENCES mega_pharmacy.businesses(id),
  order_id UUID REFERENCES mega_pharmacy.orders(id),
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Daily Analytics
CREATE TABLE mega_pharmacy.analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES mega_pharmacy.businesses(id),
  date DATE NOT NULL,
  revenue_paise INT DEFAULT 0,
  orders_count INT DEFAULT 0,
  repeat_customers_count INT DEFAULT 0,
  new_customers_count INT DEFAULT 0,
  top_medicines JSONB DEFAULT '[]',
  UNIQUE(business_id, date)
);

-- RLS ENABLE
ALTER TABLE mega_pharmacy.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE mega_pharmacy.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE mega_pharmacy.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE mega_pharmacy.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE mega_pharmacy.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE mega_pharmacy.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE mega_pharmacy.inquiry_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE mega_pharmacy.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE mega_pharmacy.prescription_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE mega_pharmacy.refills ENABLE ROW LEVEL SECURITY;
ALTER TABLE mega_pharmacy.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE mega_pharmacy.order_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE mega_pharmacy.deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE mega_pharmacy.feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE mega_pharmacy.analytics ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Customers see only their own records
CREATE POLICY "customers_see_own_profile" ON mega_pharmacy.customers
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "customers_edit_own_profile" ON mega_pharmacy.customers
  FOR UPDATE USING (auth.uid() = id);

-- Owners see their business data
CREATE POLICY "owners_see_own_business" ON mega_pharmacy.businesses
  FOR SELECT USING (
    owner_id = auth.uid() OR
    EXISTS (SELECT 1 FROM mega_pharmacy.staff WHERE business_id = mega_pharmacy.businesses.id AND user_id = auth.uid())
  );

CREATE POLICY "staff_see_inquiries" ON mega_pharmacy.inquiries
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM mega_pharmacy.staff
      WHERE business_id = mega_pharmacy.inquiries.business_id
      AND user_id = auth.uid()
    ) OR
    customer_id = auth.uid()
  );

CREATE POLICY "customers_see_own_orders" ON mega_pharmacy.orders
  FOR SELECT USING (customer_id = auth.uid());

CREATE POLICY "customers_see_own_prescriptions" ON mega_pharmacy.prescriptions
  FOR SELECT USING (customer_id = auth.uid());

-- Indexes for performance
CREATE INDEX idx_inquiries_business ON mega_pharmacy.inquiries(business_id);
CREATE INDEX idx_inquiries_customer ON mega_pharmacy.inquiries(customer_id);
CREATE INDEX idx_inquiries_status ON mega_pharmacy.inquiries(status);
CREATE INDEX idx_orders_customer ON mega_pharmacy.orders(customer_id);
CREATE INDEX idx_orders_business ON mega_pharmacy.orders(business_id);
CREATE INDEX idx_prescriptions_customer ON mega_pharmacy.prescriptions(customer_id);
CREATE INDEX idx_analytics_business_date ON mega_pharmacy.analytics(business_id, date);
