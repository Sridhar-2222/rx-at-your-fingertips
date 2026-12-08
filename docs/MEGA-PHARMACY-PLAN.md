# Mega Pharmacy Implementation Plan

## Overview
Separate mobile-first customer website + owner dashboard for a pharmacy chain. Data isolated from Rx Fingertip. Integrates with Bharose backend via API for inventory, orders, delivery.

## Architecture
- **Frontend**: React/TypeScript, mobile-first (90% of users on phones)
- **Backend**: SvelteKit routes (same as Bharose), Supabase database with separate schema `mega_pharmacy`
- **Auth**: Email OTP (same as Bharose), no phone/pilot codes
- **Data**: Users (customers + owners), businesses (pharmacy profiles), products, orders, prescriptions, refills, analytics
- **Deployment**: Same Lovable project, separate routes under `/mega`, separate home-screen app manifest

## Phase 1: Database Schema & Core API (This Sprint)

### Tables
```
Users: id, email, role (customer|owner|admin), created_at
  Customers: user_id, name, age, allergies, medical_conditions
  Owners: user_id, business_id, can_manage_staff (bool)

Businesses: id, owner_id, name, location, phone, delivery_zones, logo
  Staff: id, business_id, email, role (manager|assistant)

Products: id, business_id, name, strength, form, quantity, unit_price, stock_on_hand, expiry_date
  Medicine Product: drug_id, composition, contraindications, side_effects

Inquiries: id, customer_id, business_id, medicine_wanted, quantity, status (new|responded|fulfilled), created_at
  Inquiry Responses: id, inquiry_id, medicine_id (what we can offer), unit_price

Prescriptions: id, customer_id, business_id, photo_url, text_description, verified (bool), created_at
  Prescription Lines: prescription_id, medicine_id, qty, dose, duration

Refills: id, customer_id, business_id, medicine_id, next_refill_date, repeat_days, reminder_sent (bool)

Orders: id, customer_id, business_id, status (pending|packed|out_for_delivery|delivered), created_at
  Order Lines: id, order_id, medicine_id, qty, unit_price

Deliveries: id, order_id, business_id, estimated_arrival, actual_arrival, tracking_link

Feedback: id, customer_id, business_id, rating (1-5), comment, created_at

Analytics: id, business_id, date, revenue, orders_count, repeat_customers_count, top_medicines (json)
```

### RLS Policies
- Customers see only their own records
- Staff see their business's records
- Owners see their business + staff records
- Admin (platform owner) sees all

### API Routes
- POST `/api/mega/signup` - email OTP signup (customers + owners)
- POST `/api/mega/inquiries` - create medicine inquiry
- POST `/api/mega/prescriptions` - upload prescription photo + text
- POST `/api/mega/orders` - place order (requires refill or prescription consent)
- POST `/api/mega/deliveries/track` - get order tracking
- POST `/api/mega/feedback` - rate pharmacy + comment
- GET `/api/mega/owner/dashboard` - analytics + pending tasks
- GET `/api/mega/owner/customers` - list with segments
- GET `/api/mega/owner/prescriptions` - list new uploads
- POST `/api/mega/owner/prescriptions/verify` - confirm medicine + qty

## Phase 2: Customer Website (~4 days)
- Home: featured medicines, search, quick reorder
- Medicine search: by name/strength, filters by shop
- Prescription upload: photo + text, proof of purchase
- Refill reminders: auto-notify when medicine expires
- Delivery tracking: order status, map, ETA
- My medicines: saved prescriptions, dose history
- Feedback & reviews: ratings, comments, suggestions

## Phase 3: Owner Dashboard (~3 days)
- Customers: list, search, segments, communication
- Inquiries: medicines asked for, response tracking
- Prescriptions: new uploads, verification, fulfillment
- Orders: pending, delivery, returns
- Analytics: sales by medicine, customer LTV, retention, trends
- Settings: inventory sync, delivery zones, messaging templates

## Phase 4: Integration & Launch (~2 days)
- Bharose API integration (inventory, orders)
- Testing: sign-up, inquiry, prescription, order, delivery, analytics
- Deployment: Lovable build + publish
- Home-screen app manifest

---

## Known Assumptions
1. Customers + owners sign in with email OTP (no SMS)
2. Prescriptions are photos + optional text; verification by pharmacist
3. No real-time chat (use WhatsApp for inquiries)
4. Delivery tracking via third-party link (not live tracking)
5. Analytics refresh daily (not real-time)
6. Payment outside the app (cash/UPI direct)

## Not in Scope (Future)
- Multi-language (Phase 2+)
- Lab tests ordering
- Doctor consultations
- Telemedicine
- Supply chain management
