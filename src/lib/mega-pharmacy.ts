// Mega Pharmacy types and utilities
// Customer website + owner dashboard for pharmacy chains

export type MegaUserRole = 'customer' | 'owner' | 'admin';
export type MegaStaffRole = 'manager' | 'assistant';
export type MegaInquiryStatus = 'new' | 'responded' | 'fulfilled' | 'cancelled';
export type MegaOrderStatus = 'pending' | 'confirmed' | 'packed' | 'out_for_delivery' | 'delivered' | 'cancelled';

export interface MegaUser {
  id: string;
  email: string;
  role: MegaUserRole;
  created_at: string;
  updated_at: string;
}

export interface MegaCustomer extends MegaUser {
  role: 'customer';
  name: string;
  age?: number;
  allergies?: string[];
  medical_conditions?: string[];
  phone?: string;
  address?: string;
}

export interface MegaOwner extends MegaUser {
  role: 'owner' | 'admin';
  businesses?: MegaBusiness[];
}

export interface MegaBusiness {
  id: string;
  owner_id: string;
  name: string;
  phone: string;
  location: string;
  delivery_zones?: string[];
  logo?: string;
  created_at: string;
  updated_at: string;
}

export interface MegaStaff {
  id: string;
  business_id: string;
  user_id: string;
  role: MegaStaffRole;
  created_at: string;
}

export interface MegaProduct {
  id: string;
  business_id: string;
  name: string;
  strength?: string;
  form?: string;
  quantity: number;
  unit_price: number;
  stock_on_hand: number;
  expiry_date?: string;
  created_at: string;
  updated_at: string;
}

export interface MegaInquiry {
  id: string;
  customer_id: string;
  business_id: string;
  medicine_wanted: string;
  quantity: number;
  status: MegaInquiryStatus;
  created_at: string;
  updated_at: string;
}

export interface MegaInquiryResponse {
  id: string;
  inquiry_id: string;
  product_id?: string;
  unit_price?: number;
  notes?: string;
  responded_at: string;
}

export interface MegaPrescription {
  id: string;
  customer_id: string;
  business_id: string;
  photo_url?: string;
  text_description?: string;
  verified: boolean;
  verified_by?: string;
  verified_at?: string;
  created_at: string;
  lines?: MegaPrescriptionLine[];
}

export interface MegaPrescriptionLine {
  id: string;
  prescription_id: string;
  medicine_name: string;
  strength?: string;
  quantity: number;
  dose?: string;
  duration?: string;
  notes?: string;
}

export interface MegaRefill {
  id: string;
  customer_id: string;
  business_id: string;
  medicine_name: string;
  next_refill_date: string;
  repeat_days: number;
  reminder_sent: boolean;
  reminder_sent_at?: string;
  created_at: string;
}

export interface MegaOrder {
  id: string;
  customer_id: string;
  business_id: string;
  status: MegaOrderStatus;
  total_amount_paise: number;
  created_at: string;
  updated_at: string;
  lines?: MegaOrderLine[];
}

export interface MegaOrderLine {
  id: string;
  order_id: string;
  product_id?: string;
  medicine_name: string;
  quantity: number;
  unit_price_paise: number;
  line_total_paise: number;
}

export interface MegaDelivery {
  id: string;
  order_id: string;
  business_id: string;
  estimated_arrival?: string;
  actual_arrival?: string;
  tracking_link?: string;
  tracking_status?: string;
  created_at: string;
  updated_at: string;
}

export interface MegaFeedback {
  id: string;
  customer_id: string;
  business_id: string;
  order_id?: string;
  rating: number;
  comment?: string;
  created_at: string;
}

export interface MegaAnalytics {
  id: string;
  business_id: string;
  date: string;
  revenue_paise: number;
  orders_count: number;
  repeat_customers_count: number;
  new_customers_count: number;
  top_medicines: Array<{ name: string; count: number; revenue: number }>;
}

// Validation helpers
export function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validPhone(phone: string): boolean {
  return /^[0-9+ \-]{10,}$/.test(phone);
}

export function validRating(rating: number): boolean {
  return rating >= 1 && rating <= 5 && Number.isInteger(rating);
}

// Content
export const megaPharmacyUi = {
  en: {
    app_name: 'Mega Pharmacy',
    sign_up: 'Sign up',
    sign_in: 'Sign in',
    email: 'Email',
    otp: 'Enter 6-digit code',
    name: 'Name',
    age: 'Age',
    phone: 'Phone',
    address: 'Address',
    allergies: 'Allergies',
    medical_conditions: 'Medical conditions',

    medicine_search: 'Search medicines',
    medicine_name: 'Medicine name',
    strength: 'Strength',
    form: 'Form (tablet, syrup, etc.)',
    quantity: 'Quantity',

    ask_pharmacy: 'Ask pharmacy',
    upload_prescription: 'Upload prescription',
    my_medicines: 'My medicines',
    refill_reminders: 'Refill reminders',
    track_order: 'Track order',
    feedback: 'Feedback',

    owner_dashboard: 'Dashboard',
    customers: 'Customers',
    inquiries: 'Inquiries',
    prescriptions: 'Prescriptions',
    orders: 'Orders',
    analytics: 'Analytics',
    settings: 'Settings',

    status_new: 'New',
    status_responded: 'Responded',
    status_fulfilled: 'Fulfilled',
    status_cancelled: 'Cancelled',

    error_invalid_email: 'Invalid email',
    error_invalid_phone: 'Invalid phone number',
    error_invalid_rating: 'Rating must be 1-5',
    success_saved: 'Saved',
  },
  te: {
    app_name: 'మెగా ఫార్మసీ',
    sign_up: 'సైన్ అప్',
    sign_in: 'సైన్ ఇన్',
    email: 'ఇమెయిల్',
    otp: '6 అంకెల కోడ్ నమోదు చేయండి',
    name: 'పేరు',
    age: 'వయస్సు',
    phone: 'ఫోన్',
    address: 'చిరునామా',
    allergies: 'యాలర్జీలు',
    medical_conditions: 'వైద్య పరిస్థితులు',

    medicine_search: 'ఔషధాలు వెతకండి',
    medicine_name: 'ఔషధ పేరు',
    strength: 'బలం',
    form: 'రూపం (టాబ్లెట్, సిరప్, మొదలైనవి)',
    quantity: 'పరిమాణం',

    ask_pharmacy: 'ఫార్మసీకి అడగండి',
    upload_prescription: 'ప్రిస్క్రిప్షన్ అప్‌లోడ్ చేయండి',
    my_medicines: 'నా ఔషధాలు',
    refill_reminders: 'రీఫిల్ రిమైండర్‌లు',
    track_order: 'ఆర్డర్‌ను ట్రాక్ చేయండి',
    feedback: 'ప్రతిస్పందన',

    owner_dashboard: 'డ్యాష్‌బోర్డ్',
    customers: 'గ్రాహకులు',
    inquiries: 'విచారణలు',
    prescriptions: 'ప్రిస్క్రిప్షన్‌లు',
    orders: 'ఆర్డర్‌లు',
    analytics: 'విశ్లేషణ',
    settings: 'సెట్టింగ్‌లు',

    status_new: 'కొత్త',
    status_responded: 'ప్రతిస్పందించారు',
    status_fulfilled: 'పూర్తి చేయబడినవి',
    status_cancelled: 'రద్దు చేయబడినవి',

    error_invalid_email: 'చెల్లని ఇమెయిల్',
    error_invalid_phone: 'చెల్లని ఫోన్ నంబర్',
    error_invalid_rating: 'రేటింగ్ 1-5 ఉండాలి',
    success_saved: 'సేవ్ చేయబడింది',
  },
};

export type MegaUiLang = keyof typeof megaPharmacyUi;

export function megaUi(lang: MegaUiLang, key: string): string {
  const ui = megaPharmacyUi[lang] as any;
  return ui?.[key] || key;
}
