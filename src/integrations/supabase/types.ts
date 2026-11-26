export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          business_id: string | null
          created_at: string
          details: Json
          entity_id: string | null
          entity_type: string
          id: number
        }
        Insert: {
          action: string
          actor_id?: string | null
          business_id?: string | null
          created_at?: string
          details?: Json
          entity_id?: string | null
          entity_type: string
          id?: never
        }
        Update: {
          action?: string
          actor_id?: string | null
          business_id?: string | null
          created_at?: string
          details?: Json
          entity_id?: string | null
          entity_type?: string
          id?: never
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      bills: {
        Row: {
          bill_number: string
          chemist_id: string
          distributor_id: string
          file_path: string | null
          grand_total: number
          id: string
          issued_at: string
          issued_by: string
          order_id: string
          subtotal: number
          tax_total: number
        }
        Insert: {
          bill_number: string
          chemist_id: string
          distributor_id: string
          file_path?: string | null
          grand_total: number
          id?: string
          issued_at?: string
          issued_by: string
          order_id: string
          subtotal: number
          tax_total: number
        }
        Update: {
          bill_number?: string
          chemist_id?: string
          distributor_id?: string
          file_path?: string | null
          grand_total?: number
          id?: string
          issued_at?: string
          issued_by?: string
          order_id?: string
          subtotal?: number
          tax_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "bills_chemist_id_fkey"
            columns: ["chemist_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bills_distributor_id_fkey"
            columns: ["distributor_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bills_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      bs_customers: {
        Row: {
          age: number | null
          created_at: string
          id: string
          name: string
          note: string | null
          phone: string | null
          place: string | null
          shop_id: string
        }
        Insert: {
          age?: number | null
          created_at?: string
          id?: string
          name: string
          note?: string | null
          phone?: string | null
          place?: string | null
          shop_id: string
        }
        Update: {
          age?: number | null
          created_at?: string
          id?: string
          name?: string
          note?: string | null
          phone?: string | null
          place?: string | null
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bs_customers_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "bs_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      bs_products: {
        Row: {
          active: boolean
          colour: string | null
          created_at: string
          fabric: string | null
          id: string
          name: string
          note: string | null
          photo_path: string | null
          price_paise: number | null
          section: string
          shop_id: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          colour?: string | null
          created_at?: string
          fabric?: string | null
          id?: string
          name: string
          note?: string | null
          photo_path?: string | null
          price_paise?: number | null
          section: string
          shop_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          colour?: string | null
          created_at?: string
          fabric?: string | null
          id?: string
          name?: string
          note?: string | null
          photo_path?: string | null
          price_paise?: number | null
          section?: string
          shop_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bs_products_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "bs_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      bs_requests: {
        Row: {
          created_at: string
          customer_id: string
          customer_name: string | null
          id: string
          note: string | null
          phone: string | null
          product_id: string | null
          shop_id: string
          status: string
        }
        Insert: {
          created_at?: string
          customer_id?: string
          customer_name?: string | null
          id?: string
          note?: string | null
          phone?: string | null
          product_id?: string | null
          shop_id: string
          status?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          customer_name?: string | null
          id?: string
          note?: string | null
          phone?: string | null
          product_id?: string | null
          shop_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bs_requests_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "bs_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bs_requests_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "bs_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      bs_shops: {
        Row: {
          active: boolean
          area: string | null
          created_at: string
          id: string
          kind: string
          name: string
          owner_id: string | null
          owner_phone: string | null
          word: string
        }
        Insert: {
          active?: boolean
          area?: string | null
          created_at?: string
          id?: string
          kind?: string
          name: string
          owner_id?: string | null
          owner_phone?: string | null
          word: string
        }
        Update: {
          active?: boolean
          area?: string | null
          created_at?: string
          id?: string
          kind?: string
          name?: string
          owner_id?: string | null
          owner_phone?: string | null
          word?: string
        }
        Relationships: []
      }
      business_members: {
        Row: {
          business_id: string
          created_at: string
          role: string
          user_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          role: string
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_members_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_plans: {
        Row: {
          business_id: string
          plan: string
          premium_until: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          business_id: string
          plan?: string
          premium_until?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          business_id?: string
          plan?: string
          premium_until?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_plans_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          kind: string
          legal_name: string
          phone_e164: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          legal_name: string
          phone_e164?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          legal_name?: string
          phone_e164?: string | null
        }
        Relationships: []
      }
      care_announcements: {
        Row: {
          body: string
          business_id: string
          contact_phone: string | null
          created_at: string
          created_by: string
          ends_on: string
          id: string
          kind: string
          starts_on: string
          status: string
          title: string
          town: string | null
          withdrawn_at: string | null
          withdrawn_by: string | null
        }
        Insert: {
          body: string
          business_id: string
          contact_phone?: string | null
          created_at?: string
          created_by: string
          ends_on: string
          id?: string
          kind: string
          starts_on: string
          status?: string
          title: string
          town?: string | null
          withdrawn_at?: string | null
          withdrawn_by?: string | null
        }
        Update: {
          body?: string
          business_id?: string
          contact_phone?: string | null
          created_at?: string
          created_by?: string
          ends_on?: string
          id?: string
          kind?: string
          starts_on?: string
          status?: string
          title?: string
          town?: string | null
          withdrawn_at?: string | null
          withdrawn_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "care_announcements_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      care_inquiries: {
        Row: {
          contact: string | null
          created_at: string
          id: string
          kind: string
          message: string
          profile_id: string
          rating: number | null
          replied_at: string | null
          reply: string | null
          sender_id: string
          status: string
          topic: string
        }
        Insert: {
          contact?: string | null
          created_at?: string
          id: string
          kind: string
          message: string
          profile_id: string
          rating?: number | null
          replied_at?: string | null
          reply?: string | null
          sender_id: string
          status?: string
          topic: string
        }
        Update: {
          contact?: string | null
          created_at?: string
          id?: string
          kind?: string
          message?: string
          profile_id?: string
          rating?: number | null
          replied_at?: string | null
          reply?: string | null
          sender_id?: string
          status?: string
          topic?: string
        }
        Relationships: [
          {
            foreignKeyName: "care_inquiries_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "care_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      care_listings: {
        Row: {
          active: boolean
          address: string | null
          created_at: string
          created_by: string
          district: string
          home_collection: boolean
          id: string
          kind: string
          name: string
          open_24x7: boolean
          phone: string | null
          services: string | null
          timings: string | null
          town: string
          updated_at: string
          verification_status: string
          verified_at: string | null
          verified_by: string | null
          verified_note: string | null
        }
        Insert: {
          active?: boolean
          address?: string | null
          created_at?: string
          created_by: string
          district: string
          home_collection?: boolean
          id?: string
          kind: string
          name: string
          open_24x7?: boolean
          phone?: string | null
          services?: string | null
          timings?: string | null
          town: string
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
          verified_note?: string | null
        }
        Update: {
          active?: boolean
          address?: string | null
          created_at?: string
          created_by?: string
          district?: string
          home_collection?: boolean
          id?: string
          kind?: string
          name?: string
          open_24x7?: boolean
          phone?: string | null
          services?: string | null
          timings?: string | null
          town?: string
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
          verified_note?: string | null
        }
        Relationships: []
      }
      care_profile_verifications: {
        Row: {
          note: string
          profile_id: string
          stale: boolean
          verified_at: string
          verified_by: string
        }
        Insert: {
          note: string
          profile_id: string
          stale?: boolean
          verified_at?: string
          verified_by: string
        }
        Update: {
          note?: string
          profile_id?: string
          stale?: boolean
          verified_at?: string
          verified_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "care_profile_verifications_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "care_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      care_profiles: {
        Row: {
          about: string | null
          created_at: string
          district: string
          emergency: boolean
          id: string
          insurance_desk: string | null
          kind: string
          lab_pickup: string | null
          name: string
          owner_id: string
          phone: string | null
          published: boolean
          specialty: string | null
          timings: string | null
          town: string
          updated_at: string
          verification_status: string
        }
        Insert: {
          about?: string | null
          created_at?: string
          district: string
          emergency?: boolean
          id?: string
          insurance_desk?: string | null
          kind: string
          lab_pickup?: string | null
          name: string
          owner_id?: string
          phone?: string | null
          published?: boolean
          specialty?: string | null
          timings?: string | null
          town: string
          updated_at?: string
          verification_status?: string
        }
        Update: {
          about?: string | null
          created_at?: string
          district?: string
          emergency?: boolean
          id?: string
          insurance_desk?: string | null
          kind?: string
          lab_pickup?: string | null
          name?: string
          owner_id?: string
          phone?: string | null
          published?: boolean
          specialty?: string | null
          timings?: string | null
          town?: string
          updated_at?: string
          verification_status?: string
        }
        Relationships: []
      }
      chemist_capture_drafts: {
        Row: {
          business_id: string
          consent_at: string
          created_at: string
          created_by: string
          details: Json
          id: string
          operation: string
          photos: Json
          recorded_at: string | null
          review_note: string | null
          review_state: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        Insert: {
          business_id: string
          consent_at?: string
          created_at?: string
          created_by?: string
          details?: Json
          id: string
          operation: string
          photos?: Json
          recorded_at?: string | null
          review_note?: string | null
          review_state?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          consent_at?: string
          created_at?: string
          created_by?: string
          details?: Json
          id?: string
          operation?: string
          photos?: Json
          recorded_at?: string | null
          review_note?: string | null
          review_state?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chemist_capture_drafts_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      claude_read_limits: {
        Row: {
          business_id: string
          monthly_limit: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          business_id: string
          monthly_limit: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          business_id?: string
          monthly_limit?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "claude_read_limits_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      claude_read_usage: {
        Row: {
          business_id: string
          month: string
          reads: number
        }
        Insert: {
          business_id: string
          month: string
          reads?: number
        }
        Update: {
          business_id?: string
          month?: string
          reads?: number
        }
        Relationships: [
          {
            foreignKeyName: "claude_read_usage_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_reminder_sends: {
        Row: {
          business_id: string
          customer_id: string
          id: string
          kind: string
          message: string
          sent_at: string
          sent_by: string
        }
        Insert: {
          business_id: string
          customer_id: string
          id?: string
          kind: string
          message: string
          sent_at?: string
          sent_by?: string
        }
        Update: {
          business_id?: string
          customer_id?: string
          id?: string
          kind?: string
          message?: string
          sent_at?: string
          sent_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_reminder_sends_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_reminder_sends_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "shop_customers"
            referencedColumns: ["id"]
          },
        ]
      }
      department_staff: {
        Row: {
          business_id: string
          created_at: string
          department_id: string
          user_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          department_id: string
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          department_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "department_staff_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "department_staff_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "hospital_departments"
            referencedColumns: ["id"]
          },
        ]
      }
      directory_editors: {
        Row: {
          added_at: string
          user_id: string
        }
        Insert: {
          added_at?: string
          user_id: string
        }
        Update: {
          added_at?: string
          user_id?: string
        }
        Relationships: []
      }
      distributor_chemist_links: {
        Row: {
          chemist_id: string
          created_at: string
          distributor_id: string
          id: string
          status: string
        }
        Insert: {
          chemist_id: string
          created_at?: string
          distributor_id: string
          id?: string
          status?: string
        }
        Update: {
          chemist_id?: string
          created_at?: string
          distributor_id?: string
          id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "distributor_chemist_links_chemist_id_fkey"
            columns: ["chemist_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distributor_chemist_links_distributor_id_fkey"
            columns: ["distributor_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      distributor_inventory: {
        Row: {
          distributor_id: string
          id: string
          is_active: boolean
          normalized_name: string | null
          on_hand: number
          reported_at: string
          source_product_name: string
          source_upload_id: string
          updated_at: string
        }
        Insert: {
          distributor_id: string
          id?: string
          is_active?: boolean
          normalized_name?: string | null
          on_hand?: number
          reported_at?: string
          source_product_name: string
          source_upload_id: string
          updated_at?: string
        }
        Update: {
          distributor_id?: string
          id?: string
          is_active?: boolean
          normalized_name?: string | null
          on_hand?: number
          reported_at?: string
          source_product_name?: string
          source_upload_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "distributor_inventory_distributor_id_fkey"
            columns: ["distributor_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distributor_inventory_upload_distributor_fkey"
            columns: ["source_upload_id", "distributor_id"]
            isOneToOne: false
            referencedRelation: "stock_uploads"
            referencedColumns: ["id", "distributor_id"]
          },
        ]
      }
      distributor_stock: {
        Row: {
          batch: string | null
          distributor_id: string
          distributor_rate: number | null
          expiry_date: string | null
          gst_percent: number | null
          id: string
          match_status: string
          mrp: number | null
          product_id: string | null
          quantity: number
          source_product_name: string
          updated_at: string
          upload_id: string
        }
        Insert: {
          batch?: string | null
          distributor_id: string
          distributor_rate?: number | null
          expiry_date?: string | null
          gst_percent?: number | null
          id?: string
          match_status?: string
          mrp?: number | null
          product_id?: string | null
          quantity?: number
          source_product_name: string
          updated_at?: string
          upload_id: string
        }
        Update: {
          batch?: string | null
          distributor_id?: string
          distributor_rate?: number | null
          expiry_date?: string | null
          gst_percent?: number | null
          id?: string
          match_status?: string
          mrp?: number | null
          product_id?: string | null
          quantity?: number
          source_product_name?: string
          updated_at?: string
          upload_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "distributor_stock_distributor_id_fkey"
            columns: ["distributor_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distributor_stock_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "master_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distributor_stock_upload_id_distributor_id_fkey"
            columns: ["upload_id", "distributor_id"]
            isOneToOne: false
            referencedRelation: "stock_uploads"
            referencedColumns: ["id", "distributor_id"]
          },
        ]
      }
      distributor_stock_reservations: {
        Row: {
          consumed_qty: number
          created_at: string
          created_by: string
          id: string
          inventory_id: string
          order_id: string
          order_item_id: string
          released_qty: number
          reserved_qty: number
          status: string
          updated_at: string
        }
        Insert: {
          consumed_qty?: number
          created_at?: string
          created_by: string
          id?: string
          inventory_id: string
          order_id: string
          order_item_id: string
          released_qty?: number
          reserved_qty: number
          status: string
          updated_at?: string
        }
        Update: {
          consumed_qty?: number
          created_at?: string
          created_by?: string
          id?: string
          inventory_id?: string
          order_id?: string
          order_item_id?: string
          released_qty?: number
          reserved_qty?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "distributor_stock_reservations_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "distributor_inventory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distributor_stock_reservations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distributor_stock_reservations_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: true
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      distributor_stock_sharing: {
        Row: {
          link_id: string
          updated_at: string
          updated_by: string | null
          visibility_mode: string
        }
        Insert: {
          link_id: string
          updated_at?: string
          updated_by?: string | null
          visibility_mode?: string
        }
        Update: {
          link_id?: string
          updated_at?: string
          updated_by?: string | null
          visibility_mode?: string
        }
        Relationships: [
          {
            foreignKeyName: "distributor_stock_sharing_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: true
            referencedRelation: "distributor_chemist_links"
            referencedColumns: ["id"]
          },
        ]
      }
      edu_videos: {
        Row: {
          category: string
          created_at: string
          desc_en: string | null
          desc_te: string | null
          file_path: string
          id: string
          mime_type: string
          published: boolean
          title_en: string
          title_te: string
          updated_at: string
          uploaded_by: string
        }
        Insert: {
          category: string
          created_at?: string
          desc_en?: string | null
          desc_te?: string | null
          file_path: string
          id?: string
          mime_type: string
          published?: boolean
          title_en: string
          title_te: string
          updated_at?: string
          uploaded_by?: string
        }
        Update: {
          category?: string
          created_at?: string
          desc_en?: string | null
          desc_te?: string | null
          file_path?: string
          id?: string
          mime_type?: string
          published?: boolean
          title_en?: string
          title_te?: string
          updated_at?: string
          uploaded_by?: string
        }
        Relationships: []
      }
      hospital_departments: {
        Row: {
          active: boolean
          business_id: string
          created_at: string
          id: string
          kind: string
          name: string
          phone: string | null
        }
        Insert: {
          active?: boolean
          business_id: string
          created_at?: string
          id?: string
          kind: string
          name: string
          phone?: string | null
        }
        Update: {
          active?: boolean
          business_id?: string
          created_at?: string
          id?: string
          kind?: string
          name?: string
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hospital_departments_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_orders: {
        Row: {
          business_id: string
          created_at: string
          created_by: string
          done_at: string | null
          done_by: string | null
          id: string
          item: string
          kind: string
          qty: number | null
          result_note: string | null
          result_path: string | null
          status: string
          visit_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          created_by?: string
          done_at?: string | null
          done_by?: string | null
          id?: string
          item: string
          kind: string
          qty?: number | null
          result_note?: string | null
          result_path?: string | null
          status?: string
          visit_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string
          done_at?: string | null
          done_by?: string | null
          id?: string
          item?: string
          kind?: string
          qty?: number | null
          result_note?: string | null
          result_path?: string | null
          status?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_orders_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_orders_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "hospital_visits"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_visits: {
        Row: {
          admitted_at: string | null
          advice: string | null
          bed: string | null
          business_id: string
          complaints: string | null
          created_at: string
          created_by: string
          department_id: string
          diagnosis: string | null
          discharge_summary: string | null
          discharged_at: string | null
          doctor_id: string | null
          follow_up: string | null
          id: string
          ip_notes: Json
          medicines: Json
          patient_id: string
          status: string
          token: number
          updated_at: string
          visit_date: string
        }
        Insert: {
          admitted_at?: string | null
          advice?: string | null
          bed?: string | null
          business_id: string
          complaints?: string | null
          created_at?: string
          created_by?: string
          department_id: string
          diagnosis?: string | null
          discharge_summary?: string | null
          discharged_at?: string | null
          doctor_id?: string | null
          follow_up?: string | null
          id?: string
          ip_notes?: Json
          medicines?: Json
          patient_id: string
          status?: string
          token?: number
          updated_at?: string
          visit_date?: string
        }
        Update: {
          admitted_at?: string | null
          advice?: string | null
          bed?: string | null
          business_id?: string
          complaints?: string | null
          created_at?: string
          created_by?: string
          department_id?: string
          diagnosis?: string | null
          discharge_summary?: string | null
          discharged_at?: string | null
          doctor_id?: string | null
          follow_up?: string | null
          id?: string
          ip_notes?: Json
          medicines?: Json
          patient_id?: string
          status?: string
          token?: number
          updated_at?: string
          visit_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_visits_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_visits_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "hospital_departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_visits_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_register"
            referencedColumns: ["id"]
          },
        ]
      }
      master_products: {
        Row: {
          catalog_key: string
          catalog_status: string
          company: string | null
          composition: string | null
          created_at: string
          id: string
          mrp: number | null
          normalized_name: string
          pack: string | null
          product_name: string
          source_file: string | null
          updated_at: string
          verification_source: string | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          catalog_key: string
          catalog_status?: string
          company?: string | null
          composition?: string | null
          created_at?: string
          id?: string
          mrp?: number | null
          normalized_name: string
          pack?: string | null
          product_name: string
          source_file?: string | null
          updated_at?: string
          verification_source?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          catalog_key?: string
          catalog_status?: string
          company?: string | null
          composition?: string | null
          created_at?: string
          id?: string
          mrp?: number | null
          normalized_name?: string
          pack?: string | null
          product_name?: string
          source_file?: string | null
          updated_at?: string
          verification_source?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      order_attachments: {
        Row: {
          chemist_id: string
          created_at: string
          file_name: string
          file_path: string
          id: string
          mime_type: string
          order_id: string
          size_bytes: number
          uploaded_by: string
        }
        Insert: {
          chemist_id: string
          created_at?: string
          file_name: string
          file_path: string
          id: string
          mime_type: string
          order_id: string
          size_bytes: number
          uploaded_by: string
        }
        Update: {
          chemist_id?: string
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          mime_type?: string
          order_id?: string
          size_bytes?: number
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_attachments_chemist_id_fkey"
            columns: ["chemist_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_attachments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          batch: string | null
          confirmed_qty: number | null
          confirmed_rate: number | null
          expiry_date: string | null
          gst_percent: number | null
          id: string
          inventory_id: string | null
          order_id: string
          product_id: string | null
          product_name: string
          requested_qty: number
          stock_id: string | null
        }
        Insert: {
          batch?: string | null
          confirmed_qty?: number | null
          confirmed_rate?: number | null
          expiry_date?: string | null
          gst_percent?: number | null
          id?: string
          inventory_id?: string | null
          order_id: string
          product_id?: string | null
          product_name: string
          requested_qty: number
          stock_id?: string | null
        }
        Update: {
          batch?: string | null
          confirmed_qty?: number | null
          confirmed_rate?: number | null
          expiry_date?: string | null
          gst_percent?: number | null
          id?: string
          inventory_id?: string | null
          order_id?: string
          product_id?: string | null
          product_name?: string
          requested_qty?: number
          stock_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "distributor_inventory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "master_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_stock_id_fkey"
            columns: ["stock_id"]
            isOneToOne: false
            referencedRelation: "distributor_stock"
            referencedColumns: ["id"]
          },
        ]
      }
      order_receipt_lines: {
        Row: {
          entry_id: string
          order_id: string
          order_item_id: string
          received_qty: number
        }
        Insert: {
          entry_id: string
          order_id: string
          order_item_id: string
          received_qty: number
        }
        Update: {
          entry_id?: string
          order_id?: string
          order_item_id?: string
          received_qty?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_receipt_lines_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "shop_stock_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_receipt_lines_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "order_receipts"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "order_receipt_lines_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      order_receipts: {
        Row: {
          chemist_id: string
          distributor_id: string
          note: string | null
          order_id: string
          received_at: string
          received_by: string
        }
        Insert: {
          chemist_id: string
          distributor_id: string
          note?: string | null
          order_id: string
          received_at?: string
          received_by: string
        }
        Update: {
          chemist_id?: string
          distributor_id?: string
          note?: string | null
          order_id?: string
          received_at?: string
          received_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_receipts_chemist_id_fkey"
            columns: ["chemist_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_receipts_distributor_id_fkey"
            columns: ["distributor_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_receipts_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          chemist_id: string
          client_request_id: string
          created_at: string
          distributor_id: string
          id: string
          note: string | null
          status: string
          updated_at: string
        }
        Insert: {
          chemist_id: string
          client_request_id: string
          created_at?: string
          distributor_id: string
          id?: string
          note?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          chemist_id?: string
          client_request_id?: string
          created_at?: string
          distributor_id?: string
          id?: string
          note?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_chemist_id_fkey"
            columns: ["chemist_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_distributor_id_fkey"
            columns: ["distributor_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      owner_observations: {
        Row: {
          created_at: string
          created_by: string
          department: string
          developer_response: string | null
          external_dependency: string | null
          id: string
          observation: string
          priority: string
          resolution_notes: string | null
          responsibility: string
          route: string
          service: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          department?: string
          developer_response?: string | null
          external_dependency?: string | null
          id?: string
          observation: string
          priority?: string
          resolution_notes?: string | null
          responsibility?: string
          route: string
          service?: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          department?: string
          developer_response?: string | null
          external_dependency?: string | null
          id?: string
          observation?: string
          priority?: string
          resolution_notes?: string | null
          responsibility?: string
          route?: string
          service?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      party_payments: {
        Row: {
          amount: number
          chemist_id: string
          created_at: string
          distributor_id: string
          id: string
          method: string
          note: string | null
          paid_on: string
          recorded_by: string
          reference: string | null
        }
        Insert: {
          amount: number
          chemist_id: string
          created_at?: string
          distributor_id: string
          id?: string
          method: string
          note?: string | null
          paid_on: string
          recorded_by: string
          reference?: string | null
        }
        Update: {
          amount?: number
          chemist_id?: string
          created_at?: string
          distributor_id?: string
          id?: string
          method?: string
          note?: string | null
          paid_on?: string
          recorded_by?: string
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "party_payments_chemist_id_fkey"
            columns: ["chemist_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "party_payments_distributor_id_fkey"
            columns: ["distributor_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_appointments: {
        Row: {
          created_at: string
          id: string
          kind: string
          place: string | null
          prepare: string | null
          purpose: string | null
          starts_at: string
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
          place?: string | null
          prepare?: string | null
          purpose?: string | null
          starts_at: string
          status?: string
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          place?: string | null
          prepare?: string | null
          purpose?: string | null
          starts_at?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      patient_caregivers: {
        Row: {
          accepted_at: string | null
          caregiver_id: string | null
          code: string | null
          created_at: string
          ended_at: string | null
          expires_at: string
          id: string
          label: string
          last_viewed_at: string | null
          patient_id: string
          see_appointments: boolean
          see_doses: boolean
          see_readings: boolean
          status: string
        }
        Insert: {
          accepted_at?: string | null
          caregiver_id?: string | null
          code?: string | null
          created_at?: string
          ended_at?: string | null
          expires_at?: string
          id?: string
          label: string
          last_viewed_at?: string | null
          patient_id?: string
          see_appointments?: boolean
          see_doses?: boolean
          see_readings?: boolean
          status?: string
        }
        Update: {
          accepted_at?: string | null
          caregiver_id?: string | null
          code?: string | null
          created_at?: string
          ended_at?: string | null
          expires_at?: string
          id?: string
          label?: string
          last_viewed_at?: string | null
          patient_id?: string
          see_appointments?: boolean
          see_doses?: boolean
          see_readings?: boolean
          status?: string
        }
        Relationships: []
      }
      patient_dose_log: {
        Row: {
          day: string
          id: string
          medicine_id: string
          noted_at: string
          slot: string
          status: string
          user_id: string
        }
        Insert: {
          day: string
          id?: string
          medicine_id: string
          noted_at?: string
          slot: string
          status: string
          user_id?: string
        }
        Update: {
          day?: string
          id?: string
          medicine_id?: string
          noted_at?: string
          slot?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_dose_log_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "patient_medicines"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_medicines: {
        Row: {
          created_at: string
          dose: string | null
          end_on: string | null
          every_days: number
          food: string | null
          id: string
          last_refill: string
          name: string
          prescriber: string | null
          remind_at: string | null
          remind_note: string | null
          repeat: string
          start_on: string | null
          take_at: string | null
          times: string[]
          updated_at: string
          user_id: string
          weekday: number | null
        }
        Insert: {
          created_at?: string
          dose?: string | null
          end_on?: string | null
          every_days?: number
          food?: string | null
          id?: string
          last_refill?: string
          name: string
          prescriber?: string | null
          remind_at?: string | null
          remind_note?: string | null
          repeat?: string
          start_on?: string | null
          take_at?: string | null
          times?: string[]
          updated_at?: string
          user_id?: string
          weekday?: number | null
        }
        Update: {
          created_at?: string
          dose?: string | null
          end_on?: string | null
          every_days?: number
          food?: string | null
          id?: string
          last_refill?: string
          name?: string
          prescriber?: string | null
          remind_at?: string | null
          remind_note?: string | null
          repeat?: string
          start_on?: string | null
          take_at?: string | null
          times?: string[]
          updated_at?: string
          user_id?: string
          weekday?: number | null
        }
        Relationships: []
      }
      patient_preorder_items: {
        Row: {
          id: string
          line_no: number
          medicine_name: string
          preorder_id: string
          qty: number
        }
        Insert: {
          id?: string
          line_no: number
          medicine_name: string
          preorder_id: string
          qty: number
        }
        Update: {
          id?: string
          line_no?: number
          medicine_name?: string
          preorder_id?: string
          qty?: number
        }
        Relationships: [
          {
            foreignKeyName: "patient_preorder_items_preorder_id_fkey"
            columns: ["preorder_id"]
            isOneToOne: false
            referencedRelation: "patient_preorders"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_preorders: {
        Row: {
          business_id: string
          client_request_id: string
          created_at: string
          id: string
          note: string | null
          patient_id: string
          shop_reply: string | null
          status: string
          updated_at: string
        }
        Insert: {
          business_id: string
          client_request_id: string
          created_at?: string
          id?: string
          note?: string | null
          patient_id: string
          shop_reply?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          client_request_id?: string
          created_at?: string
          id?: string
          note?: string | null
          patient_id?: string
          shop_reply?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_preorders_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_profile: {
        Row: {
          allergies: string | null
          allow_reminders: boolean
          big_text: boolean
          birth_year: number | null
          breakfast_at: string | null
          budget: string | null
          chemist_name: string | null
          conditions: string[]
          contact_by: string | null
          created_at: string
          dinner_at: string | null
          doctor_food_rules: string | null
          doctor_name: string | null
          emergency_name: string | null
          emergency_phone: string | null
          food: string | null
          has_helper: boolean
          helper_name: string | null
          helper_phone: string | null
          hospital_name: string | null
          lunch_at: string | null
          mobility: string | null
          preferred_name: string | null
          pregnant: boolean | null
          quiet_from: string | null
          quiet_to: string | null
          sleep_at: string | null
          slow_speech: boolean
          speak_everything: boolean
          town: string | null
          updated_at: string
          user_id: string
          usual_meals: string | null
          wake_at: string | null
        }
        Insert: {
          allergies?: string | null
          allow_reminders?: boolean
          big_text?: boolean
          birth_year?: number | null
          breakfast_at?: string | null
          budget?: string | null
          chemist_name?: string | null
          conditions?: string[]
          contact_by?: string | null
          created_at?: string
          dinner_at?: string | null
          doctor_food_rules?: string | null
          doctor_name?: string | null
          emergency_name?: string | null
          emergency_phone?: string | null
          food?: string | null
          has_helper?: boolean
          helper_name?: string | null
          helper_phone?: string | null
          hospital_name?: string | null
          lunch_at?: string | null
          mobility?: string | null
          preferred_name?: string | null
          pregnant?: boolean | null
          quiet_from?: string | null
          quiet_to?: string | null
          sleep_at?: string | null
          slow_speech?: boolean
          speak_everything?: boolean
          town?: string | null
          updated_at?: string
          user_id?: string
          usual_meals?: string | null
          wake_at?: string | null
        }
        Update: {
          allergies?: string | null
          allow_reminders?: boolean
          big_text?: boolean
          birth_year?: number | null
          breakfast_at?: string | null
          budget?: string | null
          chemist_name?: string | null
          conditions?: string[]
          contact_by?: string | null
          created_at?: string
          dinner_at?: string | null
          doctor_food_rules?: string | null
          doctor_name?: string | null
          emergency_name?: string | null
          emergency_phone?: string | null
          food?: string | null
          has_helper?: boolean
          helper_name?: string | null
          helper_phone?: string | null
          hospital_name?: string | null
          lunch_at?: string | null
          mobility?: string | null
          preferred_name?: string | null
          pregnant?: boolean | null
          quiet_from?: string | null
          quiet_to?: string | null
          sleep_at?: string | null
          slow_speech?: boolean
          speak_everything?: boolean
          town?: string | null
          updated_at?: string
          user_id?: string
          usual_meals?: string | null
          wake_at?: string | null
        }
        Relationships: []
      }
      patient_record_share_opens: {
        Row: {
          id: number
          opened_at: string
          share_id: string
          viewer_id: string
        }
        Insert: {
          id?: never
          opened_at?: string
          share_id: string
          viewer_id: string
        }
        Update: {
          id?: never
          opened_at?: string
          share_id?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_record_share_opens_share_id_fkey"
            columns: ["share_id"]
            isOneToOne: false
            referencedRelation: "patient_record_shares"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_record_shares: {
        Row: {
          business_id: string
          created_at: string
          expires_at: string
          id: string
          last_viewed_at: string | null
          patient_id: string
          record_id: string
          revoked_at: string | null
          view_count: number
        }
        Insert: {
          business_id: string
          created_at?: string
          expires_at: string
          id?: string
          last_viewed_at?: string | null
          patient_id: string
          record_id: string
          revoked_at?: string | null
          view_count?: number
        }
        Update: {
          business_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          last_viewed_at?: string | null
          patient_id?: string
          record_id?: string
          revoked_at?: string | null
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "patient_record_shares_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_record_shares_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "patient_records"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_records: {
        Row: {
          consent_at: string
          created_at: string
          file_path: string
          id: string
          kind: string
          record_date: string | null
          title: string
          user_id: string
        }
        Insert: {
          consent_at: string
          created_at?: string
          file_path: string
          id?: string
          kind?: string
          record_date?: string | null
          title: string
          user_id?: string
        }
        Update: {
          consent_at?: string
          created_at?: string
          file_path?: string
          id?: string
          kind?: string
          record_date?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      patient_register: {
        Row: {
          age: number | null
          business_id: string
          conditions: string[]
          consent_at: string
          consent_by: string
          created_at: string
          created_by: string
          food: string | null
          height_cm: number | null
          id: string
          name: string | null
          note: string | null
          phone: string | null
          sex: string | null
          updated_at: string
          weight_kg: number | null
        }
        Insert: {
          age?: number | null
          business_id: string
          conditions?: string[]
          consent_at?: string
          consent_by?: string
          created_at?: string
          created_by?: string
          food?: string | null
          height_cm?: number | null
          id?: string
          name?: string | null
          note?: string | null
          phone?: string | null
          sex?: string | null
          updated_at?: string
          weight_kg?: number | null
        }
        Update: {
          age?: number | null
          business_id?: string
          conditions?: string[]
          consent_at?: string
          consent_by?: string
          created_at?: string
          created_by?: string
          food?: string | null
          height_cm?: number | null
          id?: string
          name?: string | null
          note?: string | null
          phone?: string | null
          sex?: string | null
          updated_at?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_register_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_shop_links: {
        Row: {
          business_id: string
          consent_at: string
          joined_at: string
          patient_id: string
          status: string
          updated_at: string
        }
        Insert: {
          business_id: string
          consent_at: string
          joined_at?: string
          patient_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          consent_at?: string
          joined_at?: string
          patient_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_shop_links_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      pilot_access_codes: {
        Row: {
          account_type: string
          active: boolean
          code: string
          created_at: string
          label: string
          last_used_at: string | null
          user_id: string | null
          workspace_kind: string | null
          workspace_name: string | null
        }
        Insert: {
          account_type: string
          active?: boolean
          code: string
          created_at?: string
          label: string
          last_used_at?: string | null
          user_id?: string | null
          workspace_kind?: string | null
          workspace_name?: string | null
        }
        Update: {
          account_type?: string
          active?: boolean
          code?: string
          created_at?: string
          label?: string
          last_used_at?: string | null
          user_id?: string | null
          workspace_kind?: string | null
          workspace_name?: string | null
        }
        Relationships: []
      }
      pilot_access_requests: {
        Row: {
          city: string | null
          created_at: string
          id: number
          name: string
          phone: string | null
          referred_by: string | null
          role: string
          status: string
        }
        Insert: {
          city?: string | null
          created_at?: string
          id?: never
          name: string
          phone?: string | null
          referred_by?: string | null
          role: string
          status?: string
        }
        Update: {
          city?: string | null
          created_at?: string
          id?: never
          name?: string
          phone?: string | null
          referred_by?: string | null
          role?: string
          status?: string
        }
        Relationships: []
      }
      pilot_code_attempts: {
        Row: {
          at: string
          id: number
          ip: string
        }
        Insert: {
          at?: string
          id?: number
          ip: string
        }
        Update: {
          at?: string
          id?: number
          ip?: string
        }
        Relationships: []
      }
      platform_owners: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      prescription_lines: {
        Row: {
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          dosage: string | null
          duration: string | null
          evidence: Json
          field_confidence: Json
          formulation: string | null
          frequency: string | null
          id: string
          line_no: number
          matched_product_id: string | null
          medicine_name: string | null
          prescription_id: string
          raw_text: string
          source: string
          strength: string | null
          updated_at: string
          verify_status: string
        }
        Insert: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          dosage?: string | null
          duration?: string | null
          evidence?: Json
          field_confidence?: Json
          formulation?: string | null
          frequency?: string | null
          id?: string
          line_no: number
          matched_product_id?: string | null
          medicine_name?: string | null
          prescription_id: string
          raw_text?: string
          source?: string
          strength?: string | null
          updated_at?: string
          verify_status?: string
        }
        Update: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          dosage?: string | null
          duration?: string | null
          evidence?: Json
          field_confidence?: Json
          formulation?: string | null
          frequency?: string | null
          id?: string
          line_no?: number
          matched_product_id?: string | null
          medicine_name?: string | null
          prescription_id?: string
          raw_text?: string
          source?: string
          strength?: string | null
          updated_at?: string
          verify_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescription_lines_matched_product_id_fkey"
            columns: ["matched_product_id"]
            isOneToOne: false
            referencedRelation: "master_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescription_lines_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      prescription_pages: {
        Row: {
          created_at: string
          file_path: string
          id: string
          mime_type: string
          page_no: number
          prescription_id: string
        }
        Insert: {
          created_at?: string
          file_path: string
          id?: string
          mime_type: string
          page_no: number
          prescription_id: string
        }
        Update: {
          created_at?: string
          file_path?: string
          id?: string
          mime_type?: string
          page_no?: number
          prescription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescription_pages_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      prescriptions: {
        Row: {
          business_id: string | null
          consent_at: string
          created_at: string
          file_sha256: string
          id: string
          page_count: number
          prescriber: string | null
          reader: string
          reviewed_at: string | null
          reviewed_by: string | null
          rx_date: string | null
          scope_key: string | null
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          business_id?: string | null
          consent_at: string
          created_at?: string
          file_sha256: string
          id?: string
          page_count: number
          prescriber?: string | null
          reader?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          rx_date?: string | null
          scope_key?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          business_id?: string | null
          consent_at?: string
          created_at?: string
          file_sha256?: string
          id?: string
          page_count?: number
          prescriber?: string | null
          reader?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          rx_date?: string | null
          scope_key?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_type: string | null
          created_at: string
          email: string | null
          full_name: string | null
          phone: string | null
          preferred_lang: string
          updated_at: string
          user_id: string
        }
        Insert: {
          account_type?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          phone?: string | null
          preferred_lang?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_type?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          phone?: string | null
          preferred_lang?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_dose_sent: {
        Row: {
          day: string
          last_at: string
          medicine_id: string
          sends: number
          slot: string
          user_id: string
        }
        Insert: {
          day: string
          last_at?: string
          medicine_id: string
          sends?: number
          slot: string
          user_id: string
        }
        Update: {
          day?: string
          last_at?: string
          medicine_id?: string
          sends?: number
          slot?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_dose_sent_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "patient_medicines"
            referencedColumns: ["id"]
          },
        ]
      }
      push_sent: {
        Row: {
          day: string
          sent_at: string
          slot: string
          user_id: string
        }
        Insert: {
          day: string
          sent_at?: string
          slot: string
          user_id: string
        }
        Update: {
          day?: string
          sent_at?: string
          slot?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          fail_count: number
          id: string
          lang: string
          last_ok_at: string | null
          p256dh: string
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          fail_count?: number
          id?: string
          lang?: string
          last_ok_at?: string | null
          p256dh: string
          user_id?: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          fail_count?: number
          id?: string
          lang?: string
          last_ok_at?: string | null
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      seva_items: {
        Row: {
          active: boolean
          created_by: string | null
          en: string
          icon: string
          id: string
          kind: string
          sort: number
          te: string
        }
        Insert: {
          active?: boolean
          created_by?: string | null
          en: string
          icon: string
          id: string
          kind: string
          sort?: number
          te: string
        }
        Update: {
          active?: boolean
          created_by?: string | null
          en?: string
          icon?: string
          id?: string
          kind?: string
          sort?: number
          te?: string
        }
        Relationships: [
          {
            foreignKeyName: "seva_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "seva_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seva_items_kind_fkey"
            columns: ["kind"]
            isOneToOne: false
            referencedRelation: "seva_kinds"
            referencedColumns: ["id"]
          },
        ]
      }
      seva_kinds: {
        Row: {
          a_en: string
          a_te: string
          active: boolean
          b_en: string
          b_te: string
          en: string
          icon: string
          id: string
          sort: number
          te: string
        }
        Insert: {
          a_en: string
          a_te: string
          active?: boolean
          b_en: string
          b_te: string
          en: string
          icon: string
          id: string
          sort?: number
          te: string
        }
        Update: {
          a_en?: string
          a_te?: string
          active?: boolean
          b_en?: string
          b_te?: string
          en?: string
          icon?: string
          id?: string
          sort?: number
          te?: string
        }
        Relationships: []
      }
      seva_listings: {
        Row: {
          created_at: string
          item: string
          kind: string
          member_id: string
          side: string
        }
        Insert: {
          created_at?: string
          item: string
          kind: string
          member_id: string
          side: string
        }
        Update: {
          created_at?: string
          item?: string
          kind?: string
          member_id?: string
          side?: string
        }
        Relationships: [
          {
            foreignKeyName: "seva_listings_kind_item_fkey"
            columns: ["kind", "item"]
            isOneToOne: false
            referencedRelation: "seva_items"
            referencedColumns: ["kind", "id"]
          },
          {
            foreignKeyName: "seva_listings_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "seva_members"
            referencedColumns: ["id"]
          },
        ]
      }
      seva_members: {
        Row: {
          area: string | null
          available: boolean
          code: string
          created_at: string
          device_hash: string
          free_until: string | null
          id: string
          lat: number | null
          lng: number | null
          name: string
          offers: string[]
          phone: string | null
          updated_at: string
          via: string
        }
        Insert: {
          area?: string | null
          available?: boolean
          code: string
          created_at?: string
          device_hash: string
          free_until?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          name: string
          offers?: string[]
          phone?: string | null
          updated_at?: string
          via?: string
        }
        Update: {
          area?: string | null
          available?: boolean
          code?: string
          created_at?: string
          device_hash?: string
          free_until?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          name?: string
          offers?: string[]
          phone?: string | null
          updated_at?: string
          via?: string
        }
        Relationships: []
      }
      shop_account_entries: {
        Row: {
          amount: number
          bill_attached: boolean
          bill_path: string | null
          business_id: string
          column_key: string
          created_at: string
          created_by: string
          entry_date: string
          id: string
          note: string | null
          staff_user_id: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        Insert: {
          amount: number
          bill_attached?: boolean
          bill_path?: string | null
          business_id: string
          column_key: string
          created_at?: string
          created_by?: string
          entry_date: string
          id?: string
          note?: string | null
          staff_user_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          bill_attached?: boolean
          bill_path?: string | null
          business_id?: string
          column_key?: string
          created_at?: string
          created_by?: string
          entry_date?: string
          id?: string
          note?: string | null
          staff_user_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shop_account_entries_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_advance_recoveries: {
        Row: {
          amount: number
          business_id: string
          created_at: string
          created_by: string
          id: string
          method: string
          note: string | null
          recovered_on: string
          staff_user_id: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        Insert: {
          amount: number
          business_id: string
          created_at?: string
          created_by?: string
          id?: string
          method: string
          note?: string | null
          recovered_on: string
          staff_user_id: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          business_id?: string
          created_at?: string
          created_by?: string
          id?: string
          method?: string
          note?: string | null
          recovered_on?: string
          staff_user_id?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shop_advance_recoveries_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_customers: {
        Row: {
          business_id: string
          created_at: string
          created_by: string
          id: string
          name: string
          patient_id: string | null
          phone: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        Insert: {
          business_id: string
          created_at?: string
          created_by?: string
          id?: string
          name: string
          patient_id?: string | null
          phone: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          patient_id?: string | null
          phone?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shop_customers_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_join_codes: {
        Row: {
          business_id: string
          code: string
          created_at: string
          created_by: string
        }
        Insert: {
          business_id: string
          code: string
          created_at?: string
          created_by: string
        }
        Update: {
          business_id?: string
          code?: string
          created_at?: string
          created_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_join_codes_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_stock_entries: {
        Row: {
          back_photo_path: string | null
          batch: string | null
          bin: string | null
          business_id: string
          created_at: string
          entered_by: string
          expiry_date: string | null
          front_photo_path: string | null
          id: string
          mrp: number | null
          note: string | null
          pack: string | null
          product_name: string
          quantity: number
          review_status: string
          updated_at: string
          updated_by: string | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          back_photo_path?: string | null
          batch?: string | null
          bin?: string | null
          business_id: string
          created_at?: string
          entered_by?: string
          expiry_date?: string | null
          front_photo_path?: string | null
          id?: string
          mrp?: number | null
          note?: string | null
          pack?: string | null
          product_name: string
          quantity?: number
          review_status?: string
          updated_at?: string
          updated_by?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          back_photo_path?: string | null
          batch?: string | null
          bin?: string | null
          business_id?: string
          created_at?: string
          entered_by?: string
          expiry_date?: string | null
          front_photo_path?: string | null
          id?: string
          mrp?: number | null
          note?: string | null
          pack?: string | null
          product_name?: string
          quantity?: number
          review_status?: string
          updated_at?: string
          updated_by?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shop_stock_entries_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      shortage_items: {
        Row: {
          business_id: string
          created_at: string
          created_by: string
          id: string
          note: string | null
          product_name: string
          qty: number
          status: string
          updated_at: string
        }
        Insert: {
          business_id: string
          created_at?: string
          created_by?: string
          id?: string
          note?: string | null
          product_name: string
          qty?: number
          status?: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string
          id?: string
          note?: string | null
          product_name?: string
          qty?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shortage_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      special_watch_items: {
        Row: {
          active: boolean
          business_id: string
          category: string
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          product_name: string
        }
        Insert: {
          active?: boolean
          business_id: string
          category: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          product_name: string
        }
        Update: {
          active?: boolean
          business_id?: string
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          product_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "special_watch_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      special_watch_purchases: {
        Row: {
          bought_on: string
          business_id: string
          created_at: string
          created_by: string | null
          id: string
          invoice_no: string | null
          item_id: string
          last_reminded_at: string | null
          note: string | null
          qty_billed: number
          qty_bought: number
          qty_returned: number
          settled_at: string | null
          status: string
          supplier: string | null
        }
        Insert: {
          bought_on?: string
          business_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          invoice_no?: string | null
          item_id: string
          last_reminded_at?: string | null
          note?: string | null
          qty_billed?: number
          qty_bought: number
          qty_returned?: number
          settled_at?: string | null
          status?: string
          supplier?: string | null
        }
        Update: {
          bought_on?: string
          business_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          invoice_no?: string | null
          item_id?: string
          last_reminded_at?: string | null
          note?: string | null
          qty_billed?: number
          qty_bought?: number
          qty_returned?: number
          settled_at?: string | null
          status?: string
          supplier?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "special_watch_purchases_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "special_watch_purchases_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "special_watch_items"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_attendance_marks: {
        Row: {
          business_id: string
          created_at: string
          day: string
          id: string
          mark: string
          marked_by: string
          reason: string
          staff_user_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          day: string
          id?: string
          mark: string
          marked_by: string
          reason: string
          staff_user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          day?: string
          id?: string
          mark?: string
          marked_by?: string
          reason?: string
          staff_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_attendance_marks_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_checks: {
        Row: {
          business_id: string
          checked_by: string
          counted_qty: number
          created_at: string
          entry_id: string
          expected_qty: number
          id: string
          note: string | null
          result: string
          week_start: string
        }
        Insert: {
          business_id: string
          checked_by?: string
          counted_qty: number
          created_at?: string
          entry_id: string
          expected_qty: number
          id?: string
          note?: string | null
          result: string
          week_start: string
        }
        Update: {
          business_id?: string
          checked_by?: string
          counted_qty?: number
          created_at?: string
          entry_id?: string
          expected_qty?: number
          id?: string
          note?: string | null
          result?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_checks_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_checks_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "shop_stock_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          business_id: string
          created_at: string
          created_by: string
          entry_id: string
          id: string
          invoice_ref: string | null
          kind: string
          moved_on: string
          party: string | null
          qty: number
          qty_after: number
          rate: number | null
        }
        Insert: {
          business_id: string
          created_at?: string
          created_by: string
          entry_id: string
          id?: string
          invoice_ref?: string | null
          kind: string
          moved_on?: string
          party?: string | null
          qty: number
          qty_after: number
          rate?: number | null
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string
          entry_id?: string
          id?: string
          invoice_ref?: string | null
          kind?: string
          moved_on?: string
          party?: string | null
          qty?: number
          qty_after?: number
          rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "shop_stock_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_returns: {
        Row: {
          batch: string | null
          chemist_id: string
          created_at: string
          created_by: string
          credit_amount: number | null
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          distributor_id: string
          entry_id: string
          id: string
          note: string | null
          product_name: string
          qty: number
          reason: string
          status: string
        }
        Insert: {
          batch?: string | null
          chemist_id: string
          created_at?: string
          created_by: string
          credit_amount?: number | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          distributor_id: string
          entry_id: string
          id?: string
          note?: string | null
          product_name: string
          qty: number
          reason: string
          status?: string
        }
        Update: {
          batch?: string | null
          chemist_id?: string
          created_at?: string
          created_by?: string
          credit_amount?: number | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          distributor_id?: string
          entry_id?: string
          id?: string
          note?: string | null
          product_name?: string
          qty?: number
          reason?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_returns_chemist_id_fkey"
            columns: ["chemist_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_returns_distributor_id_fkey"
            columns: ["distributor_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_returns_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "shop_stock_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_uploads: {
        Row: {
          distributor_id: string
          file_name: string
          file_sha256: string
          id: string
          status: string
          uploaded_at: string
          uploaded_by: string
        }
        Insert: {
          distributor_id: string
          file_name: string
          file_sha256: string
          id?: string
          status?: string
          uploaded_at?: string
          uploaded_by: string
        }
        Update: {
          distributor_id?: string
          file_name?: string
          file_sha256?: string
          id?: string
          status?: string
          uploaded_at?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_uploads_distributor_id_fkey"
            columns: ["distributor_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      team_commands: {
        Row: {
          answer_lang: string | null
          business_id: string
          created_at: string
          created_by: string
          id: string
          instruction: string
          name: string
          needs_photos: boolean
          updated_at: string
        }
        Insert: {
          answer_lang?: string | null
          business_id: string
          created_at?: string
          created_by?: string
          id?: string
          instruction: string
          name: string
          needs_photos?: boolean
          updated_at?: string
        }
        Update: {
          answer_lang?: string | null
          business_id?: string
          created_at?: string
          created_by?: string
          id?: string
          instruction?: string
          name?: string
          needs_photos?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_commands_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      telangana_healthcare_directory: {
        Row: {
          approved_insurance: string | null
          city_or_mandal: string
          contact_number: string | null
          created_at: string
          district: string
          facility_type: string | null
          hospital_name: string
          id: number
          speciality: string | null
          verification_status: string | null
        }
        Insert: {
          approved_insurance?: string | null
          city_or_mandal: string
          contact_number?: string | null
          created_at?: string
          district: string
          facility_type?: string | null
          hospital_name: string
          id?: number
          speciality?: string | null
          verification_status?: string | null
        }
        Update: {
          approved_insurance?: string | null
          city_or_mandal?: string
          contact_number?: string | null
          created_at?: string
          district?: string
          facility_type?: string | null
          hospital_name?: string
          id?: number
          speciality?: string | null
          verification_status?: string | null
        }
        Relationships: []
      }
      trade_invites: {
        Row: {
          code: string
          created_at: string
          created_by: string
          distributor_id: string
          expires_at: string
          used_at: string | null
          used_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by: string
          distributor_id: string
          expires_at: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string
          distributor_id?: string
          expires_at?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trade_invites_distributor_id_fkey"
            columns: ["distributor_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_invites_used_by_fkey"
            columns: ["used_by"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      transport_driver_announcements: {
        Row: {
          created_at: string
          device_hash: string | null
          from_place: string
          id: string
          leaves_at: string
          phone: string | null
          status: string
          to_place: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          device_hash?: string | null
          from_place: string
          id?: string
          leaves_at: string
          phone?: string | null
          status?: string
          to_place: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          device_hash?: string | null
          from_place?: string
          id?: string
          leaves_at?: string
          phone?: string | null
          status?: string
          to_place?: string
          user_id?: string | null
        }
        Relationships: []
      }
      transport_members: {
        Row: {
          code: string
          created_at: string
          device_hash: string
          id: string
          name: string
          role: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          device_hash: string
          id?: string
          name: string
          role: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          device_hash?: string
          id?: string
          name?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      transport_trip_requests: {
        Row: {
          created_at: string
          device_hash: string | null
          expires_at: string
          id: string
          lat: number
          lng: number
          located_at: string
          phone: string | null
          status: string
          to_place: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          device_hash?: string | null
          expires_at?: string
          id?: string
          lat: number
          lng: number
          located_at?: string
          phone?: string | null
          status?: string
          to_place: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          device_hash?: string | null
          expires_at?: string
          id?: string
          lat?: number
          lng?: number
          located_at?: string
          phone?: string | null
          status?: string
          to_place?: string
          user_id?: string | null
        }
        Relationships: []
      }
      vital_deliveries: {
        Row: {
          claimed_at: string | null
          day: string
          delivered_at: string | null
          status: string
          user_id: string
        }
        Insert: {
          claimed_at?: string | null
          day: string
          delivered_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          claimed_at?: string | null
          day?: string
          delivered_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      vital_preferences: {
        Row: {
          consent_version: string
          consented_at: string | null
          enabled: boolean
          share_workflow: boolean
          updated_at: string
          user_id: string
          whatsapp_daily: boolean
          withdrawn_at: string | null
        }
        Insert: {
          consent_version?: string
          consented_at?: string | null
          enabled?: boolean
          share_workflow?: boolean
          updated_at?: string
          user_id: string
          whatsapp_daily?: boolean
          withdrawn_at?: string | null
        }
        Update: {
          consent_version?: string
          consented_at?: string | null
          enabled?: boolean
          share_workflow?: boolean
          updated_at?: string
          user_id?: string
          whatsapp_daily?: boolean
          withdrawn_at?: string | null
        }
        Relationships: []
      }
      vital_readings: {
        Row: {
          channel: string | null
          created_at: string
          device_label: string | null
          external_id: string | null
          id: string
          meal_context: string | null
          method: string
          metric: string
          observed_at: string
          origin: string | null
          original_unit: string | null
          original_value: number | null
          review_status: string | null
          source: string
          unit: string
          user_id: string
          value: number
          value_secondary: number | null
        }
        Insert: {
          channel?: string | null
          created_at?: string
          device_label?: string | null
          external_id?: string | null
          id?: string
          meal_context?: string | null
          method: string
          metric: string
          observed_at: string
          origin?: string | null
          original_unit?: string | null
          original_value?: number | null
          review_status?: string | null
          source: string
          unit: string
          user_id: string
          value: number
          value_secondary?: number | null
        }
        Update: {
          channel?: string | null
          created_at?: string
          device_label?: string | null
          external_id?: string | null
          id?: string
          meal_context?: string | null
          method?: string
          metric?: string
          observed_at?: string
          origin?: string | null
          original_unit?: string | null
          original_value?: number | null
          review_status?: string | null
          source?: string
          unit?: string
          user_id?: string
          value?: number
          value_secondary?: number | null
        }
        Relationships: []
      }
      wa_contacts: {
        Row: {
          created_at: string
          lang: string
          last_inbound_at: string | null
          opted_in: boolean
          opted_out_at: string | null
          segment: string | null
          segment_at: string | null
          updated_at: string
          wa_number: string
        }
        Insert: {
          created_at?: string
          lang?: string
          last_inbound_at?: string | null
          opted_in?: boolean
          opted_out_at?: string | null
          segment?: string | null
          segment_at?: string | null
          updated_at?: string
          wa_number: string
        }
        Update: {
          created_at?: string
          lang?: string
          last_inbound_at?: string | null
          opted_in?: boolean
          opted_out_at?: string | null
          segment?: string | null
          segment_at?: string | null
          updated_at?: string
          wa_number?: string
        }
        Relationships: []
      }
      wa_events: {
        Row: {
          from_number: string
          id: number
          intent: string | null
          kind: string
          processed_at: string | null
          processing_error: string | null
          received_at: string
          wa_message_id: string
        }
        Insert: {
          from_number: string
          id?: number
          intent?: string | null
          kind: string
          processed_at?: string | null
          processing_error?: string | null
          received_at?: string
          wa_message_id: string
        }
        Update: {
          from_number?: string
          id?: number
          intent?: string | null
          kind?: string
          processed_at?: string | null
          processing_error?: string | null
          received_at?: string
          wa_message_id?: string
        }
        Relationships: []
      }
      wa_link_attempts: {
        Row: {
          at: string
          id: number
          wa_number: string
        }
        Insert: {
          at?: string
          id?: never
          wa_number: string
        }
        Update: {
          at?: string
          id?: never
          wa_number?: string
        }
        Relationships: []
      }
      wa_link_codes: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          expires_at: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wa_links: {
        Row: {
          last_used_at: string | null
          linked_at: string
          user_id: string
          wa_number: string
        }
        Insert: {
          last_used_at?: string | null
          linked_at?: string
          user_id: string
          wa_number: string
        }
        Update: {
          last_used_at?: string | null
          linked_at?: string
          user_id?: string
          wa_number?: string
        }
        Relationships: []
      }
      wa_outbound: {
        Row: {
          created_at: string
          error: string | null
          id: number
          kind: string
          reply_to: string | null
          status: string
          status_at: string | null
          template_name: string | null
          to_number: string
          wa_message_id: string | null
        }
        Insert: {
          created_at?: string
          error?: string | null
          id?: number
          kind: string
          reply_to?: string | null
          status?: string
          status_at?: string | null
          template_name?: string | null
          to_number: string
          wa_message_id?: string | null
        }
        Update: {
          created_at?: string
          error?: string | null
          id?: number
          kind?: string
          reply_to?: string | null
          status?: string
          status_at?: string | null
          template_name?: string | null
          to_number?: string
          wa_message_id?: string | null
        }
        Relationships: []
      }
      wa_pending: {
        Row: {
          action: string
          expires_at: string
          payload: Json
          wa_number: string
        }
        Insert: {
          action: string
          expires_at: string
          payload?: Json
          wa_number: string
        }
        Update: {
          action?: string
          expires_at?: string
          payload?: Json
          wa_number?: string
        }
        Relationships: []
      }
      whatsapp_inbox: {
        Row: {
          contact_name: string | null
          from_number: string
          id: number
          media_id: string | null
          msg_type: string | null
          phone_number_id: string | null
          raw: Json | null
          received_at: string
          sent_at: string | null
          text_body: string | null
          wa_message_id: string
        }
        Insert: {
          contact_name?: string | null
          from_number: string
          id?: never
          media_id?: string | null
          msg_type?: string | null
          phone_number_id?: string | null
          raw?: Json | null
          received_at?: string
          sent_at?: string | null
          text_body?: string | null
          wa_message_id: string
        }
        Update: {
          contact_name?: string | null
          from_number?: string
          id?: never
          media_id?: string | null
          msg_type?: string | null
          phone_number_id?: string | null
          raw?: Json | null
          received_at?: string
          sent_at?: string | null
          text_body?: string | null
          wa_message_id?: string
        }
        Relationships: []
      }
      whatsapp_status: {
        Row: {
          error_code: number | null
          error_details: string | null
          error_message: string | null
          error_title: string | null
          id: number
          phone_number_id: string | null
          raw: Json | null
          received_at: string
          recipient: string | null
          status: string | null
          status_at: string | null
          wa_message_id: string | null
        }
        Insert: {
          error_code?: number | null
          error_details?: string | null
          error_message?: string | null
          error_title?: string | null
          id?: never
          phone_number_id?: string | null
          raw?: Json | null
          received_at?: string
          recipient?: string | null
          status?: string | null
          status_at?: string | null
          wa_message_id?: string | null
        }
        Update: {
          error_code?: number | null
          error_details?: string | null
          error_message?: string | null
          error_title?: string | null
          id?: never
          phone_number_id?: string | null
          raw?: Json | null
          received_at?: string
          recipient?: string | null
          status?: string | null
          status_at?: string | null
          wa_message_id?: string | null
        }
        Relationships: []
      }
      whatsapp_webhook_queue: {
        Row: {
          attempts: number
          available_at: string
          created_at: string
          event_key: string
          id: number
          last_error: string | null
          payload: Json
          processed_at: string | null
          status: string
        }
        Insert: {
          attempts?: number
          available_at?: string
          created_at?: string
          event_key: string
          id?: never
          last_error?: string | null
          payload: Json
          processed_at?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          available_at?: string
          created_at?: string
          event_key?: string
          id?: never
          last_error?: string | null
          payload?: Json
          processed_at?: string | null
          status?: string
        }
        Relationships: []
      }
    }
    Views: {
      special_watch_open: {
        Row: {
          bought_on: string | null
          business_id: string | null
          category: string | null
          id: string | null
          invoice_no: string | null
          last_reminded_at: string | null
          product_name: string | null
          qty_billed: number | null
          qty_bought: number | null
          qty_returned: number | null
          qty_unaccounted: number | null
          supplier: string | null
        }
        Relationships: [
          {
            foreignKeyName: "special_watch_purchases_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      vital_daily_reports: {
        Row: {
          channel: string | null
          day: string | null
          last_observed_at: string | null
          latest: number | null
          latest_secondary: number | null
          maximum: number | null
          method: string | null
          metric: string | null
          minimum: number | null
          reading_count: number | null
          review_status: string | null
          source: string | null
          unit: string | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_caregiver_invite: { Args: { p_code: string }; Returns: string }
      accept_trade_invite: {
        Args: { p_chemist: string; p_code: string }
        Returns: string
      }
      add_business_member: {
        Args: { p_business: string; p_email: string; p_role: string }
        Returns: string
      }
      add_pilot_codes: {
        Args: { p_logins?: number; p_name: string; p_role: string }
        Returns: {
          code: string
          label: string
          workspace: string
        }[]
      }
      am_directory_editor: { Args: never; Returns: boolean }
      attach_order_file: {
        Args: {
          p_id: string
          p_mime: string
          p_name: string
          p_order: string
          p_path: string
        }
        Returns: string
      }
      auto_admin_live: { Args: never; Returns: Json }
      auto_admin_active: { Args: { p_on: boolean; p_phone: string; p_role: string }; Returns: boolean }
      auto_admin_add_driver: { Args: { p_auto_number: string; p_name: string; p_phone: string }; Returns: Json }
      auto_admin_add_passenger: { Args: { p_name: string; p_phone: string }; Returns: Json }
      auto_admin_code: { Args: { p_phone: string; p_role: string }; Returns: Json }
      wa_admin_open_all: { Args: { p_on: boolean }; Returns: boolean }
      wa_admin_replies: { Args: never; Returns: Json }
      wa_admin_guard: { Args: never; Returns: Json }
      wa_admin_guard_set: { Args: { p_note: string; p_number: string; p_status: string }; Returns: string }
      wa_guard_check: { Args: { p_number: string; p_signals: string[] }; Returns: string }
      wa_guard_held: { Args: { p_number: string }; Returns: boolean }
      wa_admin_reply_set: { Args: { p_name: string; p_number: string; p_on: boolean }; Returns: string }
      wa_reply_ok: { Args: { p_number: string }; Returns: boolean }
      bs_is_owner: { Args: { p_shop: string }; Returns: boolean }
      bs_photo_ok: { Args: { p_name: string }; Returns: boolean }
      bs_set_owner: {
        Args: { p_email: string; p_shop: string }
        Returns: string
      }
      business_plan_of: { Args: { p_business: string }; Returns: string }
      can_access_chemist_capture: { Args: { p_path: string }; Returns: boolean }
      can_access_prescription: { Args: { p_rx: string }; Returns: boolean }
      can_owner_view_capture_object: {
        Args: { p_path: string }
        Returns: boolean
      }
      can_publish_announcements: {
        Args: { p_business: string }
        Returns: boolean
      }
      can_publish_videos: { Args: never; Returns: boolean }
      can_read_shared_vault_object: {
        Args: { p_name: string }
        Returns: boolean
      }
      can_review_capture: { Args: { p_business: string }; Returns: boolean }
      can_review_capture_object: { Args: { p_path: string }; Returns: boolean }
      can_see_visit: { Args: { p_visit: string }; Returns: boolean }
      can_treat_visit: { Args: { p_visit: string }; Returns: boolean }
      cancel_order: { Args: { p_order: string }; Returns: string }
      cancel_preorder: { Args: { p_id: string }; Returns: undefined }
      care_feedback_summary: {
        Args: { p_profiles: string[] }
        Returns: {
          average: number
          profile_id: string
          ratings: number
        }[]
      }
      caregiver_display_name: { Args: { p_user: string }; Returns: string }
      caregiver_patients: {
        Args: never
        Returns: {
          accepted_at: string
          link_id: string
          patient_name: string
          see_appointments: boolean
          see_doses: boolean
          see_readings: boolean
        }[]
      }
      caregiver_view: { Args: { p_link: string }; Returns: Json }
      claim_claude_read: { Args: { p_draft: string }; Returns: boolean }
      claim_vital_delivery: {
        Args: { p_day: string; p_user: string }
        Returns: boolean
      }
      claude_read_limit_of: { Args: { p_business: string }; Returns: number }
      claude_read_month: { Args: never; Returns: string }
      close_care_inquiry: { Args: { p_id: string }; Returns: undefined }
      check_my_pin: { Args: { p_pin: string }; Returns: Json }
      confirm_handover: {
        Args: { p_code: string; p_kind: string; p_ref: string }
        Returns: Json
      }
      confirm_chemist_capture: {
        Args: { p_details: Json; p_id: string; p_verified: boolean }
        Returns: string
      }
      create_caregiver_invite: {
        Args: {
          p_appointments: boolean
          p_doses: boolean
          p_label: string
          p_readings: boolean
        }
        Returns: string
      }
      create_my_workspace: {
        Args: { p_kind: string; p_name: string }
        Returns: string
      }
      create_trade_invite: { Args: { p_distributor: string }; Returns: string }
      create_wa_link_code: { Args: never; Returns: string }
      decide_return: {
        Args: {
          p_accept: boolean
          p_credit: number
          p_id: string
          p_note: string
        }
        Returns: string
      }
      end_caregiver: { Args: { p_id: string }; Returns: undefined }
      find_capture_photos: {
        Args: { p_business: string }
        Returns: {
          created_at: string
          details: Json
          id: string
          operation: string
          own: boolean
          photos: Json
        }[]
      }
      get_connect_contacts: {
        Args: { p_limit?: number; p_search?: string }
        Returns: {
          contact_group: string
          contact_id: string
          district: string
          name: string
          phone: string
        }[]
      }
      hospital_file_ok: {
        Args: { p_name: string; p_write: boolean }
        Returns: boolean
      }
      import_distributor_stock: {
        Args: {
          p_distributor: string
          p_file_name: string
          p_rows: Json
          p_sha: string
        }
        Returns: string
      }
      in_department: { Args: { p_department: string }; Returns: boolean }
      in_department_kind: {
        Args: { p_business: string; p_kind: string }
        Returns: boolean
      }
      is_active_trade_link: {
        Args: { p_chemist: string; p_distributor: string }
        Returns: boolean
      }
      is_business_admin: { Args: { p_business: string }; Returns: boolean }
      handover_done: {
        Args: { p_kind: string; p_refs: string[] }
        Returns: { confirmed_at: string; ref_id: string }[]
      }
      is_business_member: { Args: { p_business: string }; Returns: boolean }
      is_hospital_manager: { Args: { p_business: string }; Returns: boolean }
      is_platform_owner: { Args: never; Returns: boolean }
      join_shop: {
        Args: { p_code: string; p_consent: boolean }
        Returns: string
      }
      ka_announce: {
        Args: {
          p_from: string
          p_key: string
          p_leaves_at: string
          p_phone: string
          p_to: string
        }
        Returns: string
      }
      ka_announcements: {
        Args: { p_key: string }
        Returns: {
          created_at: string
          from_place: string
          id: string
          leaves_at: string
          mine: boolean
          phone: string
          to_place: string
        }[]
      }
      ka_cancel_announcement: {
        Args: { p_id: string; p_key: string }
        Returns: boolean
      }
      ka_cancel_trip: {
        Args: { p_id: string; p_key: string }
        Returns: boolean
      }
      ka_device: { Args: { p_key: string }; Returns: string }
      ka_join: {
        Args: {
          p_key: string
          p_letters: string
          p_name: string
          p_role: string
        }
        Returns: string
      }
      ka_me: {
        Args: { p_key: string }
        Returns: {
          code: string
          name: string
          role: string
        }[]
      }
      ka_members: {
        Args: never
        Returns: {
          code: string
          joined_at: string
          name: string
          role: string
        }[]
      }
      ka_move_trip: {
        Args: { p_id: string; p_key: string; p_lat: number; p_lng: number }
        Returns: boolean
      }
      ka_post_trip: {
        Args: {
          p_key: string
          p_lat: number
          p_lng: number
          p_phone: string
          p_to: string
        }
        Returns: string
      }
      ka_trips: {
        Args: { p_key: string }
        Returns: {
          created_at: string
          expires_at: string
          id: string
          lat: number
          lng: number
          located_at: string
          mine: boolean
          phone: string
          to_place: string
        }[]
      }
      leave_shop: { Args: { p_business: string }; Returns: undefined }
      list_business_plans: {
        Args: never
        Returns: {
          business_id: string
          business_name: string
          kind: string
          plan: string
          premium_until: string
        }[]
      }
      list_business_staff: {
        Args: { p_business: string }
        Returns: {
          created_at: string
          email: string
          full_name: string
          role: string
          user_id: string
        }[]
      }
      list_capture_reviews: {
        Args: { p_state?: string }
        Returns: {
          business_id: string
          details: Json
          id: string
          own_submission: boolean
          photos: Json
          recorded_at: string
          review_note: string
          review_state: string
          reviewed_at: string
          shop_name: string
          stock: Json
          submitted_by: string
          submitter_name: string
        }[]
      }
      list_care_announcements: {
        Args: never
        Returns: {
          body: string
          business_id: string
          contact_phone: string
          created_at: string
          ends_on: string
          id: string
          kind: string
          publisher: string
          publisher_kind: string
          starts_on: string
          title: string
          town: string
        }[]
      }
      list_care_profiles_for_review: {
        Args: never
        Returns: {
          current: boolean
          district: string
          id: string
          kind: string
          name: string
          note: string
          phone: string
          specialty: string
          town: string
          updated_at: string
          verified_at: string
        }[]
      }
      list_claude_read_shares: {
        Args: never
        Returns: {
          business_id: string
          monthly_limit: number
          shop_name: string
          used: number
        }[]
      }
      list_distributor_stock_for_chemist: {
        Args: { p_chemist: string; p_distributor: string; p_search: string }
        Returns: {
          available_qty: number
          distributor_id: string
          distributor_name: string
          has_stock: boolean
          inventory_id: string
          product_name: string
          reported_at: string
          updated_at: string
          visibility_mode: string
        }[]
      }
      list_distributor_stock_sharing: {
        Args: { p_distributor: string }
        Returns: {
          chemist_id: string
          chemist_name: string
          link_id: string
          updated_at: string
          visibility_mode: string
        }[]
      }
      list_my_preorders: {
        Args: never
        Returns: {
          business_id: string
          created_at: string
          id: string
          items: Json
          note: string
          shop_name: string
          shop_reply: string
          status: string
          updated_at: string
        }[]
      }
      list_my_record_shares: {
        Args: never
        Returns: {
          business_id: string
          created_at: string
          expires_at: string
          id: string
          last_viewed_at: string
          live: boolean
          record_id: string
          shop_name: string
          view_count: number
        }[]
      }
      list_my_shops: {
        Args: never
        Returns: {
          business_id: string
          joined_at: string
          shop_name: string
          status: string
        }[]
      }
      list_order_items_for_party: {
        Args: { p_business: string; p_order_ids: string[] }
        Returns: {
          batch: string
          confirmed_qty: number
          confirmed_rate: number
          expiry_date: string
          gst_percent: number
          id: string
          inventory_id: string
          order_id: string
          product_name: string
          requested_qty: number
        }[]
      }
      list_shop_preorders: {
        Args: { p_business: string }
        Returns: {
          created_at: string
          id: string
          items: Json
          note: string
          patient_name: string
          patient_phone: string
          shop_reply: string
          status: string
          updated_at: string
        }[]
      }
      list_shop_shared_records: {
        Args: { p_business: string }
        Returns: {
          expires_at: string
          kind: string
          patient_name: string
          record_date: string
          share_id: string
          title: string
          view_count: number
        }[]
      }
      list_trade_invites: {
        Args: { p_distributor: string }
        Returns: {
          chemist_name: string
          code: string
          created_at: string
          expires_at: string
          used_at: string
        }[]
      }
      list_trade_links: {
        Args: { p_business: string }
        Returns: {
          created_at: string
          i_am: string
          link_id: string
          partner_id: string
          partner_name: string
          status: string
        }[]
      }
      mark_staff_attendance: {
        Args: {
          p_business: string
          p_day: string
          p_mark: string
          p_reason: string
          p_staff: string
        }
        Returns: string
      }
      member_role: { Args: { p_business: string }; Returns: string }
      my_pin: { Args: never; Returns: Json }
      my_handover_code: {
        Args: { p_kind: string; p_ref: string }
        Returns: Json
      }
      my_business_plan: {
        Args: { p_business: string }
        Returns: {
          plan: string
          premium_until: string
        }[]
      }
      my_claude_read_share: {
        Args: { p_business: string }
        Returns: {
          monthly_limit: number
          used: number
        }[]
      }
      new_join_code: { Args: never; Returns: string }
      open_shared_record: { Args: { p_share: string }; Returns: string }
      order_bill_totals: {
        Args: { p_order: string }
        Returns: {
          grand_total: number
          subtotal: number
          tax: number
          unpriced_lines: number
        }[]
      }
      owner_switch_module: { Args: { p_role: string }; Returns: string }
      party_ledger_summary: {
        Args: { p_chemist: string; p_distributor: string }
        Returns: {
          billed: number
          credited: number
          outstanding: number
          paid: number
        }[]
      }
      preview_caregiver_invite: {
        Args: { p_code: string }
        Returns: {
          label: string
          patient_name: string
          see_appointments: boolean
          see_doses: boolean
          see_readings: boolean
        }[]
      }
      preview_join_code: {
        Args: { p_code: string }
        Returns: {
          business_id: string
          shop_name: string
        }[]
      }
      publish_care_announcement: {
        Args: {
          p_body: string
          p_business: string
          p_ends_on: string
          p_kind: string
          p_phone: string
          p_starts_on: string
          p_title: string
          p_town: string
        }
        Returns: string
      }
      receive_order: {
        Args: { p_lines: Json; p_note: string; p_order: string }
        Returns: number
      }
      record_bill: {
        Args: {
          p_bill_number: string
          p_file_path: string
          p_order: string
          p_subtotal: number
          p_tax: number
        }
        Returns: string
      }
      record_bill_from_order: {
        Args: { p_bill_number: string; p_file_path: string; p_order: string }
        Returns: string
      }
      record_payment: {
        Args: {
          p_amount: number
          p_chemist: string
          p_distributor: string
          p_method: string
          p_note: string
          p_paid_on: string
          p_reference: string
        }
        Returns: string
      }
      record_stock_movement: {
        Args: {
          p_entry: string
          p_invoice: string
          p_kind: string
          p_on: string
          p_party: string
          p_qty: number
          p_rate: number
        }
        Returns: number
      }
      remove_business_member: {
        Args: { p_business: string; p_user: string }
        Returns: string
      }
      reply_care_inquiry: {
        Args: { p_id: string; p_reply: string }
        Returns: undefined
      }
      request_pilot_access: {
        Args: {
          p_city?: string
          p_name: string
          p_phone?: string
          p_referred_by?: string
          p_role: string
        }
        Returns: boolean
      }
      request_trade_link: {
        Args: { p_chemist: string; p_distributor: string }
        Returns: string
      }
      respond_order: {
        Args: { p_items: Json; p_order: string; p_reject: boolean }
        Returns: string
      }
      respond_preorder: {
        Args: { p_id: string; p_reply: string; p_status: string }
        Returns: undefined
      }
      respond_trade_link: {
        Args: { p_accept: boolean; p_link: string }
        Returns: string
      }
      review_chemist_capture: {
        Args: { p_approve: boolean; p_id: string; p_note?: string }
        Returns: string
      }
      revoke_record_share: { Args: { p_share: string }; Returns: undefined }
      rotate_shop_join_code: { Args: { p_business: string }; Returns: string }
      rxf_push_reminders_tick: { Args: never; Returns: undefined }
      save_care_listing: {
        Args: {
          p_address: string
          p_district: string
          p_home_collection: boolean
          p_id: string
          p_kind: string
          p_name: string
          p_open_24x7: boolean
          p_phone: string
          p_services: string
          p_timings: string
          p_town: string
        }
        Returns: string
      }
      save_chemist_capture: {
        Args: {
          p_business: string
          p_details: Json
          p_id: string
          p_operation: string
          p_photos: Json
        }
        Returns: string
      }
      send_care_inquiry: {
        Args: {
          p_contact: string
          p_id: string
          p_kind: string
          p_message: string
          p_profile: string
          p_rating: number
          p_topic: string
        }
        Returns: string
      }
      send_return: {
        Args: {
          p_chemist: string
          p_distributor: string
          p_entry: string
          p_note: string
          p_qty: number
          p_reason: string
        }
        Returns: string
      }
      set_business_member_role: {
        Args: { p_business: string; p_role: string; p_user: string }
        Returns: string
      }
      set_business_plan: {
        Args: { p_business: string; p_plan: string; p_until?: string }
        Returns: string
      }
      set_care_listing_active: {
        Args: { p_active: boolean; p_id: string }
        Returns: undefined
      }
      set_care_listing_verified: {
        Args: { p_id: string; p_note: string; p_verified: boolean }
        Returns: undefined
      }
      set_care_profile_verified: {
        Args: { p_note: string; p_profile: string; p_verified: boolean }
        Returns: undefined
      }
      set_caregiver_permissions: {
        Args: {
          p_appointments: boolean
          p_doses: boolean
          p_id: string
          p_readings: boolean
        }
        Returns: undefined
      }
      set_claude_read_limit: {
        Args: { p_business: string; p_limit: number }
        Returns: number
      }
      set_distributor_stock_visibility: {
        Args: { p_link: string; p_mode: string }
        Returns: string
      }
      set_order_item_rates: {
        Args: { p_items: Json; p_order: string }
        Returns: undefined
      }
      seva_add_item: {
        Args: { p_key: string; p_kind: string; p_label: string; p_side: string }
        Returns: string
      }
      seva_bad_words: { Args: { p: string }; Returns: boolean }
      seva_catalog: { Args: never; Returns: Json }
      seva_find: {
        Args: { p_lat: number; p_lng: number; p_service: string }
        Returns: {
          area: string
          code: string
          km: number
          name: string
          phone: string
        }[]
      }
      seva_free_today: {
        Args: { p_key: string; p_on: boolean }
        Returns: string
      }
      seva_join: { Args: { p_key: string; p_name: string }; Returns: string }
      seva_listing_set: {
        Args: {
          p_item: string
          p_key: string
          p_kind: string
          p_on: boolean
          p_side: string
        }
        Returns: undefined
      }
      seva_lookup: {
        Args: { p_code: string }
        Returns: {
          area: string
          available: boolean
          code: string
          name: string
          offers: string[]
          phone: string
        }[]
      }
      seva_me: {
        Args: { p_key: string }
        Returns: {
          area: string
          available: boolean
          code: string
          name: string
          offers: string[]
          phone: string
        }[]
      }
      seva_my_listings: {
        Args: { p_key: string }
        Returns: {
          item: string
          kind: string
          side: string
        }[]
      }
      seva_people: {
        Args: {
          p_item: string
          p_kind: string
          p_lat: number
          p_lng: number
          p_side: string
        }
        Returns: {
          area: string
          code: string
          km: number
          name: string
          phone: string
        }[]
      }
      seva_profile: {
        Args: {
          p_area: string
          p_key: string
          p_lat: number
          p_lng: number
          p_phone: string
        }
        Returns: undefined
      }
      seva_update: {
        Args: {
          p_area: string
          p_available: boolean
          p_key: string
          p_lat: number
          p_lng: number
          p_offers: string[]
          p_phone: string
        }
        Returns: undefined
      }
      seva_wa_join: {
        Args: { p_area: string; p_key: string; p_name: string; p_phone: string }
        Returns: string
      }
      seva_wa_me: {
        Args: { p_key: string }
        Returns: {
          area: string
          code: string
          free_today: boolean
          name: string
        }[]
      }
      seva_wa_people: {
        Args: {
          p_item: string
          p_kind: string
          p_limit: number
          p_side: string
        }
        Returns: {
          area: string
          code: string
          free_today: boolean
          name: string
          phone: string
        }[]
      }
      share_is_live: {
        Args: {
          s: Database["public"]["Tables"]["patient_record_shares"]["Row"]
        }
        Returns: boolean
      }
      share_record: {
        Args: {
          p_business: string
          p_consent: boolean
          p_days: number
          p_record: string
        }
        Returns: string
      }
      shop_join_code: { Args: { p_business: string }; Returns: string }
      staff_billing_activity: {
        Args: { p_business: string; p_from: string; p_to: string }
        Returns: {
          bills: number
          day: string
          first_at: string
          last_at: string
          user_id: string
        }[]
      }
      submit_order: {
        Args: {
          p_chemist: string
          p_distributor: string
          p_items: Json
          p_note: string
          p_request: string
        }
        Returns: string
      }
      submit_preorder: {
        Args: {
          p_business: string
          p_items: Json
          p_note: string
          p_request: string
        }
        Returns: string
      }
      take_back_return: { Args: { p_id: string }; Returns: number }
      ttr_move: {
        Args: { p_id: string; p_lat: number; p_lng: number }
        Returns: boolean
      }
      unlink_my_whatsapp: { Args: never; Returns: boolean }
      voice_expiry_by_month: {
        Args: { p_business: string }
        Returns: {
          expiry_month: string
          mrp_value: number
          pcs: number
          products: number
        }[]
      }
      voice_expiry_summary: {
        Args: { p_business: string }
        Returns: {
          mrp_value: number
          pcs: number
          products: number
          segment: string
          sort_order: number
          unknown_value_rows: number
        }[]
      }
      voice_movement_totals: {
        Args: { p_business: string; p_from: string; p_to: string }
        Returns: {
          kind: string
          lines: number
          pcs: number
          unknown_rate_lines: number
          value: number
        }[]
      }
      voice_product_stock: {
        Args: { p_business: string; p_name: string }
        Returns: {
          batch: string
          bin: string
          expiry_date: string
          mrp: number
          pack: string
          product_name: string
          quantity: number
        }[]
      }
      void_shop_record: {
        Args: { p_id: string; p_reason: string; p_table: string }
        Returns: undefined
      }
      wa_act_as: { Args: { p_number: string }; Returns: string }
      wa_add_record: {
        Args: {
          p_kind: string
          p_number: string
          p_path: string
          p_record: string
          p_title: string
        }
        Returns: string
      }
      wa_claim_link: {
        Args: { p_code: string; p_number: string }
        Returns: string
      }
      wa_my_shops: {
        Args: { p_number: string }
        Returns: {
          business_id: string
          phone: string
          shop_name: string
        }[]
      }
      wa_save_items: {
        Args: { p_items: Json; p_number: string }
        Returns: Json
      }
      wa_set_saved_category: {
        Args: { p_category: string; p_ids: string[]; p_number: string }
        Returns: number
      }
      wa_submit_preorder: {
        Args: {
          p_business: string
          p_items: Json
          p_number: string
          p_request: string
        }
        Returns: string
      }
      wa_unlink_number: { Args: { p_number: string }; Returns: boolean }
      wa_whoami: {
        Args: { p_number: string }
        Returns: {
          first_name: string
          linked: boolean
          user_id: string
        }[]
      }
      withdraw_care_announcement: { Args: { p_id: string }; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
