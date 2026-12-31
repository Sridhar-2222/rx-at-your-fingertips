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
      agent_api_cost_log: {
        Row: {
          cost_inr: number
          cost_usd: number
          created_at: string
          fx_rate_inr: number
          id: string
          input_tokens: number
          message_id: string | null
          model: string
          output_tokens: number
          provider: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          cost_inr: number
          cost_usd: number
          created_at?: string
          fx_rate_inr: number
          id?: string
          input_tokens: number
          message_id?: string | null
          model: string
          output_tokens: number
          provider: string
          thread_id: string
        }
        Update: {
          cost_inr?: number
          cost_usd?: number
          created_at?: string
          fx_rate_inr?: number
          id?: string
          input_tokens?: number
          message_id?: string | null
          model?: string
          output_tokens?: number
          provider?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_api_cost_log_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "agent_dialogue_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_api_cost_log_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "agent_dialogue_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_dialogue_attachments: {
        Row: {
          created_at: string
          file_name: string
          id: string
          message_id: string
          mime_type: string | null
          size_bytes: number | null
          storage_path: string | null
          vault_document_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          id?: string
          message_id: string
          mime_type?: string | null
          size_bytes?: number | null
          storage_path?: string | null
          vault_document_id?: string | null
        }
        Update: {
          created_at?: string
          file_name?: string
          id?: string
          message_id?: string
          mime_type?: string | null
          size_bytes?: number | null
          storage_path?: string | null
          vault_document_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_dialogue_attachments_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "agent_dialogue_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_dialogue_messages: {
        Row: {
          approval_state: string
          approved_at: string | null
          approved_by: string | null
          body: string
          cost_inr: number
          created_at: string
          id: string
          input_tokens: number
          output_tokens: number
          owner_note: string | null
          reply_to_id: string | null
          sender_code: string
          sender_role: string
          status: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          approval_state?: string
          approved_at?: string | null
          approved_by?: string | null
          body: string
          cost_inr?: number
          created_at?: string
          id?: string
          input_tokens?: number
          output_tokens?: number
          owner_note?: string | null
          reply_to_id?: string | null
          sender_code: string
          sender_role: string
          status?: string
          thread_id: string
        }
        Update: {
          approval_state?: string
          approved_at?: string | null
          approved_by?: string | null
          body?: string
          cost_inr?: number
          created_at?: string
          id?: string
          input_tokens?: number
          output_tokens?: number
          owner_note?: string | null
          reply_to_id?: string | null
          sender_code?: string
          sender_role?: string
          status?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_dialogue_messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "agent_dialogue_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_dialogue_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "agent_dialogue_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_dialogue_threads: {
        Row: {
          business_id: string
          created_at: string
          created_by: string | null
          id: string
          max_budget_inr: number
          project_code: string
          require_approval_between_turns: boolean
          spent_inr: number
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          max_budget_inr?: number
          project_code?: string
          require_approval_between_turns?: boolean
          spent_inr?: number
          status?: string
          title: string
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          max_budget_inr?: number
          project_code?: string
          require_approval_between_turns?: boolean
          spent_inr?: number
          status?: string
          title?: string
        }
        Relationships: []
      }
      ananda_room: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          game: number
          host: string
          kids: boolean
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          expires_at?: string
          game: number
          host: string
          kids?: boolean
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          game?: number
          host?: string
          kids?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "ananda_room_host_fkey"
            columns: ["host"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      ananda_room_member: {
        Row: {
          code: string
          joined_at: string
          name: string
          phone_e164: string
        }
        ComputedFields: never
        Insert: {
          code: string
          joined_at?: string
          name: string
          phone_e164: string
        }
        Update: {
          code?: string
          joined_at?: string
          name?: string
          phone_e164?: string
        }
        Relationships: [
          {
            foreignKeyName: "ananda_room_member_code_fkey"
            columns: ["code"]
            isOneToOne: false
            referencedRelation: "ananda_room"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "ananda_room_member_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      ananda_room_move: {
        Row: {
          at: string
          body: string
          code: string
          id: string
          name: string
          phone_e164: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          body: string
          code: string
          id: string
          name: string
          phone_e164: string
        }
        Update: {
          at?: string
          body?: string
          code?: string
          id?: string
          name?: string
          phone_e164?: string
        }
        Relationships: [
          {
            foreignKeyName: "ananda_room_move_code_fkey"
            columns: ["code"]
            isOneToOne: false
            referencedRelation: "ananda_room"
            referencedColumns: ["code"]
          },
        ]
      }
      app_testers: {
        Row: {
          added_at: string
          added_by: string | null
          label: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          added_by?: string | null
          label?: string
          user_id: string
        }
        Update: {
          added_at?: string
          added_by?: string | null
          label?: string
          user_id?: string
        }
        Relationships: []
      }
      au_jobs: {
        Row: {
          attempts: number | null
          audio_seconds: number | null
          chars_used: number | null
          created_at: string | null
          dedup_key: string | null
          error: string | null
          hospital_id: string | null
          id: string
          input_path: string | null
          input_text: string | null
          is_test: boolean | null
          kind: string
          lang: string | null
          max_attempts: number | null
          output_path: string | null
          output_text: string | null
          patient_phone: string | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number | null
          audio_seconds?: number | null
          chars_used?: number | null
          created_at?: string | null
          dedup_key?: string | null
          error?: string | null
          hospital_id?: string | null
          id?: string
          input_path?: string | null
          input_text?: string | null
          is_test?: boolean | null
          kind: string
          lang?: string | null
          max_attempts?: number | null
          output_path?: string | null
          output_text?: string | null
          patient_phone?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          attempts?: number | null
          audio_seconds?: number | null
          chars_used?: number | null
          created_at?: string | null
          dedup_key?: string | null
          error?: string | null
          hospital_id?: string | null
          id?: string
          input_path?: string | null
          input_text?: string | null
          is_test?: boolean | null
          kind?: string
          lang?: string | null
          max_attempts?: number | null
          output_path?: string | null
          output_text?: string | null
          patient_phone?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          business_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          entity_type: string
          id: number
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          business_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type: string
          id?: never
        }
        Update: {
          action?: string
          actor_id?: string | null
          business_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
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
      auto_devices: {
        Row: {
          created_at: string
          driver_id: string | null
          id: string
          key_hash: string
          last_seen_at: string
          passenger_id: string | null
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          driver_id?: string | null
          id?: string
          key_hash: string
          last_seen_at?: string
          passenger_id?: string | null
          role: string
        }
        Update: {
          created_at?: string
          driver_id?: string | null
          id?: string
          key_hash?: string
          last_seen_at?: string
          passenger_id?: string | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "auto_devices_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auto_devices_passenger_id_fkey"
            columns: ["passenger_id"]
            isOneToOne: false
            referencedRelation: "auto_passengers"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_passengers: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          pair_code: string | null
          pair_fails: number
          phone: string
          pin: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          pair_code?: string | null
          pair_fails?: number
          phone: string
          pin?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          pair_code?: string | null
          pair_fails?: number
          phone?: string
          pin?: string
        }
        Relationships: []
      }
      auto_places: {
        Row: {
          active: boolean
          en: string
          key: string
          lat: number
          lng: number
          note: string | null
          te: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          en: string
          key: string
          lat: number
          lng: number
          note?: string | null
          te: string
        }
        Update: {
          active?: boolean
          en?: string
          key?: string
          lat?: number
          lng?: number
          note?: string | null
          te?: string
        }
        Relationships: []
      }
      auto_test_phones: {
        Row: {
          created_at: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          phone: string
        }
        Update: {
          created_at?: string
          phone?: string
        }
        Relationships: []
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
        ComputedFields: never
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
      bo_interests: {
        Row: {
          created_at: string
          id: string
          name: string | null
          phone: string
          post_id: string
          shared: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name?: string | null
          phone: string
          post_id: string
          shared?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          name?: string | null
          phone?: string
          post_id?: string
          shared?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "bo_interests_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "bo_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      bo_posts: {
        Row: {
          body: string | null
          created_at: string
          draft_until: string
          expires_at: string | null
          id: string
          kind: string
          phone: string
          poster_name: string | null
          status: string
          village: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          draft_until?: string
          expires_at?: string | null
          id?: string
          kind: string
          phone: string
          poster_name?: string | null
          status?: string
          village?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          draft_until?: string
          expires_at?: string | null
          id?: string
          kind?: string
          phone?: string
          poster_name?: string | null
          status?: string
          village?: string | null
        }
        Relationships: []
      }
      bot_assets: {
        Row: {
          content: string
          id: string
          media_at: string | null
          media_id: string | null
          mime: string
        }
        ComputedFields: never
        Insert: {
          content: string
          id: string
          media_at?: string | null
          media_id?: string | null
          mime: string
        }
        Update: {
          content?: string
          id?: string
          media_at?: string | null
          media_id?: string | null
          mime?: string
        }
        Relationships: []
      }
      bot_code_store: {
        Row: {
          content: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          id: string
          updated_at?: string
        }
        Update: {
          content?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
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
        ComputedFields: never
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
          brand: string | null
          colour: string | null
          created_at: string
          fabric: string | null
          id: string
          name: string
          name_te: string | null
          note: string | null
          photo_path: string | null
          price_paise: number | null
          section: string
          shop_id: string
          size: string | null
          unit: string | null
          updated_at: string
          wa_media_expires: string | null
          wa_media_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          brand?: string | null
          colour?: string | null
          created_at?: string
          fabric?: string | null
          id?: string
          name: string
          name_te?: string | null
          note?: string | null
          photo_path?: string | null
          price_paise?: number | null
          section: string
          shop_id: string
          size?: string | null
          unit?: string | null
          updated_at?: string
          wa_media_expires?: string | null
          wa_media_id?: string | null
        }
        Update: {
          active?: boolean
          brand?: string | null
          colour?: string | null
          created_at?: string
          fabric?: string | null
          id?: string
          name?: string
          name_te?: string | null
          note?: string | null
          photo_path?: string | null
          price_paise?: number | null
          section?: string
          shop_id?: string
          size?: string | null
          unit?: string | null
          updated_at?: string
          wa_media_expires?: string | null
          wa_media_id?: string | null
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
          customer_id: string | null
          customer_name: string | null
          customer_wa: string | null
          id: string
          note: string | null
          phone: string | null
          product_id: string | null
          shop_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          customer_wa?: string | null
          id?: string
          note?: string | null
          phone?: string | null
          product_id?: string | null
          shop_id: string
          status?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          customer_wa?: string | null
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
          about: string | null
          active: boolean
          area: string | null
          created_at: string
          id: string
          kind: string
          name: string
          name_te: string | null
          owner_id: string | null
          owner_phone: string | null
          owner_wa: string | null
          via: string
          word: string
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          active?: boolean
          area?: string | null
          created_at?: string
          id?: string
          kind?: string
          name: string
          name_te?: string | null
          owner_id?: string | null
          owner_phone?: string | null
          owner_wa?: string | null
          via?: string
          word: string
        }
        Update: {
          about?: string | null
          active?: boolean
          area?: string | null
          created_at?: string
          id?: string
          kind?: string
          name?: string
          name_te?: string | null
          owner_id?: string | null
          owner_phone?: string | null
          owner_wa?: string | null
          via?: string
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      bz_app_owners: {
        Row: {
          added_at: string
          biz_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          biz_id: string
          user_id: string
        }
        Update: {
          added_at?: string
          biz_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bz_app_owners_biz_id_fkey"
            columns: ["biz_id"]
            isOneToOne: false
            referencedRelation: "bz_businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      bz_businesses: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          held: boolean
          id: string
          kind: string
          live_cap: number
          live_voice: boolean
          name: string
          self_registered: boolean
          word: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          held?: boolean
          id?: string
          kind: string
          live_cap?: number
          live_voice?: boolean
          name: string
          self_registered?: boolean
          word: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          held?: boolean
          id?: string
          kind?: string
          live_cap?: number
          live_voice?: boolean
          name?: string
          self_registered?: boolean
          word?: string
        }
        Relationships: []
      }
      bz_kb: {
        Row: {
          active: boolean
          biz_id: string
          body: string
          created_at: string
          id: number
          keywords: string[]
          title: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          biz_id: string
          body: string
          created_at?: string
          id?: number
          keywords?: string[]
          title: string
          topic: string
        }
        Update: {
          active?: boolean
          biz_id?: string
          body?: string
          created_at?: string
          id?: number
          keywords?: string[]
          title?: string
          topic?: string
        }
        Relationships: [
          {
            foreignKeyName: "bz_kb_biz_id_fkey"
            columns: ["biz_id"]
            isOneToOne: false
            referencedRelation: "bz_businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      bz_leads: {
        Row: {
          biz_id: string
          created_at: string
          day: string
          dedupe_key: string
          id: number
          kind: string
          phone: string
          status: string
          text: string
        }
        ComputedFields: never
        Insert: {
          biz_id: string
          created_at?: string
          day?: string
          dedupe_key: string
          id?: number
          kind: string
          phone: string
          status?: string
          text: string
        }
        Update: {
          biz_id?: string
          created_at?: string
          day?: string
          dedupe_key?: string
          id?: number
          kind?: string
          phone?: string
          status?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "bz_leads_biz_id_fkey"
            columns: ["biz_id"]
            isOneToOne: false
            referencedRelation: "bz_businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      bz_live_usage: {
        Row: {
          biz_id: string
          day: string
          sessions: number
        }
        ComputedFields: never
        Insert: {
          biz_id: string
          day: string
          sessions?: number
        }
        Update: {
          biz_id?: string
          day?: string
          sessions?: number
        }
        Relationships: [
          {
            foreignKeyName: "bz_live_usage_biz_id_fkey"
            columns: ["biz_id"]
            isOneToOne: false
            referencedRelation: "bz_businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      bz_private: {
        Row: {
          biz_id: string
          body: string
          key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          biz_id: string
          body: string
          key: string
          updated_at?: string
        }
        Update: {
          biz_id?: string
          body?: string
          key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bz_private_biz_id_fkey"
            columns: ["biz_id"]
            isOneToOne: false
            referencedRelation: "bz_businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      bz_reports: {
        Row: {
          biz_id: string
          created_at: string
          day: string
          dedupe_key: string
          id: number
          kind: string
          note: string
          paise: number | null
          phone: string
        }
        ComputedFields: never
        Insert: {
          biz_id: string
          created_at?: string
          day?: string
          dedupe_key: string
          id?: number
          kind: string
          note: string
          paise?: number | null
          phone: string
        }
        Update: {
          biz_id?: string
          created_at?: string
          day?: string
          dedupe_key?: string
          id?: number
          kind?: string
          note?: string
          paise?: number | null
          phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "bz_reports_biz_id_fkey"
            columns: ["biz_id"]
            isOneToOne: false
            referencedRelation: "bz_businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      bz_staff: {
        Row: {
          biz_id: string
          created_at: string
          phone: string
          role: string
        }
        ComputedFields: never
        Insert: {
          biz_id: string
          created_at?: string
          phone: string
          role: string
        }
        Update: {
          biz_id?: string
          created_at?: string
          phone?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "bz_staff_biz_id_fkey"
            columns: ["biz_id"]
            isOneToOne: false
            referencedRelation: "bz_businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      bz_state: {
        Row: {
          phone: string
          state: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          phone: string
          state: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          phone?: string
          state?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      bz_tts_usage: {
        Row: {
          chars: number
          day: string
        }
        ComputedFields: never
        Insert: {
          chars?: number
          day: string
        }
        Update: {
          chars?: number
          day?: string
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
          details: NonNullable<Json>
          id: string
          operation: string
          photos: NonNullable<Json>
          recorded_at: string | null
          review_note: string | null
          review_state: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          consent_at?: string
          created_at?: string
          created_by?: string
          details?: NonNullable<Json>
          id: string
          operation: string
          photos?: NonNullable<Json>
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
          details?: NonNullable<Json>
          id?: string
          operation?: string
          photos?: NonNullable<Json>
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
      chemist_page: {
        Row: {
          address: string | null
          business_id: string
          contacts: NonNullable<Json>
          hours: string | null
          phone: string | null
          services: string[]
          title: string | null
          updated_at: string
          updated_by: string | null
          videos: NonNullable<Json>
          welcome_en: string | null
          welcome_te: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          business_id: string
          contacts?: NonNullable<Json>
          hours?: string | null
          phone?: string | null
          services?: string[]
          title?: string | null
          updated_at?: string
          updated_by?: string | null
          videos?: NonNullable<Json>
          welcome_en?: string | null
          welcome_te?: string | null
        }
        Update: {
          address?: string | null
          business_id?: string
          contacts?: NonNullable<Json>
          hours?: string | null
          phone?: string | null
          services?: string[]
          title?: string | null
          updated_at?: string
          updated_by?: string | null
          videos?: NonNullable<Json>
          welcome_en?: string | null
          welcome_te?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chemist_page_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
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
        ComputedFields: never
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
        ComputedFields: never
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
      cu_invite_tries: {
        Row: {
          at: string
          id: number
          who: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: never
          who: string
        }
        Update: {
          at?: string
          id?: never
          who?: string
        }
        Relationships: []
      }
      cu_invites: {
        Row: {
          code_hash: string
          company: string
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          is_test: boolean
          last_used_at: string | null
          max_lists: number
          stopped_at: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          company: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          is_test?: boolean
          last_used_at?: string | null
          max_lists?: number
          stopped_at?: string | null
        }
        Update: {
          code_hash?: string
          company?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          is_test?: boolean
          last_used_at?: string | null
          max_lists?: number
          stopped_at?: string | null
        }
        Relationships: []
      }
      cu_products: {
        Row: {
          age: string | null
          ai_doubt: string | null
          allowed: boolean
          approved: boolean
          check_notes: string[] | null
          check_state: string | null
          company: string | null
          extra: NonNullable<Json>
          form: string | null
          heading: string | null
          id: number
          kind: string | null
          mrp: string | null
          n: number
          name: string | null
          pack: string | null
          product_type: string
          rate: string | null
          salts: string | null
          size: string | null
          sort_mark: string
          strength: string | null
          upload_id: string
        }
        ComputedFields: never
        Insert: {
          age?: string | null
          ai_doubt?: string | null
          allowed?: boolean
          approved?: boolean
          check_notes?: string[] | null
          check_state?: string | null
          company?: string | null
          extra?: NonNullable<Json>
          form?: string | null
          heading?: string | null
          id?: never
          kind?: string | null
          mrp?: string | null
          n: number
          name?: string | null
          pack?: string | null
          product_type: string
          rate?: string | null
          salts?: string | null
          size?: string | null
          sort_mark?: string
          strength?: string | null
          upload_id: string
        }
        Update: {
          age?: string | null
          ai_doubt?: string | null
          allowed?: boolean
          approved?: boolean
          check_notes?: string[] | null
          check_state?: string | null
          company?: string | null
          extra?: NonNullable<Json>
          form?: string | null
          heading?: string | null
          id?: never
          kind?: string | null
          mrp?: string | null
          n?: number
          name?: string | null
          pack?: string | null
          product_type?: string
          rate?: string | null
          salts?: string | null
          size?: string | null
          sort_mark?: string
          strength?: string | null
          upload_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cu_products_upload_id_fkey"
            columns: ["upload_id"]
            isOneToOne: false
            referencedRelation: "cu_uploads"
            referencedColumns: ["id"]
          },
        ]
      }
      cu_settings: {
        Row: {
          id: boolean
          is_open: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          is_open?: boolean
          updated_at?: string
        }
        Update: {
          id?: boolean
          is_open?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      cu_uploads: {
        Row: {
          ai_state: string
          counts: Json | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          file_bytes: number
          file_name: string
          headings: string[]
          id: string
          invite_id: string | null
          list_hash: string
          mobile: string
          product_types: string[]
          row_count: number
          sender_kind: string
          sender_name: string
          status: string
          uploader: string | null
        }
        ComputedFields: never
        Insert: {
          ai_state?: string
          counts?: Json | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          file_bytes: number
          file_name: string
          headings?: string[]
          id?: string
          invite_id?: string | null
          list_hash: string
          mobile: string
          product_types: string[]
          row_count: number
          sender_kind: string
          sender_name: string
          status?: string
          uploader?: string | null
        }
        Update: {
          ai_state?: string
          counts?: Json | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          file_bytes?: number
          file_name?: string
          headings?: string[]
          id?: string
          invite_id?: string | null
          list_hash?: string
          mobile?: string
          product_types?: string[]
          row_count?: number
          sender_kind?: string
          sender_name?: string
          status?: string
          uploader?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cu_uploads_invite_id_fkey"
            columns: ["invite_id"]
            isOneToOne: false
            referencedRelation: "cu_invites"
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      dispatch_settings: {
        Row: {
          confirm_timeout_minutes: number
          gps_fresh_seconds: number
          id: boolean
          location_wait_minutes: number
          max_drivers_pinged: number
          read_fallback_seconds: number
          search_radius_m: number
          search_window_seconds: number
          trip_max_minutes: number
          wa_accept_seconds: number
          wa_loc_fresh_minutes: number
          wa_online_hours: number
          wa_search_window_seconds: number
        }
        ComputedFields: never
        Insert: {
          confirm_timeout_minutes?: number
          gps_fresh_seconds?: number
          id?: boolean
          location_wait_minutes?: number
          max_drivers_pinged?: number
          read_fallback_seconds?: number
          search_radius_m?: number
          search_window_seconds?: number
          trip_max_minutes?: number
          wa_accept_seconds?: number
          wa_loc_fresh_minutes?: number
          wa_online_hours?: number
          wa_search_window_seconds?: number
        }
        Update: {
          confirm_timeout_minutes?: number
          gps_fresh_seconds?: number
          id?: boolean
          location_wait_minutes?: number
          max_drivers_pinged?: number
          read_fallback_seconds?: number
          search_radius_m?: number
          search_window_seconds?: number
          trip_max_minutes?: number
          wa_accept_seconds?: number
          wa_loc_fresh_minutes?: number
          wa_online_hours?: number
          wa_search_window_seconds?: number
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
        ComputedFields: never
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
        ComputedFields: never
        Insert: {
          distributor_id: string
          id?: string
          is_active?: boolean
          normalized_name?: never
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
          normalized_name?: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      driver_pings: {
        Row: {
          destination_name: string | null
          distance_km: number | null
          driver_id: string
          expires_at: string
          id: string
          ping_status: string
          pinged_at: string
          responded_at: string | null
          ride_id: string
          wa_told: string | null
        }
        ComputedFields: never
        Insert: {
          destination_name?: string | null
          distance_km?: number | null
          driver_id: string
          expires_at: string
          id?: string
          ping_status?: string
          pinged_at?: string
          responded_at?: string | null
          ride_id: string
          wa_told?: string | null
        }
        Update: {
          destination_name?: string | null
          distance_km?: number | null
          driver_id?: string
          expires_at?: string
          id?: string
          ping_status?: string
          pinged_at?: string
          responded_at?: string | null
          ride_id?: string
          wa_told?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "driver_pings_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_pings_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "ride_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      drivers: {
        Row: {
          active: boolean
          auto_number: string
          created_at: string
          home_stand: string | null
          id: string
          is_test: boolean
          last_location: unknown
          last_ping_at: string | null
          name: string
          name_te: string | null
          pair_code: string | null
          pair_fails: number
          phone: string
          push_token: string | null
          route_corridor: string | null
          status: string
          user_id: string | null
          wa_loc_at: string | null
          wa_online_until: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          auto_number: string
          created_at?: string
          home_stand?: string | null
          id?: string
          is_test?: boolean
          last_location?: unknown
          last_ping_at?: string | null
          name: string
          name_te?: string | null
          pair_code?: string | null
          pair_fails?: number
          phone: string
          push_token?: string | null
          route_corridor?: string | null
          status?: string
          user_id?: string | null
          wa_loc_at?: string | null
          wa_online_until?: string | null
        }
        Update: {
          active?: boolean
          auto_number?: string
          created_at?: string
          home_stand?: string | null
          id?: string
          is_test?: boolean
          last_location?: unknown
          last_ping_at?: string | null
          name?: string
          name_te?: string | null
          pair_code?: string | null
          pair_fails?: number
          phone?: string
          push_token?: string | null
          route_corridor?: string | null
          status?: string
          user_id?: string | null
          wa_loc_at?: string | null
          wa_online_until?: string | null
        }
        Relationships: []
      }
      drv_home_seen: {
        Row: {
          phone: string
          seen_on: string
        }
        ComputedFields: never
        Insert: {
          phone: string
          seen_on: string
        }
        Update: {
          phone?: string
          seen_on?: string
        }
        Relationships: []
      }
      drv_web_codes: {
        Row: {
          code_hash: string
          created_at: string
          expires_at: string
          phone: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          expires_at?: string
          phone: string
          used_at?: string | null
        }
        Update: {
          code_hash?: string
          created_at?: string
          expires_at?: string
          phone?: string
          used_at?: string | null
        }
        Relationships: []
      }
      drv_web_devices: {
        Row: {
          created_at: string
          expires_at: string
          last_used_at: string
          phone: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          last_used_at?: string
          phone: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          last_used_at?: string
          phone?: string
          token_hash?: string
        }
        Relationships: []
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
        ComputedFields: never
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
      gr_blocks: {
        Row: {
          blocked_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          blocked_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      gr_friend_links: {
        Row: {
          code: string
          created_at: string
          creator_id: string
          display_name: string
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          creator_id: string
          display_name: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          creator_id?: string
          display_name?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: []
      }
      gr_groups: {
        Row: {
          about: string | null
          created_at: string
          created_by: string | null
          frozen_by: string | null
          id: string
          invite_code: string | null
          is_open: boolean
          kind: string
          name: string
          pinned_post: string | null
          topic: string
          town: string | null
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          created_at?: string
          created_by?: string | null
          frozen_by?: string | null
          id?: string
          invite_code?: string | null
          is_open?: boolean
          kind?: string
          name: string
          pinned_post?: string | null
          topic?: string
          town?: string | null
        }
        Update: {
          about?: string | null
          created_at?: string
          created_by?: string | null
          frozen_by?: string | null
          id?: string
          invite_code?: string | null
          is_open?: boolean
          kind?: string
          name?: string
          pinned_post?: string | null
          topic?: string
          town?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gr_groups_pinned_post_fkey"
            columns: ["pinned_post"]
            isOneToOne: false
            referencedRelation: "gr_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      gr_members: {
        Row: {
          display_name: string
          group_id: string
          joined_at: string
          last_read_at: string
          muted: boolean
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          display_name: string
          group_id: string
          joined_at?: string
          last_read_at?: string
          muted?: boolean
          role?: string
          user_id: string
        }
        Update: {
          display_name?: string
          group_id?: string
          joined_at?: string
          last_read_at?: string
          muted?: boolean
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gr_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "gr_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      gr_posts: {
        Row: {
          author_id: string
          body: string | null
          created_at: string
          group_id: string
          hidden: boolean
          hidden_reason: string | null
          id: string
          kind: string
          link_url: string | null
          media_bytes: number | null
          media_path: string | null
          media_type: string | null
          media_until: string | null
          reply_to: string | null
          reports: number
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body?: string | null
          created_at?: string
          group_id: string
          hidden?: boolean
          hidden_reason?: string | null
          id?: string
          kind: string
          link_url?: string | null
          media_bytes?: number | null
          media_path?: string | null
          media_type?: string | null
          media_until?: string | null
          reply_to?: string | null
          reports?: number
        }
        Update: {
          author_id?: string
          body?: string | null
          created_at?: string
          group_id?: string
          hidden?: boolean
          hidden_reason?: string | null
          id?: string
          kind?: string
          link_url?: string | null
          media_bytes?: number | null
          media_path?: string | null
          media_type?: string | null
          media_until?: string | null
          reply_to?: string | null
          reports?: number
        }
        Relationships: [
          {
            foreignKeyName: "gr_posts_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "gr_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_posts_reply_to_fkey"
            columns: ["reply_to"]
            isOneToOne: false
            referencedRelation: "gr_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      gr_reactions: {
        Row: {
          emoji: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          emoji: string
          post_id: string
          user_id: string
        }
        Update: {
          emoji?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gr_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "gr_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      gr_reports: {
        Row: {
          created_at: string
          post_id: string
          reason: string
          reporter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          reason: string
          reporter_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          reason?: string
          reporter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gr_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "gr_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      handover_codes: {
        Row: {
          attempts: number
          code: string | null
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          id: string
          kind: string
          locked_until: string | null
          ref_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          id?: string
          kind: string
          locked_until?: string | null
          ref_id: string
        }
        Update: {
          attempts?: number
          code?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          id?: string
          kind?: string
          locked_until?: string | null
          ref_id?: string
        }
        Relationships: []
      }
      hj_edit_links: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          wa_number: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          expires_at?: string
          wa_number: string
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          wa_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "hj_edit_links_wa_number_fkey"
            columns: ["wa_number"]
            isOneToOne: false
            referencedRelation: "hj_wa_profiles"
            referencedColumns: ["wa_number"]
          },
        ]
      }
      hj_login_links: {
        Row: {
          code_hash: string
          contact_name: string | null
          created_at: string
          expires_at: string
          role: string
          used_at: string | null
          wa_number: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          contact_name?: string | null
          created_at?: string
          expires_at?: string
          role: string
          used_at?: string | null
          wa_number: string
        }
        Update: {
          code_hash?: string
          contact_name?: string | null
          created_at?: string
          expires_at?: string
          role?: string
          used_at?: string | null
          wa_number?: string
        }
        Relationships: []
      }
      hj_used_codes: {
        Row: {
          code: string
          used_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          used_at?: string
        }
        Update: {
          code?: string
          used_at?: string
        }
        Relationships: []
      }
      hj_wa_applications: {
        Row: {
          created_at: string
          id: string
          job_id: string
          seeker_number: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          job_id: string
          seeker_number: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          job_id?: string
          seeker_number?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hj_wa_applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "hj_wa_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      hj_wa_jobs: {
        Row: {
          closes_at: string
          code: string
          created_at: string
          employer_number: string
          id: string
          note: string
          pay: string
          place: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          closes_at?: string
          code?: string
          created_at?: string
          employer_number: string
          id?: string
          note?: string
          pay?: string
          place: string
          status?: string
          title: string
        }
        Update: {
          closes_at?: string
          code?: string
          created_at?: string
          employer_number?: string
          id?: string
          note?: string
          pay?: string
          place?: string
          status?: string
          title?: string
        }
        Relationships: []
      }
      hj_wa_profiles: {
        Row: {
          code: string
          created_at: string
          profile: NonNullable<Json>
          proof_paths: string[]
          status: string
          updated_at: string
          wa_number: string
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          profile: NonNullable<Json>
          proof_paths?: string[]
          status?: string
          updated_at?: string
          wa_number: string
        }
        Update: {
          code?: string
          created_at?: string
          profile?: NonNullable<Json>
          proof_paths?: string[]
          status?: string
          updated_at?: string
          wa_number?: string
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
        ComputedFields: never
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
        ComputedFields: never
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
      hospital_patient_page: {
        Row: {
          business_id: string
          contacts: NonNullable<Json>
          departments: string[]
          emergency_info: string | null
          emergency_phone: string | null
          specialities: string[]
          title: string | null
          updated_at: string
          updated_by: string | null
          videos: NonNullable<Json>
          welcome_en: string | null
          welcome_te: string | null
          words: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          business_id: string
          contacts?: NonNullable<Json>
          departments?: string[]
          emergency_info?: string | null
          emergency_phone?: string | null
          specialities?: string[]
          title?: string | null
          updated_at?: string
          updated_by?: string | null
          videos?: NonNullable<Json>
          welcome_en?: string | null
          welcome_te?: string | null
          words?: NonNullable<Json>
        }
        Update: {
          business_id?: string
          contacts?: NonNullable<Json>
          departments?: string[]
          emergency_info?: string | null
          emergency_phone?: string | null
          specialities?: string[]
          title?: string | null
          updated_at?: string
          updated_by?: string | null
          videos?: NonNullable<Json>
          welcome_en?: string | null
          welcome_te?: string | null
          words?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "hospital_patient_page_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_reminders: {
        Row: {
          business_id: string
          created_at: string
          created_by: string
          due_on: string
          id: string
          note: string
          patient_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          created_by?: string
          due_on: string
          id?: string
          note: string
          patient_id: string
          status?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string
          due_on?: string
          id?: string
          note?: string
          patient_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_reminders_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_reminders_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_register"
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
          ip_notes: NonNullable<Json>
          medicines: NonNullable<Json>
          patient_id: string
          status: string
          token: number
          updated_at: string
          visit_date: string
        }
        ComputedFields: never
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
          ip_notes?: NonNullable<Json>
          medicines?: NonNullable<Json>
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
          ip_notes?: NonNullable<Json>
          medicines?: NonNullable<Json>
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
      ic_circles: {
        Row: {
          code: string
          id: string
          job_words: string | null
          join_code: string | null
          name_en: string
          name_te: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          code: string
          id?: string
          job_words?: string | null
          join_code?: string | null
          name_en: string
          name_te: string
          sort?: number
        }
        Update: {
          code?: string
          id?: string
          job_words?: string | null
          join_code?: string | null
          name_en?: string
          name_te?: string
          sort?: number
        }
        Relationships: []
      }
      ic_intros: {
        Row: {
          circle_id: string
          created_at: string
          expires_at: string
          from_phone: string
          id: string
          status: string
          to_phone: string
        }
        ComputedFields: never
        Insert: {
          circle_id: string
          created_at?: string
          expires_at?: string
          from_phone: string
          id?: string
          status?: string
          to_phone: string
        }
        Update: {
          circle_id?: string
          created_at?: string
          expires_at?: string
          from_phone?: string
          id?: string
          status?: string
          to_phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "ic_intros_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "ic_circles"
            referencedColumns: ["id"]
          },
        ]
      }
      ic_invites: {
        Row: {
          circle_id: string
          created_at: string
          from_phone: string
          offered_at: string | null
          phone: string
        }
        ComputedFields: never
        Insert: {
          circle_id: string
          created_at?: string
          from_phone: string
          offered_at?: string | null
          phone: string
        }
        Update: {
          circle_id?: string
          created_at?: string
          from_phone?: string
          offered_at?: string | null
          phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "ic_invites_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "ic_circles"
            referencedColumns: ["id"]
          },
        ]
      }
      ic_jobs_told: {
        Row: {
          phone: string
          told_on: string
        }
        ComputedFields: never
        Insert: {
          phone: string
          told_on: string
        }
        Update: {
          phone?: string
          told_on?: string
        }
        Relationships: []
      }
      ic_members: {
        Row: {
          circle_id: string
          joined_at: string
          last_seen: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          circle_id: string
          joined_at?: string
          last_seen?: string
          phone: string
        }
        Update: {
          circle_id?: string
          joined_at?: string
          last_seen?: string
          phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "ic_members_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "ic_circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ic_members_phone_fkey"
            columns: ["phone"]
            isOneToOne: false
            referencedRelation: "ic_people"
            referencedColumns: ["phone"]
          },
        ]
      }
      ic_notified: {
        Row: {
          at: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          phone: string
        }
        Update: {
          at?: string
          phone?: string
        }
        Relationships: []
      }
      ic_optout: {
        Row: {
          at: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          phone: string
        }
        Update: {
          at?: string
          phone?: string
        }
        Relationships: []
      }
      ic_people: {
        Row: {
          circle_id: string | null
          created_at: string
          jobs_off: boolean
          muted: boolean
          name_until: string | null
          nickname: string | null
          pending_circle: string | null
          phone: string
          pick_until: string | null
          post_until: string | null
        }
        ComputedFields: never
        Insert: {
          circle_id?: string | null
          created_at?: string
          jobs_off?: boolean
          muted?: boolean
          name_until?: string | null
          nickname?: string | null
          pending_circle?: string | null
          phone: string
          pick_until?: string | null
          post_until?: string | null
        }
        Update: {
          circle_id?: string | null
          created_at?: string
          jobs_off?: boolean
          muted?: boolean
          name_until?: string | null
          nickname?: string | null
          pending_circle?: string | null
          phone?: string
          pick_until?: string | null
          post_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ic_people_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "ic_circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ic_people_pending_circle_fkey"
            columns: ["pending_circle"]
            isOneToOne: false
            referencedRelation: "ic_circles"
            referencedColumns: ["id"]
          },
        ]
      }
      ic_posts: {
        Row: {
          body: string | null
          circle_id: string
          created_at: string
          expires_at: string
          hidden: boolean
          id: string
          kind: string
          link_url: string | null
          media_id: string | null
          phone: string
          reports: number
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          circle_id: string
          created_at?: string
          expires_at?: string
          hidden?: boolean
          id?: string
          kind: string
          link_url?: string | null
          media_id?: string | null
          phone: string
          reports?: number
        }
        Update: {
          body?: string | null
          circle_id?: string
          created_at?: string
          expires_at?: string
          hidden?: boolean
          id?: string
          kind?: string
          link_url?: string | null
          media_id?: string | null
          phone?: string
          reports?: number
        }
        Relationships: [
          {
            foreignKeyName: "ic_posts_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "ic_circles"
            referencedColumns: ["id"]
          },
        ]
      }
      ic_reactions: {
        Row: {
          created_at: string
          emoji: string
          phone: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          phone: string
          post_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          phone?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ic_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "ic_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      ic_reports: {
        Row: {
          created_at: string
          phone: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          phone: string
          post_id: string
        }
        Update: {
          created_at?: string
          phone?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ic_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "ic_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      ic_web_codes: {
        Row: {
          code_hash: string
          created_at: string
          expires_at: string
          phone: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          expires_at?: string
          phone: string
          used_at?: string | null
        }
        Update: {
          code_hash?: string
          created_at?: string
          expires_at?: string
          phone?: string
          used_at?: string | null
        }
        Relationships: []
      }
      ic_web_devices: {
        Row: {
          created_at: string
          expires_at: string
          last_used_at: string
          phone: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          last_used_at?: string
          phone: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          last_used_at?: string
          phone?: string
          token_hash?: string
        }
        Relationships: []
      }
      jz_intros: {
        Row: {
          created_at: string
          employer: string
          expires_at: string
          id: string
          seeker: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          employer: string
          expires_at?: string
          id?: string
          seeker: string
          status?: string
        }
        Update: {
          created_at?: string
          employer?: string
          expires_at?: string
          id?: string
          seeker?: string
          status?: string
        }
        Relationships: []
      }
      jz_people: {
        Row: {
          created_at: string
          phone: string
          photo_at: string | null
          photo_media_id: string | null
          video_at: string | null
          video_media_id: string | null
          wait_kind: string | null
          wait_until: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          phone: string
          photo_at?: string | null
          photo_media_id?: string | null
          video_at?: string | null
          video_media_id?: string | null
          wait_kind?: string | null
          wait_until?: string | null
        }
        Update: {
          created_at?: string
          phone?: string
          photo_at?: string | null
          photo_media_id?: string | null
          video_at?: string | null
          video_media_id?: string | null
          wait_kind?: string | null
          wait_until?: string | null
        }
        Relationships: []
      }
      kids_clips: {
        Row: {
          created_at: string
          expires_at: string
          host_phone: string
          id: string
          kind: string
          media_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          host_phone: string
          id?: string
          kind: string
          media_id: string
          title: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          host_phone?: string
          id?: string
          kind?: string
          media_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "kids_clips_host_phone_fkey"
            columns: ["host_phone"]
            isOneToOne: false
            referencedRelation: "kids_hosts"
            referencedColumns: ["phone"]
          },
        ]
      }
      kids_hosts: {
        Row: {
          added_at: string
          name: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          name: string
          phone: string
        }
        Update: {
          added_at?: string
          name?: string
          phone?: string
        }
        Relationships: []
      }
      kids_players: {
        Row: {
          consent_at: string | null
          created_at: string
          day: string | null
          nickname: string | null
          phone: string
          plays: number
          state: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consent_at?: string | null
          created_at?: string
          day?: string | null
          nickname?: string | null
          phone: string
          plays?: number
          state?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          consent_at?: string | null
          created_at?: string
          day?: string | null
          nickname?: string | null
          phone?: string
          plays?: number
          state?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      lt_posts: {
        Row: {
          age_from: number | null
          age_to: number | null
          body: string | null
          created_at: string
          expires_at: string
          for_kids: boolean
          hidden: boolean
          id: string
          is_free: boolean
          kind: string
          link_url: string | null
          media_path: string | null
          media_type: string | null
          reports: number
          seats: number | null
          subject: string | null
          teacher_id: string
          title: string
          town: string | null
          when_text: string | null
        }
        ComputedFields: never
        Insert: {
          age_from?: number | null
          age_to?: number | null
          body?: string | null
          created_at?: string
          expires_at?: string
          for_kids?: boolean
          hidden?: boolean
          id?: string
          is_free?: boolean
          kind: string
          link_url?: string | null
          media_path?: string | null
          media_type?: string | null
          reports?: number
          seats?: number | null
          subject?: string | null
          teacher_id: string
          title: string
          town?: string | null
          when_text?: string | null
        }
        Update: {
          age_from?: number | null
          age_to?: number | null
          body?: string | null
          created_at?: string
          expires_at?: string
          for_kids?: boolean
          hidden?: boolean
          id?: string
          is_free?: boolean
          kind?: string
          link_url?: string | null
          media_path?: string | null
          media_type?: string | null
          reports?: number
          seats?: number | null
          subject?: string | null
          teacher_id?: string
          title?: string
          town?: string | null
          when_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lt_posts_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "lt_teachers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      lt_reports: {
        Row: {
          created_at: string
          post_id: string
          reason: string
          reporter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          reason: string
          reporter_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          reason?: string
          reporter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lt_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "lt_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      lt_requests: {
        Row: {
          answered_at: string | null
          created_at: string
          direction: string
          for_child: boolean
          id: string
          learner_id: string
          learner_name: string
          learner_phone: string | null
          note: string | null
          post_id: string | null
          status: string
          teacher_id: string
          want_id: string | null
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          created_at?: string
          direction: string
          for_child?: boolean
          id?: string
          learner_id: string
          learner_name: string
          learner_phone?: string | null
          note?: string | null
          post_id?: string | null
          status?: string
          teacher_id: string
          want_id?: string | null
        }
        Update: {
          answered_at?: string | null
          created_at?: string
          direction?: string
          for_child?: boolean
          id?: string
          learner_id?: string
          learner_name?: string
          learner_phone?: string | null
          note?: string | null
          post_id?: string | null
          status?: string
          teacher_id?: string
          want_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lt_requests_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "lt_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lt_requests_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "lt_teachers"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "lt_requests_want_id_fkey"
            columns: ["want_id"]
            isOneToOne: false
            referencedRelation: "lt_wants"
            referencedColumns: ["id"]
          },
        ]
      }
      lt_teachers: {
        Row: {
          about: string | null
          created_at: string
          display_name: string
          kids_ok: boolean
          kids_pledge_at: string | null
          kind: string
          modes: string[]
          phone: string | null
          photo_path: string | null
          subjects: string[]
          town: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          created_at?: string
          display_name: string
          kids_ok?: boolean
          kids_pledge_at?: string | null
          kind: string
          modes?: string[]
          phone?: string | null
          photo_path?: string | null
          subjects?: string[]
          town?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          about?: string | null
          created_at?: string
          display_name?: string
          kids_ok?: boolean
          kids_pledge_at?: string | null
          kind?: string
          modes?: string[]
          phone?: string | null
          photo_path?: string | null
          subjects?: string[]
          town?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lt_wa_state: {
        Row: {
          state: NonNullable<Json>
          updated_at: string
          wa_number: string
        }
        ComputedFields: never
        Insert: {
          state?: NonNullable<Json>
          updated_at?: string
          wa_number: string
        }
        Update: {
          state?: NonNullable<Json>
          updated_at?: string
          wa_number?: string
        }
        Relationships: []
      }
      lt_wants: {
        Row: {
          created_at: string
          display_name: string
          expires_at: string
          for_child: boolean
          hidden: boolean
          id: string
          kind: string
          note: string | null
          subject: string
          town: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          expires_at?: string
          for_child?: boolean
          hidden?: boolean
          id?: string
          kind?: string
          note?: string | null
          subject: string
          town?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          expires_at?: string
          for_child?: boolean
          hidden?: boolean
          id?: string
          kind?: string
          note?: string | null
          subject?: string
          town?: string | null
          user_id?: string
        }
        Relationships: []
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
        ComputedFields: never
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
      mx_applications: {
        Row: {
          created_at: string
          id: string
          member_id: string
          note: string | null
          phone_shared: boolean
          post_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          member_id: string
          note?: string | null
          phone_shared?: boolean
          post_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          member_id?: string
          note?: string | null
          phone_shared?: boolean
          post_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mx_applications_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "mx_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mx_applications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "mx_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      mx_members: {
        Row: {
          about: string | null
          area: string | null
          category: string | null
          cert_path: string | null
          code: string | null
          created_at: string
          experience: string | null
          free_until: string | null
          id: string
          languages: string | null
          name: string
          page_id: string
          paid_until: string | null
          phone: string
          photo_path: string | null
          qualification: string | null
          side: string
          status: string
          user_id: string
          words: string | null
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          area?: string | null
          category?: string | null
          cert_path?: string | null
          code?: string | null
          created_at?: string
          experience?: string | null
          free_until?: string | null
          id?: string
          languages?: string | null
          name: string
          page_id: string
          paid_until?: string | null
          phone: string
          photo_path?: string | null
          qualification?: string | null
          side: string
          status?: string
          user_id: string
          words?: string | null
        }
        Update: {
          about?: string | null
          area?: string | null
          category?: string | null
          cert_path?: string | null
          code?: string | null
          created_at?: string
          experience?: string | null
          free_until?: string | null
          id?: string
          languages?: string | null
          name?: string
          page_id?: string
          paid_until?: string | null
          phone?: string
          photo_path?: string | null
          qualification?: string | null
          side?: string
          status?: string
          user_id?: string
          words?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mx_members_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "mx_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      mx_pages: {
        Row: {
          a_label: string
          a_label_te: string | null
          active: boolean
          approve_a: boolean
          approve_b: boolean
          area: string | null
          b_label: string
          b_label_te: string | null
          categories: string[]
          created_at: string
          fee_note: string | null
          fee_side: string | null
          frame: string
          id: string
          name: string
          name_te: string | null
          show_cert: boolean
          show_phone: boolean
          upi_id: string | null
          word: string
        }
        ComputedFields: never
        Insert: {
          a_label?: string
          a_label_te?: string | null
          active?: boolean
          approve_a?: boolean
          approve_b?: boolean
          area?: string | null
          b_label?: string
          b_label_te?: string | null
          categories?: string[]
          created_at?: string
          fee_note?: string | null
          fee_side?: string | null
          frame?: string
          id?: string
          name: string
          name_te?: string | null
          show_cert?: boolean
          show_phone?: boolean
          upi_id?: string | null
          word: string
        }
        Update: {
          a_label?: string
          a_label_te?: string | null
          active?: boolean
          approve_a?: boolean
          approve_b?: boolean
          area?: string | null
          b_label?: string
          b_label_te?: string | null
          categories?: string[]
          created_at?: string
          fee_note?: string | null
          fee_side?: string | null
          frame?: string
          id?: string
          name?: string
          name_te?: string | null
          show_cert?: boolean
          show_phone?: boolean
          upi_id?: string | null
          word?: string
        }
        Relationships: []
      }
      mx_posts: {
        Row: {
          area: string | null
          category: string | null
          closes_at: string
          created_at: string
          details: string | null
          id: string
          member_id: string
          page_id: string
          pay: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          category?: string | null
          closes_at?: string
          created_at?: string
          details?: string | null
          id?: string
          member_id: string
          page_id: string
          pay?: string | null
          status?: string
          title: string
        }
        Update: {
          area?: string | null
          category?: string | null
          closes_at?: string
          created_at?: string
          details?: string | null
          id?: string
          member_id?: string
          page_id?: string
          pay?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "mx_posts_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "mx_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mx_posts_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "mx_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      mx_staff: {
        Row: {
          added_at: string
          page_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          page_id: string
          role?: string
          user_id: string
        }
        Update: {
          added_at?: string
          page_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mx_staff_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "mx_pages"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
          answered_at: string | null
          business_id: string
          client_request_id: string
          collect_by: string | null
          created_at: string
          id: string
          note: string | null
          patient_id: string
          price_paise: number | null
          shop_reply: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          business_id: string
          client_request_id: string
          collect_by?: string | null
          created_at?: string
          id?: string
          note?: string | null
          patient_id: string
          price_paise?: number | null
          shop_reply?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          answered_at?: string | null
          business_id?: string
          client_request_id?: string
          collect_by?: string | null
          created_at?: string
          id?: string
          note?: string | null
          patient_id?: string
          price_paise?: number | null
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
        ComputedFields: never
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
        ComputedFields: never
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
          share_is_live: boolean | null
        }
        ComputedFields: "share_is_live"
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
        ComputedFields: never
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
          wa_code: string | null
          weight_kg: number | null
        }
        ComputedFields: never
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
          wa_code?: string | null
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
          wa_code?: string | null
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      pn_offers: {
        Row: {
          created_at: string
          id: string
          request_id: string
          shared: boolean
          worker: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          request_id: string
          shared?: boolean
          worker: string
        }
        Update: {
          created_at?: string
          id?: string
          request_id?: string
          shared?: boolean
          worker?: string
        }
        Relationships: [
          {
            foreignKeyName: "pn_offers_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "pn_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      pn_requests: {
        Row: {
          area: string | null
          asker_name: string | null
          created_at: string
          draft_until: string
          expires_at: string | null
          id: string
          lat: number | null
          lng: number | null
          phone: string
          skill: string | null
          status: string
          urgency: string | null
          village: string | null
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          asker_name?: string | null
          created_at?: string
          draft_until?: string
          expires_at?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          phone: string
          skill?: string | null
          status?: string
          urgency?: string | null
          village?: string | null
        }
        Update: {
          area?: string | null
          asker_name?: string | null
          created_at?: string
          draft_until?: string
          expires_at?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          phone?: string
          skill?: string | null
          status?: string
          urgency?: string | null
          village?: string | null
        }
        Relationships: []
      }
      pn_workers: {
        Row: {
          age: number | null
          area: string | null
          avail: string | null
          category: string | null
          contact: string | null
          created_at: string
          detail: string | null
          lat: number | null
          lng: number | null
          name: string | null
          no_work_on: string | null
          phone: string
          ready_on: string | null
          skills: string[]
          step: string | null
          step_until: string | null
          updated_at: string
          village: string | null
          work: string | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          area?: string | null
          avail?: string | null
          category?: string | null
          contact?: string | null
          created_at?: string
          detail?: string | null
          lat?: number | null
          lng?: number | null
          name?: string | null
          no_work_on?: string | null
          phone: string
          ready_on?: string | null
          skills?: string[]
          step?: string | null
          step_until?: string | null
          updated_at?: string
          village?: string | null
          work?: string | null
        }
        Update: {
          age?: number | null
          area?: string | null
          avail?: string | null
          category?: string | null
          contact?: string | null
          created_at?: string
          detail?: string | null
          lat?: number | null
          lng?: number | null
          name?: string | null
          no_work_on?: string | null
          phone?: string
          ready_on?: string | null
          skills?: string[]
          step?: string | null
          step_until?: string | null
          updated_at?: string
          village?: string | null
          work?: string | null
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
          evidence: NonNullable<Json>
          field_confidence: NonNullable<Json>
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
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          dosage?: string | null
          duration?: string | null
          evidence?: NonNullable<Json>
          field_confidence?: NonNullable<Json>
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
          evidence?: NonNullable<Json>
          field_confidence?: NonNullable<Json>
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
        ComputedFields: never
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
        ComputedFields: never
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
          scope_key?: never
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
          scope_key?: never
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
      processed_messages: {
        Row: {
          received_at: string
          wamid: string
        }
        ComputedFields: never
        Insert: {
          received_at?: string
          wamid: string
        }
        Update: {
          received_at?: string
          wamid?: string
        }
        Relationships: []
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      ride_messages: {
        Row: {
          body: string
          created_at: string
          id: number
          ride_id: string
          sender: string
          told: boolean
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: never
          ride_id: string
          sender: string
          told?: boolean
        }
        Update: {
          body?: string
          created_at?: string
          id?: never
          ride_id?: string
          sender?: string
          told?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "ride_messages_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "ride_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      ride_requests: {
        Row: {
          access_token: string
          arrived_at: string | null
          assigned_driver_id: string | null
          cancel_reason: string | null
          closed_at: string | null
          confirmed_at: string | null
          created_at: string
          destination_name: string | null
          expires_at: string | null
          fallback_call_at: string | null
          id: string
          notify_read_at: string | null
          notify_wamid: string | null
          passenger_id: string | null
          passenger_phone: string
          pickup_location: unknown
          pickup_place: string | null
          raw_transcript: string | null
          ride_code: string
          search_started_at: string | null
          source: string
          start_fails: number
          start_locked_until: string | null
          started_at: string | null
          status: string
          village: string | null
          wa_driver_told: string | null
          wa_told: string | null
          auto_wa_event: string | null
          ka_wa_ride_json: Json | null
        }
        ComputedFields: "auto_wa_event" | "ka_wa_ride_json"
        Insert: {
          access_token?: string
          arrived_at?: string | null
          assigned_driver_id?: string | null
          cancel_reason?: string | null
          closed_at?: string | null
          confirmed_at?: string | null
          created_at?: string
          destination_name?: string | null
          expires_at?: string | null
          fallback_call_at?: string | null
          id?: string
          notify_read_at?: string | null
          notify_wamid?: string | null
          passenger_id?: string | null
          passenger_phone: string
          pickup_location?: unknown
          pickup_place?: string | null
          raw_transcript?: string | null
          ride_code: string
          search_started_at?: string | null
          source?: string
          start_fails?: number
          start_locked_until?: string | null
          started_at?: string | null
          status?: string
          village?: string | null
          wa_driver_told?: string | null
          wa_told?: string | null
        }
        Update: {
          access_token?: string
          arrived_at?: string | null
          assigned_driver_id?: string | null
          cancel_reason?: string | null
          closed_at?: string | null
          confirmed_at?: string | null
          created_at?: string
          destination_name?: string | null
          expires_at?: string | null
          fallback_call_at?: string | null
          id?: string
          notify_read_at?: string | null
          notify_wamid?: string | null
          passenger_id?: string | null
          passenger_phone?: string
          pickup_location?: unknown
          pickup_place?: string | null
          raw_transcript?: string | null
          ride_code?: string
          search_started_at?: string | null
          source?: string
          start_fails?: number
          start_locked_until?: string | null
          started_at?: string | null
          status?: string
          village?: string | null
          wa_driver_told?: string | null
          wa_told?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ride_requests_assigned_driver_id_fkey"
            columns: ["assigned_driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ride_requests_passenger_id_fkey"
            columns: ["passenger_id"]
            isOneToOne: false
            referencedRelation: "auto_passengers"
            referencedColumns: ["id"]
          },
        ]
      }
      ride_schedules: {
        Row: {
          at: string | null
          created_at: string
          destination_name: string | null
          for_whom: string | null
          id: string
          phone: string
          pickup_lat: number | null
          pickup_lng: number | null
          pickup_place: string | null
          ride_id: string | null
          status: string
          tries: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          at?: string | null
          created_at?: string
          destination_name?: string | null
          for_whom?: string | null
          id?: string
          phone: string
          pickup_lat?: number | null
          pickup_lng?: number | null
          pickup_place?: string | null
          ride_id?: string | null
          status?: string
          tries?: number
          updated_at?: string
        }
        Update: {
          at?: string | null
          created_at?: string
          destination_name?: string | null
          for_whom?: string | null
          id?: string
          phone?: string
          pickup_lat?: number | null
          pickup_lng?: number | null
          pickup_place?: string | null
          ride_id?: string | null
          status?: string
          tries?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ride_schedules_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "ride_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      rxd_benefits: {
        Row: {
          amount_paise: number | null
          basis: string
          business_id: string
          created_at: string
          id: string
          kind: string
          minutes: number | null
          note: string
          recorded_by: string
          task_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_paise?: number | null
          basis: string
          business_id: string
          created_at?: string
          id?: string
          kind: string
          minutes?: number | null
          note: string
          recorded_by: string
          task_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_paise?: number | null
          basis?: string
          business_id?: string
          created_at?: string
          id?: string
          kind?: string
          minutes?: number | null
          note?: string
          recorded_by?: string
          task_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rxd_benefits_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rxd_benefits_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "rxd_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      rxd_staff: {
        Row: {
          business_id: string
          pharmacist: boolean
          updated_at: string
          updated_by: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          pharmacist?: boolean
          updated_at?: string
          updated_by: string
          user_id: string
        }
        Update: {
          business_id?: string
          pharmacist?: boolean
          updated_at?: string
          updated_by?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rxd_staff_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      rxd_tasks: {
        Row: {
          assigned_to: string
          business_id: string
          check_result: Json | null
          completed_at: string | null
          created_at: string
          created_by: string
          due_at: string
          evidence: Json | null
          id: string
          kind: string
          note: string | null
          photos: string[]
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          sent_back: number
          status: string
          submitted_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to: string
          business_id: string
          check_result?: Json | null
          completed_at?: string | null
          created_at?: string
          created_by: string
          due_at: string
          evidence?: Json | null
          id?: string
          kind: string
          note?: string | null
          photos?: string[]
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sent_back?: number
          status?: string
          submitted_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string
          business_id?: string
          check_result?: Json | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          due_at?: string
          evidence?: Json | null
          id?: string
          kind?: string
          note?: string | null
          photos?: string[]
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sent_back?: number
          status?: string
          submitted_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rxd_tasks_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      sanatana_ai_calls: {
        Row: {
          at: string
          error: string | null
          http_status: number
          id: number
          model: string
          ms: number
          purpose: string
          tokens_in: number | null
          tokens_out: number | null
        }
        ComputedFields: never
        Insert: {
          at?: string
          error?: string | null
          http_status: number
          id?: never
          model: string
          ms: number
          purpose: string
          tokens_in?: number | null
          tokens_out?: number | null
        }
        Update: {
          at?: string
          error?: string | null
          http_status?: number
          id?: never
          model?: string
          ms?: number
          purpose?: string
          tokens_in?: number | null
          tokens_out?: number | null
        }
        Relationships: []
      }
      sanatana_drive_account: {
        Row: {
          connected_at: string
          connected_by: string
          folder_id: string | null
          id: number
          needs_reconnect: boolean
          scope: string
          token_cipher: string
        }
        ComputedFields: never
        Insert: {
          connected_at?: string
          connected_by: string
          folder_id?: string | null
          id?: number
          needs_reconnect?: boolean
          scope: string
          token_cipher: string
        }
        Update: {
          connected_at?: string
          connected_by?: string
          folder_id?: string | null
          id?: number
          needs_reconnect?: boolean
          scope?: string
          token_cipher?: string
        }
        Relationships: []
      }
      sanatana_lib_categories: {
        Row: {
          en: string
          id: string
          personal: boolean
          sort: number
          te: string
        }
        ComputedFields: never
        Insert: {
          en: string
          id: string
          personal?: boolean
          sort?: number
          te: string
        }
        Update: {
          en?: string
          id?: string
          personal?: boolean
          sort?: number
          te?: string
        }
        Relationships: []
      }
      sanatana_lib_jobs: {
        Row: {
          calls_allowed: number
          calls_used: number
          cursor: NonNullable<Json>
          id: string
          last_error: string | null
          state: string
          step: string
          updated_at: string
          work_id: string
        }
        ComputedFields: never
        Insert: {
          calls_allowed?: number
          calls_used?: number
          cursor?: NonNullable<Json>
          id?: string
          last_error?: string | null
          state?: string
          step: string
          updated_at?: string
          work_id: string
        }
        Update: {
          calls_allowed?: number
          calls_used?: number
          cursor?: NonNullable<Json>
          id?: string
          last_error?: string | null
          state?: string
          step?: string
          updated_at?: string
          work_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sanatana_lib_jobs_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "sanatana_lib_works"
            referencedColumns: ["id"]
          },
        ]
      }
      sanatana_lib_links: {
        Row: {
          from_passage: string
          kind: string
          made_by: string
          to_passage: string
        }
        ComputedFields: never
        Insert: {
          from_passage: string
          kind: string
          made_by?: string
          to_passage: string
        }
        Update: {
          from_passage?: string
          kind?: string
          made_by?: string
          to_passage?: string
        }
        Relationships: [
          {
            foreignKeyName: "sanatana_lib_links_from_passage_fkey"
            columns: ["from_passage"]
            isOneToOne: false
            referencedRelation: "sanatana_lib_passages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sanatana_lib_links_to_passage_fkey"
            columns: ["to_passage"]
            isOneToOne: false
            referencedRelation: "sanatana_lib_passages"
            referencedColumns: ["id"]
          },
        ]
      }
      sanatana_lib_passages: {
        Row: {
          content_sha: string
          created_at: string
          id: string
          meaning_by: string
          meaning_en: string | null
          meaning_te: string | null
          original: string | null
          original_te: string | null
          ref: string
          released_at: string | null
          seq: number
          source_id: string
          status: string
          translit: string | null
          variation_note: string | null
          verified_at: string | null
          verified_by: string | null
          work_id: string
        }
        ComputedFields: never
        Insert: {
          content_sha: string
          created_at?: string
          id?: string
          meaning_by?: string
          meaning_en?: string | null
          meaning_te?: string | null
          original?: string | null
          original_te?: string | null
          ref: string
          released_at?: string | null
          seq: number
          source_id: string
          status?: string
          translit?: string | null
          variation_note?: string | null
          verified_at?: string | null
          verified_by?: string | null
          work_id: string
        }
        Update: {
          content_sha?: string
          created_at?: string
          id?: string
          meaning_by?: string
          meaning_en?: string | null
          meaning_te?: string | null
          original?: string | null
          original_te?: string | null
          ref?: string
          released_at?: string | null
          seq?: number
          source_id?: string
          status?: string
          translit?: string | null
          variation_note?: string | null
          verified_at?: string | null
          verified_by?: string | null
          work_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sanatana_lib_passages_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "sanatana_lib_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sanatana_lib_passages_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "sanatana_lib_works"
            referencedColumns: ["id"]
          },
        ]
      }
      sanatana_lib_sources: {
        Row: {
          drive_file_id: string | null
          edition_year: number | null
          fetched_at: string
          id: string
          kind: string
          licence: string
          licence_note: string
          publisher: string | null
          url: string | null
          work_id: string
        }
        ComputedFields: never
        Insert: {
          drive_file_id?: string | null
          edition_year?: number | null
          fetched_at?: string
          id?: string
          kind: string
          licence: string
          licence_note: string
          publisher?: string | null
          url?: string | null
          work_id: string
        }
        Update: {
          drive_file_id?: string | null
          edition_year?: number | null
          fetched_at?: string
          id?: string
          kind?: string
          licence?: string
          licence_note?: string
          publisher?: string | null
          url?: string | null
          work_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sanatana_lib_sources_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "sanatana_lib_works"
            referencedColumns: ["id"]
          },
        ]
      }
      sanatana_lib_works: {
        Row: {
          author: string | null
          category_id: string
          created_at: string
          id: string
          language: string
          region: string | null
          title: string
          title_te: string | null
          tradition: string | null
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          category_id: string
          created_at?: string
          id?: string
          language?: string
          region?: string | null
          title: string
          title_te?: string | null
          tradition?: string | null
        }
        Update: {
          author?: string | null
          category_id?: string
          created_at?: string
          id?: string
          language?: string
          region?: string | null
          title?: string
          title_te?: string | null
          tradition?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sanatana_lib_works_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "sanatana_lib_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      sb_agents: {
        Row: {
          business_id: string
          created_at: string
          enabled: boolean
          id: string
          project_code: string
          provider_label: string
          session_code: string | null
          worker_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          enabled?: boolean
          id?: string
          project_code?: string
          provider_label: string
          session_code?: string | null
          worker_user_id?: string | null
        }
        Update: {
          business_id?: string
          created_at?: string
          enabled?: boolean
          id?: string
          project_code?: string
          provider_label?: string
          session_code?: string | null
          worker_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sb_agents_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      sb_assignments: {
        Row: {
          actual_session: string | null
          agent_id: string
          claimed_at: string | null
          claimed_by: string | null
          completed_at: string | null
          demand_id: string
          id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_session?: string | null
          agent_id: string
          claimed_at?: string | null
          claimed_by?: string | null
          completed_at?: string | null
          demand_id: string
          id?: string
          status?: string
          updated_at?: string
        }
        Update: {
          actual_session?: string | null
          agent_id?: string
          claimed_at?: string | null
          claimed_by?: string | null
          completed_at?: string | null
          demand_id?: string
          id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sb_assignments_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "sb_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sb_assignments_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "sb_work_demands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sb_assignments_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "store_box_requests"
            referencedColumns: ["demand_id"]
          },
        ]
      }
      sb_data_releases: {
        Row: {
          active: boolean
          approved_by: string | null
          id: string
          imported_at: string
          row_count: number | null
          shelf: string
          source_url: string | null
          version: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          approved_by?: string | null
          id?: string
          imported_at?: string
          row_count?: number | null
          shelf: string
          source_url?: string | null
          version: string
        }
        Update: {
          active?: boolean
          approved_by?: string | null
          id?: string
          imported_at?: string
          row_count?: number | null
          shelf?: string
          source_url?: string | null
          version?: string
        }
        Relationships: []
      }
      sb_demand_files: {
        Row: {
          demand_id: string
          file_id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          demand_id: string
          file_id: string
          position: number
        }
        Update: {
          demand_id?: string
          file_id?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "sb_demand_files_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "sb_work_demands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sb_demand_files_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "store_box_requests"
            referencedColumns: ["demand_id"]
          },
          {
            foreignKeyName: "sb_demand_files_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "sb_files"
            referencedColumns: ["id"]
          },
        ]
      }
      sb_files: {
        Row: {
          business_id: string
          bytes: number
          created_at: string
          id: string
          mime: string
          note: string | null
          object_key: string
          original_name: string
          owner_id: string
          upload_state: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          bytes: number
          created_at?: string
          id?: string
          mime: string
          note?: string | null
          object_key: string
          original_name: string
          owner_id?: string
          upload_state?: string
        }
        Update: {
          business_id?: string
          bytes?: number
          created_at?: string
          id?: string
          mime?: string
          note?: string | null
          object_key?: string
          original_name?: string
          owner_id?: string
          upload_state?: string
        }
        Relationships: [
          {
            foreignKeyName: "sb_files_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      sb_help_articles: {
        Row: {
          approved: boolean
          id: string
          locale: string
          reviewed_at: string | null
          screen_code: string
          source: string | null
          text: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          id?: string
          locale: string
          reviewed_at?: string | null
          screen_code: string
          source?: string | null
          text: string
        }
        Update: {
          approved?: boolean
          id?: string
          locale?: string
          reviewed_at?: string | null
          screen_code?: string
          source?: string | null
          text?: string
        }
        Relationships: []
      }
      sb_job_events: {
        Row: {
          action: string
          actor_id: string
          assignment_id: string | null
          demand_id: string
          id: number
          new_status: string | null
          occurred_at: string
          old_status: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          assignment_id?: string | null
          demand_id: string
          id?: never
          new_status?: string | null
          occurred_at?: string
          old_status?: string | null
        }
        Update: {
          action?: string
          actor_id?: string
          assignment_id?: string | null
          demand_id?: string
          id?: never
          new_status?: string | null
          occurred_at?: string
          old_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sb_job_events_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "sb_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sb_job_events_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "sb_work_demands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sb_job_events_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "store_box_requests"
            referencedColumns: ["demand_id"]
          },
        ]
      }
      sb_member_scope: {
        Row: {
          active: boolean
          allowed_shelves: string[]
          business_id: string
          project_scope: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          allowed_shelves?: string[]
          business_id: string
          project_scope?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          allowed_shelves?: string[]
          business_id?: string
          project_scope?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sb_member_scope_business_id_user_id_fkey"
            columns: ["business_id", "user_id"]
            isOneToOne: true
            referencedRelation: "business_members"
            referencedColumns: ["business_id", "user_id"]
          },
        ]
      }
      sb_person_prefs: {
        Row: {
          lite_glass: boolean
          locale: string
          reduced_motion: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          lite_glass?: boolean
          locale?: string
          reduced_motion?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          lite_glass?: boolean
          locale?: string
          reduced_motion?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sb_results: {
        Row: {
          access_state: string
          assignment_id: string
          checked_at: string | null
          checked_by: string | null
          file_id: string | null
          id: string
          result_url: string | null
          returned_at: string
          returned_by: string
          summary: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          access_state?: string
          assignment_id: string
          checked_at?: string | null
          checked_by?: string | null
          file_id?: string | null
          id?: string
          result_url?: string | null
          returned_at?: string
          returned_by: string
          summary?: string | null
          version: number
        }
        Update: {
          access_state?: string
          assignment_id?: string
          checked_at?: string | null
          checked_by?: string | null
          file_id?: string | null
          id?: string
          result_url?: string | null
          returned_at?: string
          returned_by?: string
          summary?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "sb_results_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "sb_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sb_results_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "sb_files"
            referencedColumns: ["id"]
          },
        ]
      }
      sb_saved_items: {
        Row: {
          business_id: string
          id: string
          kind: string
          saved_at: string
          target_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          id?: string
          kind: string
          saved_at?: string
          target_id: string
          user_id?: string
        }
        Update: {
          business_id?: string
          id?: string
          kind?: string
          saved_at?: string
          target_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sb_saved_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      sb_user_requests: {
        Row: {
          business_id: string
          category: string
          created_at: string
          demand_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          category: string
          created_at?: string
          demand_id?: string | null
          id?: string
        }
        Update: {
          business_id?: string
          category?: string
          created_at?: string
          demand_id?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sb_user_requests_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sb_user_requests_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "sb_work_demands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sb_user_requests_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "store_box_requests"
            referencedColumns: ["demand_id"]
          },
        ]
      }
      sb_web_search_hour: {
        Row: {
          hour: string
          n: number
        }
        ComputedFields: never
        Insert: {
          hour: string
          n?: number
        }
        Update: {
          hour?: string
          n?: number
        }
        Relationships: []
      }
      sb_web_search_log: {
        Row: {
          day: string
          found: boolean
          last_at: string
          searches: number
          term: string
          web_clicks: number
        }
        ComputedFields: never
        Insert: {
          day: string
          found: boolean
          last_at?: string
          searches?: number
          term: string
          web_clicks?: number
        }
        Update: {
          day?: string
          found?: boolean
          last_at?: string
          searches?: number
          term?: string
          web_clicks?: number
        }
        Relationships: []
      }
      sb_work_demands: {
        Row: {
          business_id: string
          client_request_id: string
          created_at: string
          created_by: string
          demand_text: string
          id: string
          msg_id: string | null
          public_number: string
          revision: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          client_request_id: string
          created_at?: string
          created_by: string
          demand_text: string
          id?: string
          msg_id?: string | null
          public_number: string
          revision?: number
          updated_at?: string
        }
        Update: {
          business_id?: string
          client_request_id?: string
          created_at?: string
          created_by?: string
          demand_text?: string
          id?: string
          msg_id?: string | null
          public_number?: string
          revision?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sb_work_demands_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      sc_ai_log: {
        Row: {
          at: string
          consultant: string
          id: number
          phone_e164: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          consultant: string
          id?: never
          phone_e164: string
        }
        Update: {
          at?: string
          consultant?: string
          id?: never
          phone_e164?: string
        }
        Relationships: []
      }
      sc_bookings: {
        Row: {
          confirmed_at: string | null
          consultant: string
          created_at: string
          devotee: string
          fee_paise: number | null
          id: string
          mode: string
          note: string | null
          reply: string | null
          service: string | null
          service_title: string
          status: string
          updated_at: string
          wanted_at: string
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          consultant: string
          created_at?: string
          devotee: string
          fee_paise?: number | null
          id?: string
          mode: string
          note?: string | null
          reply?: string | null
          service?: string | null
          service_title: string
          status?: string
          updated_at?: string
          wanted_at: string
        }
        Update: {
          confirmed_at?: string | null
          consultant?: string
          created_at?: string
          devotee?: string
          fee_paise?: number | null
          id?: string
          mode?: string
          note?: string | null
          reply?: string | null
          service?: string | null
          service_title?: string
          status?: string
          updated_at?: string
          wanted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sc_bookings_consultant_fkey"
            columns: ["consultant"]
            isOneToOne: false
            referencedRelation: "sc_consultants"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "sc_bookings_devotee_fkey"
            columns: ["devotee"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "sc_bookings_service_fkey"
            columns: ["service"]
            isOneToOne: false
            referencedRelation: "sc_services"
            referencedColumns: ["id"]
          },
        ]
      }
      sc_consultants: {
        Row: {
          about: string | null
          ai_notes: string | null
          ai_on: boolean
          categories: string[]
          created_at: string
          experience_years: number | null
          hidden: boolean
          hidden_reason: string | null
          hours: string | null
          languages: string[]
          name: string
          phone_e164: string
          photo: string | null
          pinned_post: string | null
          status: string
          title: string | null
          town: string | null
          updated_at: string
          word: string
          sc_card_json: Json | null
          sc_visible: boolean | null
        }
        ComputedFields: "sc_card_json" | "sc_visible"
        Insert: {
          about?: string | null
          ai_notes?: string | null
          ai_on?: boolean
          categories: string[]
          created_at?: string
          experience_years?: number | null
          hidden?: boolean
          hidden_reason?: string | null
          hours?: string | null
          languages?: string[]
          name: string
          phone_e164: string
          photo?: string | null
          pinned_post?: string | null
          status?: string
          title?: string | null
          town?: string | null
          updated_at?: string
          word: string
        }
        Update: {
          about?: string | null
          ai_notes?: string | null
          ai_on?: boolean
          categories?: string[]
          created_at?: string
          experience_years?: number | null
          hidden?: boolean
          hidden_reason?: string | null
          hours?: string | null
          languages?: string[]
          name?: string
          phone_e164?: string
          photo?: string | null
          pinned_post?: string | null
          status?: string
          title?: string | null
          town?: string | null
          updated_at?: string
          word?: string
        }
        Relationships: [
          {
            foreignKeyName: "sc_consultants_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: true
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      sc_follows: {
        Row: {
          consultant: string
          created_at: string
          phone_e164: string
        }
        ComputedFields: never
        Insert: {
          consultant: string
          created_at?: string
          phone_e164: string
        }
        Update: {
          consultant?: string
          created_at?: string
          phone_e164?: string
        }
        Relationships: [
          {
            foreignKeyName: "sc_follows_consultant_fkey"
            columns: ["consultant"]
            isOneToOne: false
            referencedRelation: "sc_consultants"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "sc_follows_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      sc_posts: {
        Row: {
          audience: string
          body: string | null
          consultant: string
          created_at: string
          hidden: boolean
          id: string
          kind: string
          starts_at: string | null
          title: string
          youtube_id: string | null
          sc_post_json: Json | null
        }
        ComputedFields: "sc_post_json"
        Insert: {
          audience?: string
          body?: string | null
          consultant: string
          created_at?: string
          hidden?: boolean
          id?: string
          kind: string
          starts_at?: string | null
          title: string
          youtube_id?: string | null
        }
        Update: {
          audience?: string
          body?: string | null
          consultant?: string
          created_at?: string
          hidden?: boolean
          id?: string
          kind?: string
          starts_at?: string | null
          title?: string
          youtube_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sc_posts_consultant_fkey"
            columns: ["consultant"]
            isOneToOne: false
            referencedRelation: "sc_consultants"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      sc_reports: {
        Row: {
          by_phone: string
          consultant: string
          created_at: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          by_phone: string
          consultant: string
          created_at?: string
          reason?: string | null
        }
        Update: {
          by_phone?: string
          consultant?: string
          created_at?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sc_reports_by_phone_fkey"
            columns: ["by_phone"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "sc_reports_consultant_fkey"
            columns: ["consultant"]
            isOneToOne: false
            referencedRelation: "sc_consultants"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      sc_services: {
        Row: {
          active: boolean
          category: string
          consultant: string
          created_at: string
          details: string | null
          fee_paise: number | null
          id: string
          minutes: number | null
          modes: string[]
          title: string
          sc_service_json: Json | null
        }
        ComputedFields: "sc_service_json"
        Insert: {
          active?: boolean
          category: string
          consultant: string
          created_at?: string
          details?: string | null
          fee_paise?: number | null
          id?: string
          minutes?: number | null
          modes?: string[]
          title: string
        }
        Update: {
          active?: boolean
          category?: string
          consultant?: string
          created_at?: string
          details?: string | null
          fee_paise?: number | null
          id?: string
          minutes?: number | null
          modes?: string[]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "sc_services_consultant_fkey"
            columns: ["consultant"]
            isOneToOne: false
            referencedRelation: "sc_consultants"
            referencedColumns: ["phone_e164"]
          },
        ]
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      shop_hours: {
        Row: {
          business_id: string
          closed_days: number[]
          closes: string | null
          now_state: string | null
          now_until: string | null
          open_24x7: boolean
          opens: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          closed_days?: number[]
          closes?: string | null
          now_state?: string | null
          now_until?: string | null
          open_24x7?: boolean
          opens?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          business_id?: string
          closed_days?: number[]
          closes?: string | null
          now_state?: string | null
          now_until?: string | null
          open_24x7?: boolean
          opens?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shop_hours_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      special_wa_told: {
        Row: {
          business_id: string
          told_on: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          told_on: string
          user_id: string
        }
        Update: {
          business_id?: string
          told_on?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "special_wa_told_business_id_fkey"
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      stand_circles: {
        Row: {
          created_at: string
          created_by: string | null
          group_by: string | null
          group_link: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          group_by?: string | null
          group_link?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          group_by?: string | null
          group_link?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      stand_intros: {
        Row: {
          created_at: string
          expires_at: string
          from_phone: string
          id: string
          stand_id: string
          status: string
          to_phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          from_phone: string
          id?: string
          stand_id: string
          status?: string
          to_phone: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          from_phone?: string
          id?: string
          stand_id?: string
          status?: string
          to_phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "stand_intros_stand_id_fkey"
            columns: ["stand_id"]
            isOneToOne: false
            referencedRelation: "stand_circles"
            referencedColumns: ["id"]
          },
        ]
      }
      stand_members: {
        Row: {
          here_until: string | null
          joined_at: string
          phone: string
          pick_until: string | null
          record_until: string | null
          stand_id: string | null
        }
        ComputedFields: never
        Insert: {
          here_until?: string | null
          joined_at?: string
          phone: string
          pick_until?: string | null
          record_until?: string | null
          stand_id?: string | null
        }
        Update: {
          here_until?: string | null
          joined_at?: string
          phone?: string
          pick_until?: string | null
          record_until?: string | null
          stand_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stand_members_stand_id_fkey"
            columns: ["stand_id"]
            isOneToOne: false
            referencedRelation: "stand_circles"
            referencedColumns: ["id"]
          },
        ]
      }
      stand_notes: {
        Row: {
          body: string | null
          created_at: string
          expires_at: string
          id: string
          kind: string
          media_id: string | null
          phone: string
          stand_id: string
          to_phone: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          kind: string
          media_id?: string | null
          phone: string
          stand_id: string
          to_phone?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          kind?: string
          media_id?: string | null
          phone?: string
          stand_id?: string
          to_phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stand_notes_stand_id_fkey"
            columns: ["stand_id"]
            isOneToOne: false
            referencedRelation: "stand_circles"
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      temple_announcements: {
        Row: {
          body: string
          by_phone: string
          created_at: string
          id: number
          sent_to: number
          temple_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          by_phone: string
          created_at?: string
          id?: never
          sent_to?: number
          temple_id: string
        }
        Update: {
          body?: string
          by_phone?: string
          created_at?: string
          id?: never
          sent_to?: number
          temple_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_announcements_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_bot_users: {
        Row: {
          created_at: string
          display_name: string | null
          language: string
          last_at: string | null
          phone_e164: string
          registered_at: string | null
          role: string
          state: string | null
          state_data: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          language?: string
          last_at?: string | null
          phone_e164: string
          registered_at?: string | null
          role?: string
          state?: string | null
          state_data?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          language?: string
          last_at?: string | null
          phone_e164?: string
          registered_at?: string | null
          role?: string
          state?: string | null
          state_data?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      temple_decor: {
        Row: {
          decor: NonNullable<Json>
          event_id: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          decor: NonNullable<Json>
          event_id: string
          updated_at?: string
          version?: number
        }
        Update: {
          decor?: NonNullable<Json>
          event_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "temple_decor_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "temple_events"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_decor_photos: {
        Row: {
          created_at: string
          event_id: string
          id: string
          mime: string
          path: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          mime: string
          path: string
          sort?: number
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          mime?: string
          path?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "temple_decor_photos_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "temple_events"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_events: {
        Row: {
          code: string | null
          created_at: string
          event_type: string
          expires_at: string | null
          id: string
          is_public: boolean
          mode: string
          owner_phone_e164: string
          share_token: string | null
          starts_at: string | null
          status: string
          temple_id: string | null
          title: string
          updated_at: string
          video_media_id: string | null
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          event_type?: string
          expires_at?: string | null
          id?: string
          is_public?: boolean
          mode?: string
          owner_phone_e164: string
          share_token?: string | null
          starts_at?: string | null
          status?: string
          temple_id?: string | null
          title: string
          updated_at?: string
          video_media_id?: string | null
          youtube_url?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string
          event_type?: string
          expires_at?: string | null
          id?: string
          is_public?: boolean
          mode?: string
          owner_phone_e164?: string
          share_token?: string | null
          starts_at?: string | null
          status?: string
          temple_id?: string | null
          title?: string
          updated_at?: string
          video_media_id?: string | null
          youtube_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "temple_events_owner_phone_e164_fkey"
            columns: ["owner_phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "temple_events_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_experience_reports: {
        Row: {
          at: string
          experience_id: string
          phone_e164: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          experience_id: string
          phone_e164: string
        }
        Update: {
          at?: string
          experience_id?: string
          phone_e164?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_experience_reports_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "temple_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "temple_experience_reports_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      temple_experiences: {
        Row: {
          body: string
          created_at: string
          deity: string | null
          id: string
          kind: string
          phone_e164: string
          place_id: string | null
          reports: number
          status: string
          temple_id: string | null
          temple_name: string
          visited_on: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          deity?: string | null
          id?: string
          kind?: string
          phone_e164: string
          place_id?: string | null
          reports?: number
          status?: string
          temple_id?: string | null
          temple_name: string
          visited_on?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          deity?: string | null
          id?: string
          kind?: string
          phone_e164?: string
          place_id?: string | null
          reports?: number
          status?: string
          temple_id?: string | null
          temple_name?: string
          visited_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "temple_experiences_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "temple_experiences_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "temple_kb_places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "temple_experiences_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_flows: {
        Row: {
          enabled: boolean
          flow_id: string
          name: string
          note: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          flow_id: string
          name: string
          note?: string | null
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          flow_id?: string
          name?: string
          note?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      temple_group_members: {
        Row: {
          group_id: string
          joined_at: string
          lat: number | null
          lng: number | null
          located_at: string | null
          phone_e164: string
          role: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          joined_at?: string
          lat?: number | null
          lng?: number | null
          located_at?: string | null
          phone_e164: string
          role: string
        }
        Update: {
          group_id?: string
          joined_at?: string
          lat?: number | null
          lng?: number | null
          located_at?: string | null
          phone_e164?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "temple_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "temple_group_members_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      temple_group_posts: {
        Row: {
          body: string
          created_at: string
          group_id: string
          id: string
          phone_e164: string
          photo: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          group_id: string
          id?: string
          phone_e164: string
          photo?: string | null
          status?: string
        }
        Update: {
          body?: string
          created_at?: string
          group_id?: string
          id?: string
          phone_e164?: string
          photo?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_group_posts_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "temple_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "temple_group_posts_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      temple_group_reports: {
        Row: {
          at: string
          phone_e164: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          phone_e164: string
          post_id: string
        }
        Update: {
          at?: string
          phone_e164?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_group_reports_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "temple_group_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "temple_group_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_groups: {
        Row: {
          about: string | null
          code: string | null
          created_at: string
          created_by: string | null
          ends_on: string | null
          hidden: boolean
          id: string
          kind: string
          name: string
          place: string | null
          starts_on: string | null
          temple_id: string | null
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          code?: string | null
          created_at?: string
          created_by?: string | null
          ends_on?: string | null
          hidden?: boolean
          id?: string
          kind: string
          name: string
          place?: string | null
          starts_on?: string | null
          temple_id?: string | null
        }
        Update: {
          about?: string | null
          code?: string | null
          created_at?: string
          created_by?: string | null
          ends_on?: string | null
          hidden?: boolean
          id?: string
          kind?: string
          name?: string
          place?: string | null
          starts_on?: string | null
          temple_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "temple_groups_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "temple_groups_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_invites: {
        Row: {
          event_id: string
          joined_at: string
          phone_e164: string
        }
        ComputedFields: never
        Insert: {
          event_id: string
          joined_at?: string
          phone_e164: string
        }
        Update: {
          event_id?: string
          joined_at?: string
          phone_e164?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_invites_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "temple_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "temple_invites_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      temple_kb_circuits: {
        Row: {
          best_season: string | null
          circuit_id: string
          group_id: string | null
          imported_at: string
          mandatory_rules: string | null
          name_en: string
          official_url: string | null
          pilot_phase: string | null
          religious_tradition: string | null
          source: string
          states_covered: string | null
          total_shrines: number | null
          tradition_category: string | null
          verification_status: string | null
          verified_date: string | null
        }
        ComputedFields: never
        Insert: {
          best_season?: string | null
          circuit_id: string
          group_id?: string | null
          imported_at?: string
          mandatory_rules?: string | null
          name_en: string
          official_url?: string | null
          pilot_phase?: string | null
          religious_tradition?: string | null
          source?: string
          states_covered?: string | null
          total_shrines?: number | null
          tradition_category?: string | null
          verification_status?: string | null
          verified_date?: string | null
        }
        Update: {
          best_season?: string | null
          circuit_id?: string
          group_id?: string | null
          imported_at?: string
          mandatory_rules?: string | null
          name_en?: string
          official_url?: string | null
          pilot_phase?: string | null
          religious_tradition?: string | null
          source?: string
          states_covered?: string | null
          total_shrines?: number | null
          tradition_category?: string | null
          verification_status?: string | null
          verified_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "temple_kb_circuits_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "temple_kb_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_kb_groups: {
        Row: {
          about_en: string | null
          about_te: string | null
          expected_count: number | null
          id: string
          kind: string
          name_en: string
          name_te: string
          river_topic: string | null
          source_note: string | null
          updated_at: string
          variant_note: string | null
          verification: string
          verified_at: string | null
          verified_by: string | null
          visibility: string
        }
        ComputedFields: never
        Insert: {
          about_en?: string | null
          about_te?: string | null
          expected_count?: number | null
          id: string
          kind: string
          name_en: string
          name_te: string
          river_topic?: string | null
          source_note?: string | null
          updated_at?: string
          variant_note?: string | null
          verification?: string
          verified_at?: string | null
          verified_by?: string | null
          visibility?: string
        }
        Update: {
          about_en?: string | null
          about_te?: string | null
          expected_count?: number | null
          id?: string
          kind?: string
          name_en?: string
          name_te?: string
          river_topic?: string | null
          source_note?: string | null
          updated_at?: string
          variant_note?: string | null
          verification?: string
          verified_at?: string | null
          verified_by?: string | null
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_kb_groups_river_fk"
            columns: ["river_topic"]
            isOneToOne: false
            referencedRelation: "temple_kb_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_kb_members: {
        Row: {
          group_id: string
          note: string | null
          place_id: string
          seq: number
        }
        ComputedFields: never
        Insert: {
          group_id: string
          note?: string | null
          place_id: string
          seq: number
        }
        Update: {
          group_id?: string
          note?: string | null
          place_id?: string
          seq?: number
        }
        Relationships: [
          {
            foreignKeyName: "temple_kb_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "temple_kb_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "temple_kb_members_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "temple_kb_places"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_kb_phrases: {
        Row: {
          english: string | null
          garhwali_pahadi: string | null
          gujarati: string | null
          hindi: string | null
          imported_at: string
          intent: string
          marathi: string | null
          phrase_id: string
          source: string
          tamil: string | null
          telugu: string | null
        }
        ComputedFields: never
        Insert: {
          english?: string | null
          garhwali_pahadi?: string | null
          gujarati?: string | null
          hindi?: string | null
          imported_at?: string
          intent: string
          marathi?: string | null
          phrase_id: string
          source?: string
          tamil?: string | null
          telugu?: string | null
        }
        Update: {
          english?: string | null
          garhwali_pahadi?: string | null
          gujarati?: string | null
          hindi?: string | null
          imported_at?: string
          intent?: string
          marathi?: string | null
          phrase_id?: string
          source?: string
          tamil?: string | null
          telugu?: string | null
        }
        Relationships: []
      }
      temple_kb_place_topics: {
        Row: {
          note: string | null
          place_id: string
          topic_id: string
        }
        ComputedFields: never
        Insert: {
          note?: string | null
          place_id: string
          topic_id: string
        }
        Update: {
          note?: string | null
          place_id?: string
          topic_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_kb_place_topics_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "temple_kb_places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "temple_kb_place_topics_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "temple_kb_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_kb_places: {
        Row: {
          aliases: string[]
          deity_en: string | null
          deity_te: string | null
          district_en: string | null
          doubt: string | null
          entity_type: string
          id: string
          lat: number | null
          lng: number | null
          name_en: string
          name_te: string
          official_url: string | null
          parent_id: string | null
          place_en: string | null
          provenance: NonNullable<Json>
          source_note: string | null
          state_en: string | null
          state_te: string | null
          summary_en: string | null
          summary_te: string | null
          updated_at: string
          verification: string
          verified_at: string | null
          verified_by: string | null
          visibility: string
          temple_kb_place_json: Json | null
        }
        ComputedFields: "temple_kb_place_json"
        Insert: {
          aliases?: string[]
          deity_en?: string | null
          deity_te?: string | null
          district_en?: string | null
          doubt?: string | null
          entity_type?: string
          id: string
          lat?: number | null
          lng?: number | null
          name_en: string
          name_te: string
          official_url?: string | null
          parent_id?: string | null
          place_en?: string | null
          provenance?: NonNullable<Json>
          source_note?: string | null
          state_en?: string | null
          state_te?: string | null
          summary_en?: string | null
          summary_te?: string | null
          updated_at?: string
          verification?: string
          verified_at?: string | null
          verified_by?: string | null
          visibility?: string
        }
        Update: {
          aliases?: string[]
          deity_en?: string | null
          deity_te?: string | null
          district_en?: string | null
          doubt?: string | null
          entity_type?: string
          id?: string
          lat?: number | null
          lng?: number | null
          name_en?: string
          name_te?: string
          official_url?: string | null
          parent_id?: string | null
          place_en?: string | null
          provenance?: NonNullable<Json>
          source_note?: string | null
          state_en?: string | null
          state_te?: string | null
          summary_en?: string | null
          summary_te?: string | null
          updated_at?: string
          verification?: string
          verified_at?: string | null
          verified_by?: string | null
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_kb_places_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "temple_kb_places"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_kb_rituals: {
        Row: {
          imported_at: string
          mandatory_vs_tradition: string | null
          mantra_or_sankalpa: string | null
          place_id: string
          puja_name: string
          ritual_id: string
          sequence: string | null
          source: string
        }
        ComputedFields: never
        Insert: {
          imported_at?: string
          mandatory_vs_tradition?: string | null
          mantra_or_sankalpa?: string | null
          place_id: string
          puja_name: string
          ritual_id: string
          sequence?: string | null
          source?: string
        }
        Update: {
          imported_at?: string
          mandatory_vs_tradition?: string | null
          mantra_or_sankalpa?: string | null
          place_id?: string
          puja_name?: string
          ritual_id?: string
          sequence?: string | null
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_kb_rituals_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "temple_kb_places"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_kb_route_segments: {
        Row: {
          circuit_id: string
          distance_km: number | null
          est_duration: string | null
          from_point: string
          imported_at: string
          intermediate_towns: string | null
          mode: string | null
          notes: string | null
          segment_id: string
          source: string
          to_point: string
          trek_km: number | null
        }
        ComputedFields: never
        Insert: {
          circuit_id: string
          distance_km?: number | null
          est_duration?: string | null
          from_point: string
          imported_at?: string
          intermediate_towns?: string | null
          mode?: string | null
          notes?: string | null
          segment_id: string
          source?: string
          to_point: string
          trek_km?: number | null
        }
        Update: {
          circuit_id?: string
          distance_km?: number | null
          est_duration?: string | null
          from_point?: string
          imported_at?: string
          intermediate_towns?: string | null
          mode?: string | null
          notes?: string | null
          segment_id?: string
          source?: string
          to_point?: string
          trek_km?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "temple_kb_route_segments_circuit_id_fkey"
            columns: ["circuit_id"]
            isOneToOne: false
            referencedRelation: "temple_kb_circuits"
            referencedColumns: ["circuit_id"]
          },
        ]
      }
      temple_kb_services: {
        Row: {
          booking_portals: string | null
          category: string | null
          circuit_id: string | null
          contact_phone: string | null
          details: string | null
          emergency_numbers: string | null
          food_water_guidance: string | null
          imported_at: string
          official_url: string | null
          place_id: string | null
          provider_name: string
          service_id: string
          source: string
          verification_status: string | null
          verified_date: string | null
        }
        ComputedFields: never
        Insert: {
          booking_portals?: string | null
          category?: string | null
          circuit_id?: string | null
          contact_phone?: string | null
          details?: string | null
          emergency_numbers?: string | null
          food_water_guidance?: string | null
          imported_at?: string
          official_url?: string | null
          place_id?: string | null
          provider_name: string
          service_id: string
          source?: string
          verification_status?: string | null
          verified_date?: string | null
        }
        Update: {
          booking_portals?: string | null
          category?: string | null
          circuit_id?: string | null
          contact_phone?: string | null
          details?: string | null
          emergency_numbers?: string | null
          food_water_guidance?: string | null
          imported_at?: string
          official_url?: string | null
          place_id?: string | null
          provider_name?: string
          service_id?: string
          source?: string
          verification_status?: string | null
          verified_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "temple_kb_services_circuit_id_fkey"
            columns: ["circuit_id"]
            isOneToOne: false
            referencedRelation: "temple_kb_circuits"
            referencedColumns: ["circuit_id"]
          },
          {
            foreignKeyName: "temple_kb_services_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "temple_kb_places"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_kb_start_plans: {
        Row: {
          alternative_routes: string | null
          circuit_id: string
          entry_gateway: string | null
          imported_at: string
          origin_region: string
          overnight_stops: string | null
          plan_id: string
          recommended_days: string | null
          route_sequence: string | null
          source: string
          starting_hubs: string | null
        }
        ComputedFields: never
        Insert: {
          alternative_routes?: string | null
          circuit_id: string
          entry_gateway?: string | null
          imported_at?: string
          origin_region: string
          overnight_stops?: string | null
          plan_id: string
          recommended_days?: string | null
          route_sequence?: string | null
          source?: string
          starting_hubs?: string | null
        }
        Update: {
          alternative_routes?: string | null
          circuit_id?: string
          entry_gateway?: string | null
          imported_at?: string
          origin_region?: string
          overnight_stops?: string | null
          plan_id?: string
          recommended_days?: string | null
          route_sequence?: string | null
          source?: string
          starting_hubs?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "temple_kb_start_plans_circuit_id_fkey"
            columns: ["circuit_id"]
            isOneToOne: false
            referencedRelation: "temple_kb_circuits"
            referencedColumns: ["circuit_id"]
          },
        ]
      }
      temple_kb_topics: {
        Row: {
          id: string
          kind: string
          name_en: string
          name_te: string
          provenance: NonNullable<Json>
          source_note: string | null
          summary_en: string | null
          summary_te: string | null
          updated_at: string
          verification: string
          verified_at: string | null
          verified_by: string | null
          visibility: string
        }
        ComputedFields: never
        Insert: {
          id: string
          kind: string
          name_en: string
          name_te: string
          provenance?: NonNullable<Json>
          source_note?: string | null
          summary_en?: string | null
          summary_te?: string | null
          updated_at?: string
          verification?: string
          verified_at?: string | null
          verified_by?: string | null
          visibility?: string
        }
        Update: {
          id?: string
          kind?: string
          name_en?: string
          name_te?: string
          provenance?: NonNullable<Json>
          source_note?: string | null
          summary_en?: string | null
          summary_te?: string | null
          updated_at?: string
          verification?: string
          verified_at?: string | null
          verified_by?: string | null
          visibility?: string
        }
        Relationships: []
      }
      temple_kb_travel: {
        Row: {
          altitude_m: number | null
          bus_hub: string | null
          circuit_ids: string[]
          deity: string | null
          district: string | null
          dress_code: string | null
          etiquette_note: string | null
          imported_at: string
          lat: number | null
          local_languages: string | null
          lon: number | null
          medical_weather_note: string | null
          name_en: string
          nearby_sacred_places: string | null
          nearest_airport: string | null
          nearest_railway: string | null
          official_url: string | null
          photography_rule: string | null
          place_id: string
          senior_disabled_assist: string | null
          source: string
          source_id: string
          timings_general: string | null
          trek_required: string | null
          verification_status: string | null
          verified_date: string | null
        }
        ComputedFields: never
        Insert: {
          altitude_m?: number | null
          bus_hub?: string | null
          circuit_ids?: string[]
          deity?: string | null
          district?: string | null
          dress_code?: string | null
          etiquette_note?: string | null
          imported_at?: string
          lat?: number | null
          local_languages?: string | null
          lon?: number | null
          medical_weather_note?: string | null
          name_en: string
          nearby_sacred_places?: string | null
          nearest_airport?: string | null
          nearest_railway?: string | null
          official_url?: string | null
          photography_rule?: string | null
          place_id: string
          senior_disabled_assist?: string | null
          source?: string
          source_id: string
          timings_general?: string | null
          trek_required?: string | null
          verification_status?: string | null
          verified_date?: string | null
        }
        Update: {
          altitude_m?: number | null
          bus_hub?: string | null
          circuit_ids?: string[]
          deity?: string | null
          district?: string | null
          dress_code?: string | null
          etiquette_note?: string | null
          imported_at?: string
          lat?: number | null
          local_languages?: string | null
          lon?: number | null
          medical_weather_note?: string | null
          name_en?: string
          nearby_sacred_places?: string | null
          nearest_airport?: string | null
          nearest_railway?: string | null
          official_url?: string | null
          photography_rule?: string | null
          place_id?: string
          senior_disabled_assist?: string | null
          source?: string
          source_id?: string
          timings_general?: string | null
          trek_required?: string | null
          verification_status?: string | null
          verified_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "temple_kb_travel_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: true
            referencedRelation: "temple_kb_places"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_kb_waters: {
        Row: {
          collection_rule: string | null
          imported_at: string
          name: string
          place_id: string
          safety_note: string | null
          source: string
          type: string | null
          water_id: string
        }
        ComputedFields: never
        Insert: {
          collection_rule?: string | null
          imported_at?: string
          name: string
          place_id: string
          safety_note?: string | null
          source?: string
          type?: string | null
          water_id: string
        }
        Update: {
          collection_rule?: string | null
          imported_at?: string
          name?: string
          place_id?: string
          safety_note?: string | null
          source?: string
          type?: string | null
          water_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_kb_waters_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "temple_kb_places"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_member_roles: {
        Row: {
          can_appoint: boolean
          granted_at: string
          granted_by: string
          phone_e164: string
          role: string
          temple_id: string
        }
        ComputedFields: never
        Insert: {
          can_appoint?: boolean
          granted_at?: string
          granted_by: string
          phone_e164: string
          role?: string
          temple_id: string
        }
        Update: {
          can_appoint?: boolean
          granted_at?: string
          granted_by?: string
          phone_e164?: string
          role?: string
          temple_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_member_roles_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "temple_member_roles_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_outbox: {
        Row: {
          body: string
          code: string | null
          created_at: string
          id: number
          kind: string
          sent_at: string | null
          to_phone: string
        }
        ComputedFields: never
        Insert: {
          body: string
          code?: string | null
          created_at?: string
          id?: never
          kind: string
          sent_at?: string | null
          to_phone: string
        }
        Update: {
          body?: string
          code?: string | null
          created_at?: string
          id?: never
          kind?: string
          sent_at?: string | null
          to_phone?: string
        }
        Relationships: []
      }
      temple_owner_verified: {
        Row: {
          note: string | null
          temple_id: string
          verified_at: string
          verified_by: string
        }
        ComputedFields: never
        Insert: {
          note?: string | null
          temple_id: string
          verified_at?: string
          verified_by: string
        }
        Update: {
          note?: string | null
          temple_id?: string
          verified_at?: string
          verified_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_owner_verified_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: true
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_participation: {
        Row: {
          action: string
          created_at: string
          event_id: string
          id: number
          note: string | null
          watcher_phone_e164: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          event_id: string
          id?: never
          note?: string | null
          watcher_phone_e164?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          event_id?: string
          id?: never
          note?: string | null
          watcher_phone_e164?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "temple_participation_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "temple_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "temple_participation_watcher_fkey"
            columns: ["watcher_phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      temple_pujaris: {
        Row: {
          decided_at: string | null
          phone_e164: string
          requested_at: string
          status: string
          temple_id: string
        }
        ComputedFields: never
        Insert: {
          decided_at?: string | null
          phone_e164: string
          requested_at?: string
          status?: string
          temple_id: string
        }
        Update: {
          decided_at?: string | null
          phone_e164?: string
          requested_at?: string
          status?: string
          temple_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_pujaris_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "temple_pujaris_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_sevas: {
        Row: {
          at_time: string
          created_at: string
          id: string
          name: string
          temple_id: string
        }
        ComputedFields: never
        Insert: {
          at_time: string
          created_at?: string
          id?: string
          name: string
          temple_id: string
        }
        Update: {
          at_time?: string
          created_at?: string
          id?: string
          name?: string
          temple_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_sevas_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_space_circle: {
        Row: {
          joined_at: string
          phone_e164: string
          temple_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          phone_e164: string
          temple_id: string
        }
        Update: {
          joined_at?: string
          phone_e164?: string
          temple_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_space_circle_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "temple_space_circle_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_space_delegates: {
        Row: {
          activity: string
          granted_at: string
          granted_by: string
          phone_e164: string
          temple_id: string
          until_on: string
        }
        ComputedFields: never
        Insert: {
          activity: string
          granted_at?: string
          granted_by: string
          phone_e164: string
          temple_id: string
          until_on: string
        }
        Update: {
          activity?: string
          granted_at?: string
          granted_by?: string
          phone_e164?: string
          temple_id?: string
          until_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_space_delegates_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "temple_space_delegates_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_space_editors: {
        Row: {
          added_at: string
          phone_e164: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          phone_e164: string
        }
        Update: {
          added_at?: string
          phone_e164?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_space_editors_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: true
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      temple_space_help: {
        Row: {
          body: string
          by_phone: string
          created_at: string
          id: string
          status: string
          temple_id: string | null
          topic: string
        }
        ComputedFields: never
        Insert: {
          body: string
          by_phone: string
          created_at?: string
          id?: string
          status?: string
          temple_id?: string | null
          topic: string
        }
        Update: {
          body?: string
          by_phone?: string
          created_at?: string
          id?: string
          status?: string
          temple_id?: string | null
          topic?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_space_help_by_phone_fkey"
            columns: ["by_phone"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "temple_space_help_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_space_home: {
        Row: {
          boxes: NonNullable<Json>
          greeting: string | null
          temple_id: string
          tone: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          boxes?: NonNullable<Json>
          greeting?: string | null
          temple_id: string
          tone?: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          boxes?: NonNullable<Json>
          greeting?: string | null
          temple_id?: string
          tone?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_space_home_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: true
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_space_kshetra: {
        Row: {
          deity: string
          hidden: boolean
          id: string
          known: string
          name: string
          place: string
          sort: number
          state: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          deity: string
          hidden?: boolean
          id: string
          known: string
          name: string
          place: string
          sort?: number
          state: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          deity?: string
          hidden?: boolean
          id?: string
          known?: string
          name?: string
          place?: string
          sort?: number
          state?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      temple_space_media: {
        Row: {
          by_phone: string
          caption: string | null
          created_at: string
          id: string
          image: string | null
          kind: string
          rights: string | null
          status: string
          temple_id: string
          youtube_id: string | null
        }
        ComputedFields: never
        Insert: {
          by_phone: string
          caption?: string | null
          created_at?: string
          id?: string
          image?: string | null
          kind: string
          rights?: string | null
          status?: string
          temple_id: string
          youtube_id?: string | null
        }
        Update: {
          by_phone?: string
          caption?: string | null
          created_at?: string
          id?: string
          image?: string | null
          kind?: string
          rights?: string | null
          status?: string
          temple_id?: string
          youtube_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "temple_space_media_by_phone_fkey"
            columns: ["by_phone"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "temple_space_media_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_space_posts: {
        Row: {
          body: string | null
          by_phone: string
          created_at: string
          id: string
          kind: string
          place: string | null
          starts_at: string | null
          status: string
          sub: string | null
          temple_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          by_phone: string
          created_at?: string
          id?: string
          kind: string
          place?: string | null
          starts_at?: string | null
          status?: string
          sub?: string | null
          temple_id: string
          title: string
        }
        Update: {
          body?: string | null
          by_phone?: string
          created_at?: string
          id?: string
          kind?: string
          place?: string | null
          starts_at?: string | null
          status?: string
          sub?: string | null
          temple_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_space_posts_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_space_programmes: {
        Row: {
          audio: string | null
          by_phone: string
          created_at: string
          group_name: string
          id: string
          kind: string
          lat: number | null
          lng: number | null
          mode: string
          place: string | null
          starts_at: string | null
          status: string
          temple_id: string
          title: string
          youtube_id: string | null
        }
        ComputedFields: never
        Insert: {
          audio?: string | null
          by_phone: string
          created_at?: string
          group_name: string
          id?: string
          kind: string
          lat?: number | null
          lng?: number | null
          mode?: string
          place?: string | null
          starts_at?: string | null
          status?: string
          temple_id: string
          title: string
          youtube_id?: string | null
        }
        Update: {
          audio?: string | null
          by_phone?: string
          created_at?: string
          group_name?: string
          id?: string
          kind?: string
          lat?: number | null
          lng?: number | null
          mode?: string
          place?: string | null
          starts_at?: string | null
          status?: string
          temple_id?: string
          title?: string
          youtube_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "temple_space_programmes_by_phone_fkey"
            columns: ["by_phone"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "temple_space_programmes_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_space_repeats: {
        Row: {
          at_time: string
          by_phone: string
          created_at: string
          id: string
          monthday: number | null
          place: string | null
          rule: string
          temple_id: string
          title: string
          until_on: string | null
          weekday: number | null
        }
        ComputedFields: never
        Insert: {
          at_time: string
          by_phone: string
          created_at?: string
          id?: string
          monthday?: number | null
          place?: string | null
          rule: string
          temple_id: string
          title: string
          until_on?: string | null
          weekday?: number | null
        }
        Update: {
          at_time?: string
          by_phone?: string
          created_at?: string
          id?: string
          monthday?: number | null
          place?: string | null
          rule?: string
          temple_id?: string
          title?: string
          until_on?: string | null
          weekday?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "temple_space_repeats_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_space_reports: {
        Row: {
          body: string
          created_at: string
          expires_at: string
          id: string
          kind: string
          phone_e164: string
          source: string
          status: string
          temple_id: string
          wait_minutes: number | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          expires_at: string
          id?: string
          kind: string
          phone_e164: string
          source: string
          status?: string
          temple_id: string
          wait_minutes?: number | null
        }
        Update: {
          body?: string
          created_at?: string
          expires_at?: string
          id?: string
          kind?: string
          phone_e164?: string
          source?: string
          status?: string
          temple_id?: string
          wait_minutes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "temple_space_reports_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "temple_space_reports_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_space_rsvp: {
        Row: {
          created_at: string
          phone_e164: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          phone_e164: string
          post_id: string
        }
        Update: {
          created_at?: string
          phone_e164?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_space_rsvp_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "temple_space_rsvp_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "temple_space_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_space_sponsors: {
        Row: {
          body: string | null
          by_phone: string
          commercial_ok_at: string | null
          commercial_ok_by: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          ends_on: string | null
          from_kind: string
          id: string
          kind: string
          name: string
          starts_on: string | null
          status: string
          temple_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          by_phone: string
          commercial_ok_at?: string | null
          commercial_ok_by?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          ends_on?: string | null
          from_kind: string
          id?: string
          kind: string
          name: string
          starts_on?: string | null
          status?: string
          temple_id: string
          title: string
        }
        Update: {
          body?: string | null
          by_phone?: string
          commercial_ok_at?: string | null
          commercial_ok_by?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          ends_on?: string | null
          from_kind?: string
          id?: string
          kind?: string
          name?: string
          starts_on?: string | null
          status?: string
          temple_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_space_sponsors_by_phone_fkey"
            columns: ["by_phone"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
          {
            foreignKeyName: "temple_space_sponsors_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_space_story: {
        Row: {
          body: string
          by_phone: string
          created_at: string
          id: string
          kind: string
          source: string | null
          temple_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          by_phone: string
          created_at?: string
          id?: string
          kind: string
          source?: string | null
          temple_id: string
        }
        Update: {
          body?: string
          by_phone?: string
          created_at?: string
          id?: string
          kind?: string
          source?: string | null
          temple_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_space_story_temple_id_fkey"
            columns: ["temple_id"]
            isOneToOne: false
            referencedRelation: "temple_temples"
            referencedColumns: ["id"]
          },
        ]
      }
      temple_temples: {
        Row: {
          about: string | null
          added_by: string
          created_at: string
          deity: string | null
          festivals: string | null
          hidden: boolean
          id: string
          lat: number | null
          lng: number | null
          name: string
          timings: string | null
          town: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          added_by: string
          created_at?: string
          deity?: string | null
          festivals?: string | null
          hidden?: boolean
          id?: string
          lat?: number | null
          lng?: number | null
          name: string
          timings?: string | null
          town?: string | null
          updated_at?: string
        }
        Update: {
          about?: string | null
          added_by?: string
          created_at?: string
          deity?: string | null
          festivals?: string | null
          hidden?: boolean
          id?: string
          lat?: number | null
          lng?: number | null
          name?: string
          timings?: string | null
          town?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_temples_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      temple_web_codes: {
        Row: {
          code_hash: string
          created_at: string
          expires_at: string
          phone_e164: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          expires_at?: string
          phone_e164: string
          used_at?: string | null
        }
        Update: {
          code_hash?: string
          created_at?: string
          expires_at?: string
          phone_e164?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "temple_web_codes_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      temple_web_devices: {
        Row: {
          created_at: string
          expires_at: string
          last_used_at: string
          phone_e164: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          last_used_at?: string
          phone_e164: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          last_used_at?: string
          phone_e164?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "temple_web_devices_phone_e164_fkey"
            columns: ["phone_e164"]
            isOneToOne: false
            referencedRelation: "temple_bot_users"
            referencedColumns: ["phone_e164"]
          },
        ]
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
        ComputedFields: never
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
          lat: number | null
          leaves_at: string
          lng: number | null
          located_at: string | null
          phone: string | null
          status: string
          to_place: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_hash?: string | null
          from_place: string
          id?: string
          lat?: number | null
          leaves_at: string
          lng?: number | null
          located_at?: string | null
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
          lat?: number | null
          leaves_at?: string
          lng?: number | null
          located_at?: string | null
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
        ComputedFields: never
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
      transport_seat_requests: {
        Row: {
          announcement_id: string
          created_at: string
          device_hash: string
          id: string
          name: string | null
          phone: string
          seats: number
          status: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          created_at?: string
          device_hash: string
          id?: string
          name?: string | null
          phone: string
          seats?: number
          status?: string
        }
        Update: {
          announcement_id?: string
          created_at?: string
          device_hash?: string
          id?: string
          name?: string | null
          phone?: string
          seats?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "transport_seat_requests_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "transport_driver_announcements"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
      user_pins: {
        Row: {
          created_at: string
          pin: string
          unlock_fails: number
          unlock_locked_until: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          pin: string
          unlock_fails?: number
          unlock_locked_until?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          pin?: string
          unlock_fails?: number
          unlock_locked_until?: string | null
          user_id?: string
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      wa_biz_sessions: {
        Row: {
          business_id: string
          business_name: string
          expires_at: string
          kind: string
          wa_number: string
          worker_n: number | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          business_name: string
          expires_at?: string
          kind: string
          wa_number: string
          worker_n?: number | null
        }
        Update: {
          business_id?: string
          business_name?: string
          expires_at?: string
          kind?: string
          wa_number?: string
          worker_n?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "wa_biz_sessions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      wa_business_login_fails: {
        Row: {
          business_id: string
          failed: number
          locked_until: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          failed?: number
          locked_until?: string | null
        }
        Update: {
          business_id?: string
          failed?: number
          locked_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wa_business_login_fails_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      wa_business_logins: {
        Row: {
          business_id: string
          code_hash: string
          created_at: string
          id: string
          kind: string
          worker_n: number | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          code_hash: string
          created_at?: string
          id?: string
          kind: string
          worker_n?: number | null
        }
        Update: {
          business_id?: string
          code_hash?: string
          created_at?: string
          id?: string
          kind?: string
          worker_n?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "wa_business_logins_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
      wa_entry_prefs: {
        Row: {
          number: string
          role: string
          service: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          number: string
          role: string
          service: string
          updated_at?: string
        }
        Update: {
          number?: string
          role?: string
          service?: string
          updated_at?: string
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
        ComputedFields: never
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
      wa_go_links: {
        Row: {
          code_hash: string
          created_at: string
          expires_at: string
          path: string
          used_at: string | null
          user_id: string
          wa_number: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          expires_at?: string
          path: string
          used_at?: string | null
          user_id: string
          wa_number: string
        }
        Update: {
          code_hash?: string
          created_at?: string
          expires_at?: string
          path?: string
          used_at?: string | null
          user_id?: string
          wa_number?: string
        }
        Relationships: []
      }
      wa_guard: {
        Row: {
          first_at: string
          hits: number
          last_at: string
          note: string | null
          reasons: string[]
          reviewed_at: string | null
          reviewed_by: string | null
          source: string
          status: string
          wa_number: string
        }
        ComputedFields: never
        Insert: {
          first_at?: string
          hits?: number
          last_at?: string
          note?: string | null
          reasons?: string[]
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string
          status?: string
          wa_number: string
        }
        Update: {
          first_at?: string
          hits?: number
          last_at?: string
          note?: string | null
          reasons?: string[]
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string
          status?: string
          wa_number?: string
        }
        Relationships: []
      }
      wa_link_attempts: {
        Row: {
          at: string
          id: number
          wa_number: string
        }
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
          payload: NonNullable<Json>
          wa_number: string
        }
        ComputedFields: never
        Insert: {
          action: string
          expires_at: string
          payload?: NonNullable<Json>
          wa_number: string
        }
        Update: {
          action?: string
          expires_at?: string
          payload?: NonNullable<Json>
          wa_number?: string
        }
        Relationships: []
      }
      wa_pins: {
        Row: {
          fails: number
          locked_until: string | null
          pin_hash: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          fails?: number
          locked_until?: string | null
          pin_hash: string
          updated_at?: string
          user_id: string
        }
        Update: {
          fails?: number
          locked_until?: string | null
          pin_hash?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wa_reply_allow: {
        Row: {
          added_at: string
          added_by: string | null
          name: string | null
          wa_number: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          added_by?: string | null
          name?: string | null
          wa_number: string
        }
        Update: {
          added_at?: string
          added_by?: string | null
          name?: string | null
          wa_number?: string
        }
        Relationships: []
      }
      wa_reply_settings: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: number
          open_all: boolean
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: number
          open_all?: boolean
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: number
          open_all?: boolean
        }
        Relationships: []
      }
      wa_roles: {
        Row: {
          number: string
          picked_at: string
          role: string
        }
        ComputedFields: never
        Insert: {
          number: string
          picked_at?: string
          role: string
        }
        Update: {
          number?: string
          picked_at?: string
          role?: string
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
        ComputedFields: never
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
        ComputedFields: never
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
          payload: NonNullable<Json>
          processed_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          available_at?: string
          created_at?: string
          event_key: string
          id?: never
          last_error?: string | null
          payload: NonNullable<Json>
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
          payload?: NonNullable<Json>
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
        ComputedFields: never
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
      store_box_requests: {
        Row: {
          business_id: string | null
          created_at: string | null
          created_by: string | null
          demand_id: string | null
          demand_text: string | null
          done_count: number | null
          msg_id: string | null
          public_number: string | null
          readable_result_ids: string[] | null
          status: string | null
          to_agent: string[] | null
          total_count: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "sb_work_demands_business_id_fkey"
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
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      accept_caregiver_invite: { Args: { p_code: string }; Returns: string }
      accept_ride_self: { Args: { p_ride_id: string }; Returns: Json }
      accept_ride_svc: {
        Args: { p_driver_id: string; p_ride_id: string }
        Returns: Json
      }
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
      am_directory_editor: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      am_i_tester: { Args: Record<PropertyKey, never>; Returns: boolean }
      ananda_room_do: {
        Args: { p_args?: Json; p_op: string; p_token: string }
        Returns: Json
      }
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
      au_claim_jobs: {
        Args: { n?: number }
        Returns: {
          attempts: number | null
          audio_seconds: number | null
          chars_used: number | null
          created_at: string | null
          dedup_key: string | null
          error: string | null
          hospital_id: string | null
          id: string
          input_path: string | null
          input_text: string | null
          is_test: boolean | null
          kind: string
          lang: string | null
          max_attempts: number | null
          output_path: string | null
          output_text: string | null
          patient_phone: string | null
          status: string | null
          updated_at: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "au_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      auto_admin_active: {
        Args: { p_on: boolean; p_phone: string; p_role: string }
        Returns: boolean
      }
      auto_admin_add_driver: {
        Args: { p_auto_number: string; p_name: string; p_phone: string }
        Returns: Json
      }
      auto_admin_add_passenger: {
        Args: { p_name: string; p_phone: string }
        Returns: Json
      }
      auto_admin_code: {
        Args: { p_phone: string; p_role: string }
        Returns: Json
      }
      auto_admin_live: { Args: Record<PropertyKey, never>; Returns: Json }
      auto_book: {
        Args: {
          p_key: string
          p_lat: number
          p_lng: number
          p_place: string
          p_said: string
        }
        Returns: Json
      }
      auto_device_svc: {
        Args: { p_key: string }
        Returns: {
          created_at: string
          driver_id: string | null
          id: string
          key_hash: string
          last_seen_at: string
          passenger_id: string | null
          role: string
        }
        SetofOptions: {
          from: "*"
          to: "auto_devices"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      auto_driver_accept: {
        Args: { p_key: string; p_ride_id: string }
        Returns: Json
      }
      auto_driver_beat: {
        Args: { p_key: string; p_lat: number; p_lng: number }
        Returns: Json
      }
      auto_driver_done: {
        Args: { p_key: string; p_ride_id: string }
        Returns: Json
      }
      auto_driver_duty: {
        Args: { p_key: string; p_on: boolean }
        Returns: Json
      }
      auto_driver_me: { Args: { p_key: string }; Returns: Json }
      auto_driver_messages: { Args: { p_key: string }; Returns: Json }
      auto_driver_poll: { Args: { p_key: string }; Returns: Json }
      auto_driver_say: {
        Args: { p_body: string; p_key: string }
        Returns: Json
      }
      auto_driver_skip: {
        Args: { p_key: string; p_ride_id: string }
        Returns: Json
      }
      auto_driver_start: {
        Args: { p_code: string; p_key: string; p_ride_id: string }
        Returns: Json
      }
      auto_later_cancel_svc: { Args: { p_phone: string }; Returns: number }
      auto_later_confirm_svc: {
        Args: { p_phone: string }
        Returns: {
          at: string | null
          created_at: string
          destination_name: string | null
          for_whom: string | null
          id: string
          phone: string
          pickup_lat: number | null
          pickup_lng: number | null
          pickup_place: string | null
          ride_id: string | null
          status: string
          tries: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "ride_schedules"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      auto_later_drop_svc: { Args: { p_phone: string }; Returns: number }
      auto_later_get_svc: {
        Args: { p_phone: string }
        Returns: {
          at: string | null
          created_at: string
          destination_name: string | null
          for_whom: string | null
          id: string
          phone: string
          pickup_lat: number | null
          pickup_lng: number | null
          pickup_place: string | null
          ride_id: string | null
          status: string
          tries: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "ride_schedules"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      auto_later_list_svc: {
        Args: { p_phone: string }
        Returns: {
          at: string | null
          created_at: string
          destination_name: string | null
          for_whom: string | null
          id: string
          phone: string
          pickup_lat: number | null
          pickup_lng: number | null
          pickup_place: string | null
          ride_id: string | null
          status: string
          tries: number
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "ride_schedules"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      auto_later_set_svc: {
        Args: { p_patch: Json; p_phone: string }
        Returns: {
          at: string | null
          created_at: string
          destination_name: string | null
          for_whom: string | null
          id: string
          phone: string
          pickup_lat: number | null
          pickup_lng: number | null
          pickup_place: string | null
          ride_id: string | null
          status: string
          tries: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "ride_schedules"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      auto_later_tick: { Args: Record<PropertyKey, never>; Returns: number }
      auto_norm_phone: { Args: { p: string }; Returns: string }
      auto_pair: {
        Args: { p_code: string; p_phone: string; p_role: string }
        Returns: Json
      }
      auto_passenger_cancel: { Args: { p_key: string }; Returns: Json }
      auto_passenger_me: { Args: { p_key: string }; Returns: Json }
      auto_passenger_poll: { Args: { p_key: string }; Returns: Json }
      auto_wa_book_svc: {
        Args: { p_destination: string; p_phone: string; p_transcript: string }
        Returns: {
          access_token: string
          arrived_at: string | null
          assigned_driver_id: string | null
          cancel_reason: string | null
          closed_at: string | null
          confirmed_at: string | null
          created_at: string
          destination_name: string | null
          expires_at: string | null
          fallback_call_at: string | null
          id: string
          notify_read_at: string | null
          notify_wamid: string | null
          passenger_id: string | null
          passenger_phone: string
          pickup_location: unknown
          pickup_place: string | null
          raw_transcript: string | null
          ride_code: string
          search_started_at: string | null
          source: string
          start_fails: number
          start_locked_until: string | null
          started_at: string | null
          status: string
          village: string | null
          wa_driver_told: string | null
          wa_told: string | null
        }
        SetofOptions: {
          from: "*"
          to: "ride_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      auto_wa_driver_accept_svc: {
        Args: { p_phone: string; p_ride: string }
        Returns: Json
      }
      auto_wa_driver_arrived_svc: { Args: { p_phone: string }; Returns: Json }
      auto_wa_driver_done_svc: { Args: { p_phone: string }; Returns: Json }
      auto_wa_driver_due_svc: {
        Args: Record<PropertyKey, never>
        Returns: {
          body: string
          destination_name: string
          distance_km: number
          expires_at: string
          kind: string
          phone: string
          pickup_place: string
          ride_id: string
        }[]
      }
      auto_wa_driver_loc_svc: {
        Args: { p_lat: number; p_lng: number; p_phone: string }
        Returns: Json
      }
      auto_wa_driver_me_svc: { Args: { p_phone: string }; Returns: Json }
      auto_wa_driver_of: {
        Args: { p_phone: string }
        Returns: {
          active: boolean
          auto_number: string
          created_at: string
          home_stand: string | null
          id: string
          is_test: boolean
          last_location: unknown
          last_ping_at: string | null
          name: string
          name_te: string | null
          pair_code: string | null
          pair_fails: number
          phone: string
          push_token: string | null
          route_corridor: string | null
          status: string
          user_id: string | null
          wa_loc_at: string | null
          wa_online_until: string | null
        }
        SetofOptions: {
          from: "*"
          to: "drivers"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      auto_wa_driver_off_svc: { Args: { p_phone: string }; Returns: Json }
      auto_wa_driver_offer: {
        Args: { p_driver: string; p_ride: string }
        Returns: string
      }
      auto_wa_driver_pending: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      auto_wa_driver_say_svc: {
        Args: { p_body: string; p_phone: string }
        Returns: Json
      }
      auto_wa_driver_skip_svc: {
        Args: { p_phone: string; p_ride: string }
        Returns: Json
      }
      auto_wa_driver_start_svc: {
        Args: { p_code: string; p_phone: string }
        Returns: Json
      }
      auto_wa_due_svc: {
        Args: Record<PropertyKey, never>
        Returns: {
          auto_number: string
          destination_name: string
          driver_name: string
          driver_name_te: string
          driver_phone: string
          event: string
          phone: string
          ride_code: string
          ride_id: string
        }[]
      }
      auto_wa_event: {
        Args: {
          r: Omit<
            Database["public"]["Tables"]["ride_requests"]["Row"],
            Database["public"]["Tables"]["ride_requests"]["ComputedFields"]
          >
        }
        Returns: string
      }
      auto_wa_key_ok: { Args: { p_key: string }; Returns: boolean }
      auto_wa_kick_svc: { Args: Record<PropertyKey, never>; Returns: boolean }
      auto_wa_msgs_due_svc: {
        Args: Record<PropertyKey, never>
        Returns: {
          body: string
          driver_name: string
          id: number
          phone: string
        }[]
      }
      auto_wa_pickup_svc: {
        Args: { p_place: string; p_ride_id: string }
        Returns: number
      }
      auto_wa_register_svc: {
        Args: { p_name: string; p_phone: string }
        Returns: Json
      }
      auto_wa_ride_say_svc: {
        Args: { p_body: string; p_phone: string }
        Returns: Json
      }
      awaiting_ride_svc: {
        Args: { p_passenger_phone: string }
        Returns: {
          access_token: string
          arrived_at: string | null
          assigned_driver_id: string | null
          cancel_reason: string | null
          closed_at: string | null
          confirmed_at: string | null
          created_at: string
          destination_name: string | null
          expires_at: string | null
          fallback_call_at: string | null
          id: string
          notify_read_at: string | null
          notify_wamid: string | null
          passenger_id: string | null
          passenger_phone: string
          pickup_location: unknown
          pickup_place: string | null
          raw_transcript: string | null
          ride_code: string
          search_started_at: string | null
          source: string
          start_fails: number
          start_locked_until: string | null
          started_at: string | null
          status: string
          village: string | null
          wa_driver_told: string | null
          wa_told: string | null
        }
        SetofOptions: {
          from: "*"
          to: "ride_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      biz_talk_callback: {
        Args: {
          p_address: string
          p_name: string
          p_phone: string
          p_word: string
        }
        Returns: Json
      }
      biz_talk_read: { Args: { p_word: string }; Returns: Json }
      bo_close_svc: { Args: { p_phone: string; p_post: string }; Returns: Json }
      bo_draft_svc: { Args: { p_phone: string }; Returns: Json }
      bo_interest_svc: {
        Args: { p_name: string; p_phone: string; p_post: string }
        Returns: Json
      }
      bo_list_svc: { Args: { p_phone: string }; Returns: Json }
      bo_mine_svc: { Args: { p_phone: string }; Returns: Json }
      bo_publish_svc: {
        Args: { p_phone: string; p_text: string; p_village: string }
        Returns: Json
      }
      bo_share_svc: {
        Args: { p_interest: string; p_owner: string }
        Returns: Json
      }
      bo_start_svc: {
        Args: { p_kind: string; p_name: string; p_phone: string }
        Returns: Json
      }
      bo_text_problem: { Args: { p: string }; Returns: string }
      bo_view_svc: { Args: { p_id: string }; Returns: Json }
      bot_admin_activity: { Args: Record<PropertyKey, never>; Returns: Json }
      bs_is_owner: { Args: { p_shop: string }; Returns: boolean }
      bs_photo_ok: { Args: { p_name: string }; Returns: boolean }
      bs_reserved_word: { Args: { p_word: string }; Returns: boolean }
      bs_set_owner: {
        Args: { p_email: string; p_shop: string }
        Returns: string
      }
      bs_wa_add_product: {
        Args: {
          p_expires: string
          p_media_id: string
          p_name: string
          p_number: string
          p_price_paise: number
          p_section: string
        }
        Returns: string
      }
      bs_wa_create_shop: {
        Args: {
          p_area: string
          p_kind: string
          p_name: string
          p_number: string
          p_word: string
        }
        Returns: string
      }
      bs_wa_hide_product: {
        Args: { p_number: string; p_product: string }
        Returns: boolean
      }
      bs_wa_me: {
        Args: { p_number: string }
        Returns: {
          active: boolean
          area: string
          id: string
          kind: string
          name: string
          word: string
        }[]
      }
      bs_wa_my_products: {
        Args: { p_number: string }
        Returns: {
          active: boolean
          id: string
          name: string
          price_paise: number
          section: string
          wa_media_expires: string
        }[]
      }
      bs_wa_my_requests: {
        Args: { p_number: string }
        Returns: {
          created_at: string
          customer_wa: string
          id: string
          phone: string
          product: string
          status: string
        }[]
      }
      bs_wa_products: {
        Args: { p_offset: number; p_section: string; p_shop: string }
        Returns: {
          brand: string
          colour: string
          fabric: string
          id: string
          name: string
          name_te: string
          note: string
          photo_path: string
          price_paise: number
          size: string
          unit: string
          wa_media_id: string
        }[]
      }
      bs_wa_request: {
        Args: { p_customer: string; p_product: string }
        Returns: {
          owner_wa: string
          product: string
          shop_name: string
        }[]
      }
      bs_wa_sections: {
        Args: { p_shop: string }
        Returns: {
          items: number
          section: string
        }[]
      }
      bs_wa_shop: {
        Args: { p_word: string }
        Returns: {
          about: string
          area: string
          id: string
          kind: string
          name: string
          name_te: string
          owner_wa: string
          word: string
        }[]
      }
      business_plan_of: { Args: { p_business: string }; Returns: string }
      bz_admin_add_owner: {
        Args: { p_email: string; p_word: string }
        Returns: Json
      }
      bz_admin_create: {
        Args: { p_kind: string; p_name: string; p_word: string }
        Returns: Json
      }
      bz_admin_list: { Args: Record<PropertyKey, never>; Returns: Json }
      bz_admin_remove: { Args: { p_word: string }; Returns: Json }
      bz_admin_set_live: {
        Args: { p_cap: number; p_on: boolean; p_word: string }
        Returns: Json
      }
      bz_app_owner_of: { Args: { p_word: string }; Returns: string }
      bz_kb_add: {
        Args: {
          p_biz: string
          p_body: string
          p_phone: string
          p_title: string
          p_topic: string
        }
        Returns: boolean
      }
      bz_kb_list: { Args: { p_biz: string }; Returns: Json }
      bz_lead_add: {
        Args: {
          p_biz: string
          p_key: string
          p_kind: string
          p_phone: string
          p_text: string
        }
        Returns: Json
      }
      bz_live_claim: { Args: { p_cap: number; p_word: string }; Returns: Json }
      bz_make_word: {
        Args: { p_name: string; p_word: string }
        Returns: string
      }
      bz_my_businesses: { Args: Record<PropertyKey, never>; Returns: Json }
      bz_open: { Args: { p_phone: string; p_word: string }; Returns: Json }
      bz_owner_go_live: { Args: { p_word: string }; Returns: Json }
      bz_owner_live_off: { Args: { p_word: string }; Returns: Json }
      bz_owner_remove: {
        Args: { p_key: string; p_word: string }
        Returns: Json
      }
      bz_owner_rename: {
        Args: { p_name: string; p_word: string }
        Returns: Json
      }
      bz_owner_save: {
        Args: { p_body: string; p_key: string; p_topic: string; p_word: string }
        Returns: Json
      }
      bz_owners: { Args: { p_biz: string }; Returns: string[] }
      bz_register: {
        Args: { p_kind: string; p_name: string; p_word?: string }
        Returns: Json
      }
      bz_report_add: {
        Args: {
          p_biz: string
          p_key: string
          p_kind: string
          p_note: string
          p_paise: number
          p_phone: string
        }
        Returns: Json
      }
      bz_staff_of: { Args: { p_phone: string }; Returns: Json }
      bz_state_get: { Args: { p_phone: string }; Returns: Json }
      bz_state_set: {
        Args: { p_phone: string; p_state: Json }
        Returns: undefined
      }
      bz_summary: {
        Args: { p_biz: string; p_day: string; p_phone: string }
        Returns: Json
      }
      bz_tts_claim: { Args: { p_cap?: number; p_n: number }; Returns: boolean }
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
      can_publish_videos: { Args: Record<PropertyKey, never>; Returns: boolean }
      can_read_shared_vault_object: {
        Args: { p_name: string }
        Returns: boolean
      }
      can_review_capture: { Args: { p_business: string }; Returns: boolean }
      can_review_capture_object: { Args: { p_path: string }; Returns: boolean }
      can_see_visit: { Args: { p_visit: string }; Returns: boolean }
      can_treat_visit: { Args: { p_visit: string }; Returns: boolean }
      cancel_by_phone_svc: {
        Args: { p_passenger_phone: string }
        Returns: Json
      }
      cancel_order: { Args: { p_order: string }; Returns: string }
      cancel_preorder: { Args: { p_id: string }; Returns: undefined }
      cancel_ride_by_token_svc: { Args: { p_token: string }; Returns: Json }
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
        Args: Record<PropertyKey, never>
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
      check_my_pin: { Args: { p_pin: string }; Returns: Json }
      check_own_pin: { Args: { p_pin: string }; Returns: Json }
      claim_claude_read: { Args: { p_draft: string }; Returns: boolean }
      claim_driver_self: {
        Args: { p_code: string; p_phone: string }
        Returns: Json
      }
      claim_fallback_calls_svc: {
        Args: Record<PropertyKey, never>
        Returns: {
          passenger_phone: string
          ride_id: string
          status: string
        }[]
      }
      claim_message_svc: { Args: { p_wamid: string }; Returns: boolean }
      claim_vital_delivery: {
        Args: { p_day: string; p_user: string }
        Returns: boolean
      }
      claude_read_limit_of: { Args: { p_business: string }; Returns: number }
      claude_read_month: { Args: Record<PropertyKey, never>; Returns: string }
      close_care_inquiry: { Args: { p_id: string }; Returns: undefined }
      complete_ride_self: { Args: { p_ride_id: string }; Returns: Json }
      complete_ride_svc: {
        Args: { p_driver_id: string; p_ride_id: string }
        Returns: boolean
      }
      confirm_chemist_capture: {
        Args: { p_details: Json; p_id: string; p_verified: boolean }
        Returns: string
      }
      confirm_handover: {
        Args: { p_code: string; p_kind: string; p_ref: string }
        Returns: Json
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
      create_ride_svc: {
        Args: {
          p_destination: string
          p_passenger_phone: string
          p_transcript: string
        }
        Returns: {
          access_token: string
          arrived_at: string | null
          assigned_driver_id: string | null
          cancel_reason: string | null
          closed_at: string | null
          confirmed_at: string | null
          created_at: string
          destination_name: string | null
          expires_at: string | null
          fallback_call_at: string | null
          id: string
          notify_read_at: string | null
          notify_wamid: string | null
          passenger_id: string | null
          passenger_phone: string
          pickup_location: unknown
          pickup_place: string | null
          raw_transcript: string | null
          ride_code: string
          search_started_at: string | null
          source: string
          start_fails: number
          start_locked_until: string | null
          started_at: string | null
          status: string
          village: string | null
          wa_driver_told: string | null
          wa_told: string | null
        }
        SetofOptions: {
          from: "*"
          to: "ride_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_trade_invite: { Args: { p_distributor: string }; Returns: string }
      create_wa_link_code: { Args: Record<PropertyKey, never>; Returns: string }
      cu_can_upload: { Args: Record<PropertyKey, never>; Returns: boolean }
      cu_decide: {
        Args: {
          p_action: string
          p_checks?: Json
          p_counts?: Json
          p_upload: string
        }
        Returns: number
      }
      cu_invite_find: {
        Args: { p_code: string }
        Returns: Record<string, unknown>
      }
      cu_invite_new: {
        Args: { p_company: string; p_test?: boolean }
        Returns: string
      }
      cu_invite_open: { Args: { p_code: string }; Returns: Json }
      cu_invite_submit: {
        Args: { p_code: string; p_list: Json; p_rows: Json }
        Returns: Json
      }
      cu_owner_mails: { Args: Record<PropertyKey, never>; Returns: string[] }
      cu_submit: { Args: { p_list: Json; p_rows: Json }; Returns: string }
      decide_return: {
        Args: {
          p_accept: boolean
          p_credit: number
          p_id: string
          p_note: string
        }
        Returns: string
      }
      decline_ride_self: { Args: { p_ride_id: string }; Returns: Json }
      decline_ride_svc: {
        Args: { p_driver_id: string; p_ride_id: string }
        Returns: Json
      }
      driver_by_user_svc: {
        Args: { p_user_id: string }
        Returns: {
          active: boolean
          auto_number: string
          created_at: string
          home_stand: string | null
          id: string
          is_test: boolean
          last_location: unknown
          last_ping_at: string | null
          name: string
          name_te: string | null
          pair_code: string | null
          pair_fails: number
          phone: string
          push_token: string | null
          route_corridor: string | null
          status: string
          user_id: string | null
          wa_loc_at: string | null
          wa_online_until: string | null
        }
        SetofOptions: {
          from: "*"
          to: "drivers"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      driver_current_ride_self: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      driver_heartbeat_self: {
        Args: { p_lat: number; p_lng: number }
        Returns: undefined
      }
      driver_me_self: { Args: Record<PropertyKey, never>; Returns: Json }
      driver_open_ping_self: { Args: Record<PropertyKey, never>; Returns: Json }
      drv_web_claim: { Args: { p_code: string }; Returns: Json }
      drv_web_do: {
        Args: {
          p_action: string
          p_code?: string
          p_lat?: number
          p_lng?: number
          p_ride?: string
          p_token: string
        }
        Returns: Json
      }
      drv_web_link_svc: { Args: { p_number: string }; Returns: string }
      drv_web_phone: { Args: { p_token: string }; Returns: string }
      drv_web_signout: { Args: { p_token: string }; Returns: boolean }
      end_caregiver: { Args: { p_id: string }; Returns: undefined }
      expire_and_notify_svc: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      expire_due_rides_svc: {
        Args: Record<PropertyKey, never>
        Returns: {
          passenger_phone: string
          ride_id: string
          timed_out_driver_ids: string[]
        }[]
      }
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
      get_shop_hours: {
        Args: { p_business: string }
        Returns: {
          business_id: string
          closed_days: number[]
          closes: string
          now_state: string
          now_until: string
          open_24x7: boolean
          opens: string
          updated_at: string
        }[]
      }
      gr_accept_friend_link: {
        Args: { p_code: string; p_display: string }
        Returns: string
      }
      gr_block_user: { Args: { p_user: string }; Returns: boolean }
      gr_create_circle: {
        Args: {
          p_about: string
          p_display: string
          p_name: string
          p_private: boolean
          p_topic: string
          p_town: string
        }
        Returns: string
      }
      gr_create_group: {
        Args: {
          p_about: string
          p_display: string
          p_name: string
          p_topic: string
          p_town: string
        }
        Returns: string
      }
      gr_friend_link_info: { Args: { p_code: string }; Returns: string }
      gr_hide: { Args: { p_hidden: boolean; p_post: string }; Returns: boolean }
      gr_is_admin: { Args: { p_group: string }; Returns: boolean }
      gr_is_member: { Args: { p_group: string }; Returns: boolean }
      gr_join: {
        Args: { p_display: string; p_group: string }
        Returns: boolean
      }
      gr_join_code: {
        Args: { p_code: string; p_display: string }
        Returns: string
      }
      gr_leave: { Args: { p_group: string }; Returns: boolean }
      gr_link_ok: { Args: { p_url: string }; Returns: boolean }
      gr_make_friend_link: { Args: { p_display: string }; Returns: string }
      gr_mark_read: { Args: { p_group: string }; Returns: boolean }
      gr_media_gone: { Args: { p_posts: string[] }; Returns: number }
      gr_media_group: { Args: { p_name: string }; Returns: string }
      gr_new_code: { Args: Record<PropertyKey, never>; Returns: string }
      gr_pin: { Args: { p_group: string; p_post: string }; Returns: boolean }
      gr_post: {
        Args: {
          p_body: string
          p_group: string
          p_kind: string
          p_link: string
          p_media_bytes: number
          p_media_path: string
          p_media_type: string
          p_reply_to: string
        }
        Returns: string
      }
      gr_react: { Args: { p_emoji: string; p_post: string }; Returns: boolean }
      gr_report: { Args: { p_post: string; p_reason: string }; Returns: number }
      gr_rotate_invite: { Args: { p_group: string }; Returns: string }
      gr_set_muted: {
        Args: { p_group: string; p_muted: boolean }
        Returns: boolean
      }
      gr_text_problem: { Args: { p_text: string }; Returns: string }
      gr_unblock_user: { Args: { p_user: string }; Returns: boolean }
      gr_unread: {
        Args: Record<PropertyKey, never>
        Returns: {
          group_id: string
          muted: boolean
          n: number
        }[]
      }
      handover_customer_users: {
        Args: { p_kind: string; p_ref: string }
        Returns: string[]
      }
      handover_done: {
        Args: { p_kind: string; p_refs: string[] }
        Returns: {
          confirmed_at: string
          ref_id: string
        }[]
      }
      handover_party: {
        Args: { p_kind: string; p_ref: string }
        Returns: {
          ready: boolean
          role: string
        }[]
      }
      has_my_pin: { Args: Record<PropertyKey, never>; Returns: boolean }
      hb_can_enter: { Args: { p_number: string }; Returns: boolean }
      hb_login_link: {
        Args: { p_name: string; p_number: string }
        Returns: string
      }
      hj_claim_link: { Args: { p_code: string }; Returns: Json }
      hj_claim_login: { Args: { p_code: string }; Returns: Json }
      hj_clean_profile: { Args: { p_profile: Json }; Returns: Json }
      hj_clean_text: {
        Args: { p_max: number; p_min: number; p_text: string }
        Returns: string
      }
      hj_edit_get: { Args: { p_code: string }; Returns: Json }
      hj_edit_link: { Args: { p_number: string }; Returns: string }
      hj_edit_save: {
        Args: { p_code: string; p_profile: Json }
        Returns: boolean
      }
      hj_login_link: {
        Args: { p_name: string; p_number: string; p_role: string }
        Returns: string
      }
      hj_my_number: { Args: Record<PropertyKey, never>; Returns: string }
      hj_web_answer: {
        Args: { p_application: string; p_share: boolean }
        Returns: boolean
      }
      hj_web_applicants: { Args: { p_code: string }; Returns: Json }
      hj_web_apply: { Args: { p_code: string }; Returns: string }
      hj_web_close_job: { Args: { p_code: string }; Returns: boolean }
      hj_web_me: { Args: Record<PropertyKey, never>; Returns: Json }
      hj_web_open_jobs: {
        Args: Record<PropertyKey, never>
        Returns: {
          code: string
          created_at: string
          note: string
          pay: string
          place: string
          title: string
        }[]
      }
      hj_web_post_job: {
        Args: {
          p_note: string
          p_pay: string
          p_place: string
          p_title: string
        }
        Returns: string
      }
      hj_web_save_profile: { Args: { p_profile: Json }; Returns: string }
      hj_web_shortlist: { Args: { p_application: string }; Returns: boolean }
      hospital_file_ok: {
        Args: { p_name: string; p_write: boolean }
        Returns: boolean
      }
      ic_circle_json: { Args: { p_id: string }; Returns: Json }
      ic_feed_svc: {
        Args: { p_best?: boolean; p_phone: string }
        Returns: Json
      }
      ic_hello_svc: { Args: { p_phone: string }; Returns: Json }
      ic_home_svc: { Args: { p_phone: string }; Returns: Json }
      ic_invite_svc: { Args: { p_phone: string; p_to: string }; Returns: Json }
      ic_jobs_daily_svc: {
        Args: { p_on: boolean; p_phone: string }
        Returns: Json
      }
      ic_jobs_due_svc: {
        Args: Record<PropertyKey, never>
        Returns: {
          circle_en: string
          circle_te: string
          jobs: Json
          lang: string
          phone: string
        }[]
      }
      ic_jobs_kick_svc: { Args: Record<PropertyKey, never>; Returns: boolean }
      ic_jobs_svc: { Args: { p_phone: string }; Returns: Json }
      ic_join_by_id: { Args: { c: string; p_phone: string }; Returns: Json }
      ic_join_code_svc: {
        Args: { p_code: string; p_phone: string }
        Returns: Json
      }
      ic_join_invite_svc: { Args: { p_phone: string }; Returns: Json }
      ic_leave_svc: { Args: { p_phone: string }; Returns: Json }
      ic_list_svc: { Args: { p_phone: string }; Returns: Json }
      ic_me_svc: { Args: { p_phone: string }; Returns: Json }
      ic_mute_svc: { Args: { p_mute: boolean; p_phone: string }; Returns: Json }
      ic_name_svc: { Args: { p_name: string; p_phone: string }; Returns: Json }
      ic_new_join_code: { Args: Record<PropertyKey, never>; Returns: string }
      ic_optout_svc: { Args: { p_phone: string }; Returns: Json }
      ic_pick_svc: { Args: { p_n: number; p_phone: string }; Returns: Json }
      ic_ping_targets: {
        Args: { p_circle: string; p_except: string; p_limit: number }
        Returns: Json
      }
      ic_post_cancel_svc: { Args: { p_phone: string }; Returns: undefined }
      ic_post_open_svc: { Args: { p_phone: string }; Returns: Json }
      ic_post_svc: {
        Args: {
          p_body: string
          p_kind: string
          p_link: string
          p_media_id: string
          p_phone: string
        }
        Returns: Json
      }
      ic_react_svc: {
        Args: { p_emoji: string; p_n: number; p_phone: string }
        Returns: Json
      }
      ic_report_svc: { Args: { p_n: number; p_phone: string }; Returns: Json }
      ic_sparks: { Args: { p_phone: string }; Returns: number }
      ic_star: { Args: { p_circle: string }; Returns: Json }
      ic_streak: { Args: { p_phone: string }; Returns: number }
      ic_talk_answer_svc: {
        Args: { p_id: string; p_phone: string; p_yes: boolean }
        Returns: Json
      }
      ic_talk_svc: { Args: { p_name: string; p_phone: string }; Returns: Json }
      ic_top_svc: { Args: { p_phone: string }; Returns: Json }
      ic_wall_rows: {
        Args: { p_circle: string }
        Returns: {
          body: string
          created_at: string
          id: string
          kind: string
          link_url: string
          media_id: string
          n: number
          phone: string
        }[]
      }
      ic_wall_svc: { Args: { p_phone: string }; Returns: Json }
      ic_web_claim: { Args: { p_code: string }; Returns: Json }
      ic_web_do: {
        Args: {
          p_action: string
          p_code?: string
          p_n?: number
          p_text?: string
          p_token: string
        }
        Returns: Json
      }
      ic_web_link_svc: { Args: { p_number: string }; Returns: string }
      ic_web_phone: { Args: { p_token: string }; Returns: string }
      ic_web_signout: { Args: { p_token: string }; Returns: boolean }
      ic_who_svc: { Args: { p_phone: string }; Returns: Json }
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
      is_business_member: { Args: { p_business: string }; Returns: boolean }
      is_hospital_manager: { Args: { p_business: string }; Returns: boolean }
      is_platform_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      join_shop: {
        Args: { p_code: string; p_consent: boolean }
        Returns: string
      }
      ka_accept_ride: {
        Args: {
          p_auto_number: string
          p_key: string
          p_phone: string
          p_ride: string
        }
        Returns: Json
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
      ka_announce_move: {
        Args: { p_id: string; p_key: string; p_lat: number; p_lng: number }
        Returns: boolean
      }
      ka_announcements: {
        Args: { p_key: string }
        Returns: {
          created_at: string
          from_place: string
          id: string
          lat: number
          leaves_at: string
          lng: number
          located_at: string
          mine: boolean
          my_seats: number
          phone: string
          seats_requested: number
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
        Args: Record<PropertyKey, never>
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
      ka_my_seat_requests: {
        Args: { p_key: string }
        Returns: {
          announcement_id: string
          created_at: string
          id: string
          name: string
          phone: string
          seats: number
          to_place: string
        }[]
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
      ka_recent_seat_events: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          owner_hash: string
          request_id: string
          seats: number
          to_place: string
        }[]
      }
      ka_seat_request: {
        Args: { p_id: string; p_key: string; p_phone: string; p_seats: number }
        Returns: Json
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
          whatsapp: boolean
        }[]
      }
      ka_wa_accept_svc: {
        Args: { p_phone: string; p_ride_id: string }
        Returns: Json
      }
      ka_wa_book_svc: { Args: { p_phone: string }; Returns: Json }
      ka_wa_cancel_svc: { Args: { p_phone: string }; Returns: Json }
      ka_wa_driver_loc_svc: {
        Args: { p_lat: number; p_lng: number; p_phone: string }
        Returns: boolean
      }
      ka_wa_driver_svc: { Args: { p_phone: string }; Returns: Json }
      ka_wa_duty_svc: {
        Args: { p_on: boolean; p_phone: string }
        Returns: string
      }
      ka_wa_my_ride_svc: { Args: { p_phone: string }; Returns: Json }
      ka_wa_pickup_svc: {
        Args: {
          p_lat: number
          p_lng: number
          p_ride_id: string
          p_village: string
        }
        Returns: Json
      }
      ka_wa_retry_svc: { Args: { p_phone: string }; Returns: Json }
      ka_wa_ride_json: {
        Args: {
          r: Omit<
            Database["public"]["Tables"]["ride_requests"]["Row"],
            Database["public"]["Tables"]["ride_requests"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      ka_wa_search_svc: {
        Args: { p_ride_id: string }
        Returns: {
          distance_km: number
          driver_name: string
          driver_phone: string
        }[]
      }
      ka_wa_skip_svc: {
        Args: { p_phone: string; p_ride_id: string }
        Returns: Json
      }
      ka_wa_step_svc: {
        Args: { p_phone: string; p_ride_id: string; p_step: string }
        Returns: Json
      }
      leave_shop: { Args: { p_business: string }; Returns: undefined }
      list_business_plans: {
        Args: Record<PropertyKey, never>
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
        Args: Record<PropertyKey, never>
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
        Args: Record<PropertyKey, never>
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
        Args: Record<PropertyKey, never>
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
        Args: Record<PropertyKey, never>
        Returns: {
          business_id: string
          collect_by: string
          created_at: string
          id: string
          items: Json
          note: string
          price_paise: number
          shop_name: string
          shop_reply: string
          status: string
          updated_at: string
        }[]
      }
      list_my_record_shares: {
        Args: Record<PropertyKey, never>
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
        Args: Record<PropertyKey, never>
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
          collect_by: string
          created_at: string
          id: string
          items: Json
          note: string
          patient_name: string
          patient_phone: string
          price_paise: number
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
      lt_announce: {
        Args: {
          p_age_from?: number
          p_age_to?: number
          p_body: string
          p_days: number
          p_for_kids?: boolean
          p_free: boolean
          p_kind: string
          p_link: string
          p_media_path: string
          p_media_type: string
          p_seats: number
          p_subject: string
          p_title: string
          p_town: string
          p_when: string
        }
        Returns: string
      }
      lt_answer: {
        Args: { p_accept: boolean; p_phone?: string; p_request: string }
        Returns: string
      }
      lt_ask: {
        Args: {
          p_for_child: boolean
          p_name: string
          p_note: string
          p_phone: string
          p_post: string
        }
        Returns: string
      }
      lt_browse: {
        Args: {
          p_kids?: boolean
          p_kind?: string
          p_limit?: number
          p_q?: string
        }
        Returns: Json
      }
      lt_cancel: { Args: { p_request: string }; Returns: boolean }
      lt_check_text: { Args: { p: string[] }; Returns: undefined }
      lt_clean: { Args: { p: string }; Returns: string }
      lt_hide: { Args: { p_hidden: boolean; p_post: string }; Returns: boolean }
      lt_is_teacher: { Args: Record<PropertyKey, never>; Returns: boolean }
      lt_kind: { Args: { p: string }; Returns: string }
      lt_media_owner: { Args: { p_name: string }; Returns: string }
      lt_my: { Args: Record<PropertyKey, never>; Returns: Json }
      lt_offer: { Args: { p_note: string; p_want: string }; Returns: string }
      lt_remove_post: { Args: { p_post: string }; Returns: string }
      lt_remove_want: { Args: { p_want: string }; Returns: boolean }
      lt_report: { Args: { p_post: string; p_reason: string }; Returns: number }
      lt_save_teacher: {
        Args: {
          p_about: string
          p_kids_ok?: boolean
          p_kind: string
          p_modes: string[]
          p_name: string
          p_phone: string
          p_photo_path: string
          p_subjects: string[]
          p_town: string
        }
        Returns: boolean
      }
      lt_wa_announce: {
        Args: {
          p_age_from: number
          p_age_to: number
          p_for_kids: boolean
          p_kind: string
          p_number: string
          p_title: string
          p_when: string
        }
        Returns: string
      }
      lt_wa_answer: {
        Args: { p_accept: boolean; p_number: string; p_request: string }
        Returns: Json
      }
      lt_wa_ask: {
        Args: {
          p_name: string
          p_number: string
          p_post: string
          p_share_phone: boolean
        }
        Returns: Json
      }
      lt_wa_browse: { Args: { p_kids: boolean; p_q?: string }; Returns: Json }
      lt_wa_my: { Args: { p_number: string }; Returns: Json }
      lt_wa_remove: {
        Args: { p_number: string; p_post: string }
        Returns: boolean
      }
      lt_wa_save_teacher: {
        Args: {
          p_kids_ok: boolean
          p_kind: string
          p_name: string
          p_number: string
          p_share_phone: boolean
          p_subjects: string[]
          p_town: string
        }
        Returns: boolean
      }
      lt_wa_state_get: { Args: { p_number: string }; Returns: Json }
      lt_wa_state_set: {
        Args: { p_number: string; p_state: Json }
        Returns: undefined
      }
      lt_want: {
        Args: {
          p_for_child: boolean
          p_kind: string
          p_name: string
          p_note: string
          p_subject: string
          p_town: string
        }
        Returns: string
      }
      lt_wants_list: { Args: { p_kind?: string; p_q?: string }; Returns: Json }
      mark_notify_read_svc: { Args: { p_wamid: string }; Returns: undefined }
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
      mx_add_staff: {
        Args: { p_email: string; p_page: string; p_role: string }
        Returns: string
      }
      mx_admin: { Args: { p_page: string }; Returns: Json }
      mx_admin_member: {
        Args: { p_member: string; p_paid_until: string; p_status: string }
        Returns: undefined
      }
      mx_applicants: {
        Args: { p_post: string }
        Returns: {
          about: string
          area: string
          category: string
          cert_path: string
          code: string
          created_at: string
          experience: string
          free_today: boolean
          id: string
          languages: string
          name: string
          note: string
          phone: string
          phone_shared: boolean
          photo_path: string
          qualification: string
          status: string
          words: string
        }[]
      }
      mx_apply: { Args: { p_note: string; p_post: string }; Returns: string }
      mx_close_post: {
        Args: { p_open: boolean; p_post: string }
        Returns: undefined
      }
      mx_create_page: {
        Args: {
          p_a_label: string
          p_area: string
          p_b_label: string
          p_categories: string[]
          p_frame: string
          p_name: string
          p_word: string
        }
        Returns: string
      }
      mx_file_ok: {
        Args: { p_name: string; p_write: boolean }
        Returns: boolean
      }
      mx_free_today: {
        Args: { p_on: boolean; p_page: string }
        Returns: undefined
      }
      mx_is_staff: { Args: { p_page: string }; Returns: boolean }
      mx_join: {
        Args: {
          p_about: string
          p_area: string
          p_category: string
          p_name: string
          p_phone: string
          p_side: string
          p_word: string
        }
        Returns: Json
      }
      mx_me: {
        Args: { p_page: string }
        Returns: {
          about: string | null
          area: string | null
          category: string | null
          cert_path: string | null
          code: string | null
          created_at: string
          experience: string | null
          free_until: string | null
          id: string
          languages: string | null
          name: string
          page_id: string
          paid_until: string | null
          phone: string
          photo_path: string | null
          qualification: string | null
          side: string
          status: string
          user_id: string
          words: string | null
        }
        SetofOptions: {
          from: "*"
          to: "mx_members"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mx_my: { Args: { p_page: string }; Returns: Json }
      mx_my_cards: {
        Args: Record<PropertyKey, never>
        Returns: {
          cert_path: string
          code: string
          experience: string
          joined_at: string
          name: string
          page_name: string
          photo_path: string
          side: string
          side_label: string
          status: string
          word: string
        }[]
      }
      mx_my_pages: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          frame: string
          id: string
          name: string
          role: string
          word: string
        }[]
      }
      mx_owner_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      mx_page: { Args: { p_word: string }; Returns: Json }
      mx_page_settings: {
        Args: { p_page: string; p_settings: Json }
        Returns: undefined
      }
      mx_people: {
        Args: { p_category: string; p_page: string; p_q: string }
        Returns: {
          about: string
          area: string
          category: string
          code: string
          experience: string
          free_today: boolean
          id: string
          languages: string
          name: string
          photo_path: string
          qualification: string
          words: string
        }[]
      }
      mx_post: {
        Args: {
          p_area: string
          p_category: string
          p_details: string
          p_page: string
          p_pay: string
          p_title: string
        }
        Returns: string
      }
      mx_posts_open: {
        Args: { p_category: string; p_page: string; p_q: string }
        Returns: {
          applied: string
          area: string
          by_name: string
          category: string
          created_at: string
          details: string
          id: string
          pay: string
          title: string
        }[]
      }
      mx_set_application: {
        Args: { p_app: string; p_status: string }
        Returns: string
      }
      mx_share_phone: {
        Args: { p_app: string; p_on: boolean }
        Returns: undefined
      }
      mx_update_card: {
        Args: { p_fields: Json; p_page: string }
        Returns: undefined
      }
      mx_wa_pages: {
        Args: Record<PropertyKey, never>
        Returns: {
          area: string
          name: string
          name_te: string
          open_posts: number
          word: string
        }[]
      }
      mx_words_match: { Args: { p_hay: string; p_q: string }; Returns: boolean }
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
      my_handover_code: {
        Args: { p_kind: string; p_ref: string }
        Returns: Json
      }
      my_pin: { Args: Record<PropertyKey, never>; Returns: Json }
      my_shops_hours: {
        Args: Record<PropertyKey, never>
        Returns: {
          business_id: string
          closed_days: number[]
          closes: string
          now_state: string
          now_until: string
          open_24x7: boolean
          opens: string
        }[]
      }
      new_join_code: { Args: Record<PropertyKey, never>; Returns: string }
      open_ride_svc: {
        Args: { p_passenger_phone: string }
        Returns: {
          access_token: string
          arrived_at: string | null
          assigned_driver_id: string | null
          cancel_reason: string | null
          closed_at: string | null
          confirmed_at: string | null
          created_at: string
          destination_name: string | null
          expires_at: string | null
          fallback_call_at: string | null
          id: string
          notify_read_at: string | null
          notify_wamid: string | null
          passenger_id: string | null
          passenger_phone: string
          pickup_location: unknown
          pickup_place: string | null
          raw_transcript: string | null
          ride_code: string
          search_started_at: string | null
          source: string
          start_fails: number
          start_locked_until: string | null
          started_at: string | null
          status: string
          village: string | null
          wa_driver_told: string | null
          wa_told: string | null
        }
        SetofOptions: {
          from: "*"
          to: "ride_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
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
      pin_of: { Args: { p_user: string }; Returns: string }
      pn_board_svc: { Args: { p_phone: string }; Returns: Json }
      pn_get_svc: { Args: { p_phone: string }; Returns: Json }
      pn_mine: { Args: Record<PropertyKey, never>; Returns: Json }
      pn_near: {
        Args: {
          alat: number
          alng: number
          av: string
          blat: number
          blng: number
          bv: string
        }
        Returns: number
      }
      pn_need_get_svc: { Args: { p_phone: string }; Returns: Json }
      pn_need_save_svc: { Args: { p: Json; p_phone: string }; Returns: Json }
      pn_offer_svc: {
        Args: { p_request: string; p_worker: string }
        Returns: Json
      }
      pn_place: {
        Args: {
          ra: string
          rlat: number
          rlng: number
          rv: string
          wa: string
          wlat: number
          wlng: number
          wv: string
        }
        Returns: number
      }
      pn_save_mine: { Args: { p: Json }; Returns: Json }
      pn_save_svc: { Args: { p: Json; p_phone: string }; Returns: Json }
      pn_share_svc: {
        Args: { p_asker: string; p_offer: string }
        Returns: Json
      }
      pn_skill_svc: {
        Args: { p_phone: string; p_skills: string[] }
        Returns: Json
      }
      pn_view_svc: { Args: { p_id: string }; Returns: Json }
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
        Args: {
          p_collect_by?: string
          p_id: string
          p_price_paise?: number
          p_reply: string
          p_status: string
        }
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
      ride_status_by_token: { Args: { p_token: string }; Returns: Json }
      rotate_shop_join_code: { Args: { p_business: string }; Returns: string }
      rxd_cancel_task: {
        Args: { p_note: string; p_task: string }
        Returns: string
      }
      rxd_check: {
        Args: { p_ev: Json; p_kind: string; p_photos: number }
        Returns: Json
      }
      rxd_complete_task: { Args: { p_task: string }; Returns: string }
      rxd_create_task: {
        Args: {
          p_assignee: string
          p_business: string
          p_due: string
          p_kind: string
          p_note: string
          p_title: string
        }
        Returns: string
      }
      rxd_delete_benefit: { Args: { p_id: string }; Returns: string }
      rxd_evidence_ok: {
        Args: { p_name: string; p_write: boolean }
        Returns: boolean
      }
      rxd_kind_spec: { Args: { p_kind: string }; Returns: Json }
      rxd_list_staff: {
        Args: { p_business: string }
        Returns: {
          email: string
          full_name: string
          pharmacist: boolean
          role: string
          user_id: string
        }[]
      }
      rxd_log: {
        Args: {
          p_action: string
          p_business: string
          p_details: Json
          p_entity: string
        }
        Returns: undefined
      }
      rxd_record_benefit: {
        Args: {
          p_amount_paise: number
          p_basis: string
          p_business: string
          p_kind: string
          p_minutes: number
          p_note: string
          p_task: string
        }
        Returns: string
      }
      rxd_review_task: {
        Args: { p_decision: string; p_note: string; p_task: string }
        Returns: string
      }
      rxd_set_staff: {
        Args: { p_business: string; p_pharmacist: boolean; p_user: string }
        Returns: string
      }
      rxd_start_task: { Args: { p_task: string }; Returns: string }
      rxd_submit_task: {
        Args: { p_evidence: Json; p_photos: string[]; p_task: string }
        Returns: Json
      }
      rxf_push_reminders_tick: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sanatana_drive_token_key: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      sanatana_lib_search: {
        Args: { p_limit?: number; p_words: string }
        Returns: Json
      }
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
      sb_add_result: {
        Args: {
          p_assignment: string
          p_file: string
          p_summary: string
          p_url: string
        }
        Returns: string
      }
      sb_can_see_demand: { Args: { p_demand: string }; Returns: boolean }
      sb_can_see_file: { Args: { p_file: string }; Returns: boolean }
      sb_check_result: {
        Args: { p_opens: boolean; p_result: string }
        Returns: string
      }
      sb_create_demand: {
        Args: {
          p_business: string
          p_client_request_id: string
          p_file_ids?: string[]
          p_msg_id: string
          p_targets: string[]
          p_text: string
        }
        Returns: string
      }
      sb_edit_demand: {
        Args: {
          p_demand: string
          p_msg_id: string
          p_revision: number
          p_text: string
        }
        Returns: number
      }
      sb_log_search: {
        Args: { p_found: boolean; p_term: string; p_web?: boolean }
        Returns: undefined
      }
      sb_path_ok: {
        Args: { p_bucket: string; p_name: string }
        Returns: boolean
      }
      sb_start_assignment: {
        Args: { p_actual_session?: string; p_assignment: string }
        Returns: string
      }
      sb_status_of: { Args: { p_demand: string }; Returns: string }
      sc_ai_context: {
        Args: { p_token: string; p_word: string }
        Returns: Json
      }
      sc_browse: {
        Args: { p_category?: string; p_limit?: number; p_words?: string }
        Returns: Json
      }
      sc_card_json: {
        Args: {
          c: Omit<
            Database["public"]["Tables"]["sc_consultants"]["Row"],
            Database["public"]["Tables"]["sc_consultants"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      sc_cats: { Args: Record<PropertyKey, never>; Returns: string[] }
      sc_do: {
        Args: { p_args?: Json; p_op: string; p_token: string }
        Returns: Json
      }
      sc_editor: {
        Args: { p_args?: Json; p_op: string; p_token: string }
        Returns: Json
      }
      sc_post_json: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["sc_posts"]["Row"],
            Database["public"]["Tables"]["sc_posts"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      sc_public: { Args: { p_word: string }; Returns: Json }
      sc_service_json: {
        Args: {
          s: Omit<
            Database["public"]["Tables"]["sc_services"]["Row"],
            Database["public"]["Tables"]["sc_services"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      sc_topic_ok: { Args: { p: string }; Returns: boolean }
      sc_visible: {
        Args: {
          c: Omit<
            Database["public"]["Tables"]["sc_consultants"]["Row"],
            Database["public"]["Tables"]["sc_consultants"]["ComputedFields"]
          >
        }
        Returns: boolean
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
      set_app_tester: {
        Args: { p_label?: string; p_on: boolean; p_user: string }
        Returns: boolean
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
      set_destination_svc: {
        Args: { p_destination: string; p_ride_id: string }
        Returns: {
          access_token: string
          arrived_at: string | null
          assigned_driver_id: string | null
          cancel_reason: string | null
          closed_at: string | null
          confirmed_at: string | null
          created_at: string
          destination_name: string | null
          expires_at: string | null
          fallback_call_at: string | null
          id: string
          notify_read_at: string | null
          notify_wamid: string | null
          passenger_id: string | null
          passenger_phone: string
          pickup_location: unknown
          pickup_place: string | null
          raw_transcript: string | null
          ride_code: string
          search_started_at: string | null
          source: string
          start_fails: number
          start_locked_until: string | null
          started_at: string | null
          status: string
          village: string | null
          wa_driver_told: string | null
          wa_told: string | null
        }
        SetofOptions: {
          from: "*"
          to: "ride_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_distributor_stock_visibility: {
        Args: { p_link: string; p_mode: string }
        Returns: string
      }
      set_duty_self: { Args: { p_on: boolean }; Returns: string }
      set_my_pin: { Args: { p_pin: string }; Returns: boolean }
      set_notify_wamid_svc: {
        Args: { p_ride_id: string; p_wamid: string }
        Returns: undefined
      }
      set_order_item_rates: {
        Args: { p_items: Json; p_order: string }
        Returns: undefined
      }
      set_shop_hours: {
        Args: {
          p_business: string
          p_closed_days: number[]
          p_closes: string
          p_open_24x7: boolean
          p_opens: string
        }
        Returns: undefined
      }
      set_shop_now: {
        Args: { p_business: string; p_minutes: number; p_state: string }
        Returns: undefined
      }
      seva_add_item: {
        Args: { p_key: string; p_kind: string; p_label: string; p_side: string }
        Returns: string
      }
      seva_bad_words: { Args: { p: string }; Returns: boolean }
      seva_catalog: { Args: Record<PropertyKey, never>; Returns: Json }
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
          s: Omit<
            Database["public"]["Tables"]["patient_record_shares"]["Row"],
            Database["public"]["Tables"]["patient_record_shares"]["ComputedFields"]
          >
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
      special_wa_due_svc: {
        Args: Record<PropertyKey, never>
        Returns: {
          lang: string
          open_count: number
          phone: string
        }[]
      }
      special_wa_kick_svc: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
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
      stand_ask_svc: { Args: { p_phone: string }; Returns: undefined }
      stand_driver_name: { Args: { p_phone: string }; Returns: string }
      stand_group_svc: {
        Args: { p_link: string; p_phone: string }
        Returns: Json
      }
      stand_here_svc: {
        Args: { p_here: boolean; p_phone: string }
        Returns: Json
      }
      stand_join_svc: {
        Args: { p_name: string; p_phone: string; p_pick: number }
        Returns: Json
      }
      stand_match: {
        Args: { p_phone: string; p_stand: string; q: string }
        Returns: {
          k: number
          tp: string
        }[]
      }
      stand_me_svc: { Args: { p_phone: string }; Returns: Json }
      stand_note_svc: {
        Args: { p_media_id: string; p_phone: string }
        Returns: Json
      }
      stand_record_svc: { Args: { p_phone: string }; Returns: undefined }
      stand_recording_svc: { Args: { p_phone: string }; Returns: boolean }
      stand_saved_svc: {
        Args: { p_id: string; p_phone: string }
        Returns: string
      }
      stand_shout_svc: {
        Args: { p_body: string; p_phone: string; p_to: string }
        Returns: Json
      }
      stand_talk_answer_svc: {
        Args: { p_id: string; p_phone: string; p_yes: boolean }
        Returns: Json
      }
      stand_talk_pending_svc: { Args: { p_phone: string }; Returns: Json }
      stand_talk_svc: { Args: { p_phone: string; p_to: string }; Returns: Json }
      stand_wall_svc: { Args: { p_phone: string }; Returns: Json }
      stand_who_svc: { Args: { p_phone: string }; Returns: Json }
      start_search_svc: {
        Args: { p_lat: number; p_lng: number; p_ride_id: string }
        Returns: {
          distance_km: number
          driver_id: string
          driver_name: string
          driver_phone: string
          push_token: string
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
      temple_central_help: {
        Args: { p_args?: Json; p_op: string; p_token: string }
        Returns: Json
      }
      temple_commercial_ok: {
        Args: { p_phone: string; p_temple: string }
        Returns: boolean
      }
      temple_decor_ok: { Args: { d: Json }; Returns: boolean }
      temple_event_json: {
        Args: {
          e: Omit<
            Database["public"]["Tables"]["temple_events"]["Row"],
            Database["public"]["Tables"]["temple_events"]["ComputedFields"]
          >
          p_with_code: boolean
        }
        Returns: Json
      }
      temple_exp_do: {
        Args: { p_args?: Json; p_op: string; p_token: string }
        Returns: Json
      }
      temple_exp_feed: { Args: { p_args?: Json }; Returns: Json }
      temple_group_core: {
        Args: { p_args: Json; p_group: string; p_op: string; p_phone: string }
        Returns: Json
      }
      temple_group_do: {
        Args: { p_args?: Json; p_group?: string; p_op: string; p_token: string }
        Returns: Json
      }
      temple_group_role: {
        Args: { p_group: string; p_phone: string }
        Returns: string
      }
      temple_group_wa: {
        Args: { p_args?: Json; p_group?: string; p_op: string; p_phone: string }
        Returns: Json
      }
      temple_hash: { Args: { p: string }; Returns: string }
      temple_kb_counts: { Args: Record<PropertyKey, never>; Returns: Json }
      temple_kb_edit: {
        Args: { p_args?: Json; p_op: string; p_token: string }
        Returns: Json
      }
      temple_kb_pack: { Args: { p_args?: Json; p_op: string }; Returns: Json }
      temple_kb_place_json: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["temple_kb_places"]["Row"],
            Database["public"]["Tables"]["temple_kb_places"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      temple_kb_query: {
        Args: { p_all: boolean; p_args: Json; p_op: string }
        Returns: Json
      }
      temple_kb_read: { Args: { p_args?: Json; p_op: string }; Returns: Json }
      temple_kick: { Args: Record<PropertyKey, never>; Returns: boolean }
      temple_new_code: { Args: Record<PropertyKey, never>; Returns: string }
      temple_outbox_due_svc: {
        Args: Record<PropertyKey, never>
        Returns: {
          body: string
          code: string | null
          created_at: string
          id: number
          kind: string
          sent_at: string | null
          to_phone: string
        }[]
        SetofOptions: {
          from: "*"
          to: "temple_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      temple_phone: { Args: { p_token: string }; Returns: string }
      temple_pj_do: {
        Args: {
          p_args?: Json
          p_op: string
          p_phone: string
          p_temple?: string
        }
        Returns: Json
      }
      temple_roles_do: {
        Args: { p_args?: Json; p_op: string; p_phone: string; p_temple: string }
        Returns: Json
      }
      temple_space_admin: {
        Args: { p_phone: string; p_temple: string }
        Returns: boolean
      }
      temple_space_can: {
        Args: { p_activity: string; p_phone: string; p_temple: string }
        Returns: boolean
      }
      temple_space_circle_do: {
        Args: { p_op: string; p_temple?: string; p_token: string }
        Returns: Json
      }
      temple_space_circle_public: {
        Args: { p_temple: string }
        Returns: number
      }
      temple_space_do: {
        Args: {
          p_args?: Json
          p_op: string
          p_temple?: string
          p_token: string
        }
        Returns: Json
      }
      temple_space_do_v1: {
        Args: {
          p_args?: Json
          p_op: string
          p_temple?: string
          p_token: string
        }
        Returns: Json
      }
      temple_space_home_do: {
        Args: { p_args?: Json; p_op: string; p_temple: string; p_token: string }
        Returns: Json
      }
      temple_space_home_public: { Args: { p_temple: string }; Returns: Json }
      temple_space_image: { Args: { p_id: string }; Returns: string }
      temple_space_kshetra_do: {
        Args: { p_args?: Json; p_op: string; p_token: string }
        Returns: Json
      }
      temple_space_kshetras: { Args: Record<PropertyKey, never>; Returns: Json }
      temple_space_programme_audio: { Args: { p_id: string }; Returns: string }
      temple_space_programme_do: {
        Args: { p_args?: Json; p_op: string; p_temple: string; p_token: string }
        Returns: Json
      }
      temple_space_programmes: { Args: { p_temple?: string }; Returns: Json }
      temple_space_public: { Args: { p_temple?: string }; Returns: Json }
      temple_space_repeat_do: {
        Args: { p_args?: Json; p_op: string; p_temple: string; p_token: string }
        Returns: Json
      }
      temple_space_repeats: { Args: { p_temple: string }; Returns: Json }
      temple_space_report_add: {
        Args: {
          p_body: string
          p_kind: string
          p_temple: string
          p_token: string
          p_wait?: number
        }
        Returns: Json
      }
      temple_space_report_mod: {
        Args: { p_id: string; p_op: string; p_token: string }
        Returns: Json
      }
      temple_space_report_queue: {
        Args: { p_temple: string; p_token: string }
        Returns: Json
      }
      temple_space_reports: { Args: { p_temple: string }; Returns: Json }
      temple_space_since: { Args: { p_token: string }; Returns: Json }
      temple_text_ok: { Args: { p: string }; Returns: boolean }
      temple_web_act: {
        Args: {
          p_action: string
          p_code: string
          p_note?: string
          p_token: string
        }
        Returns: Json
      }
      temple_web_browse: { Args: Record<PropertyKey, never>; Returns: Json }
      temple_web_claim: { Args: { p_code: string }; Returns: Json }
      temple_web_create_event: {
        Args: {
          p_public: boolean
          p_starts_at: string
          p_temple: string
          p_title: string
          p_token: string
          p_type: string
          p_youtube: string
        }
        Returns: string
      }
      temple_web_decor: {
        Args: { p_code: string; p_token: string }
        Returns: Json
      }
      temple_web_event: { Args: { p_code: string }; Returns: Json }
      temple_web_join: {
        Args: { p_code: string; p_token: string }
        Returns: boolean
      }
      temple_web_link_svc: { Args: { p_number: string }; Returns: string }
      temple_web_me: { Args: { p_token: string }; Returns: Json }
      temple_web_pj: { Args: { p_token: string }; Returns: Json }
      temple_web_pj_do: {
        Args: {
          p_args?: Json
          p_op: string
          p_temple?: string
          p_token: string
        }
        Returns: Json
      }
      temple_web_profile: {
        Args: {
          p_language: string
          p_name: string
          p_role: string
          p_token: string
        }
        Returns: boolean
      }
      temple_web_roles_do: {
        Args: { p_args?: Json; p_op: string; p_temple: string; p_token: string }
        Returns: Json
      }
      temple_web_save_decor: {
        Args: { p_code: string; p_decor: Json; p_token: string }
        Returns: number
      }
      temple_web_save_temple: {
        Args: {
          p_about: string
          p_deity: string
          p_festivals: string
          p_id: string
          p_lat: number
          p_lng: number
          p_name: string
          p_timings: string
          p_token: string
          p_town: string
        }
        Returns: string
      }
      temple_web_set_event: {
        Args: {
          p_code: string
          p_status: string
          p_token: string
          p_youtube?: string
        }
        Returns: boolean
      }
      temple_web_signout: { Args: { p_token: string }; Returns: boolean }
      temple_web_temple: { Args: { p_id: string }; Returns: Json }
      temple_yt_id: { Args: { p: string }; Returns: string }
      ttr_move: {
        Args: { p_id: string; p_lat: number; p_lng: number }
        Returns: boolean
      }
      unlink_my_whatsapp: { Args: Record<PropertyKey, never>; Returns: boolean }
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
      wa_add_document: {
        Args: {
          p_mime: string
          p_number: string
          p_path: string
          p_size: number
          p_title: string
        }
        Returns: string
      }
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
      wa_admin_guard: { Args: Record<PropertyKey, never>; Returns: Json }
      wa_admin_guard_set: {
        Args: { p_note: string; p_number: string; p_status: string }
        Returns: string
      }
      wa_admin_open_all: { Args: { p_on: boolean }; Returns: boolean }
      wa_admin_replies: { Args: Record<PropertyKey, never>; Returns: Json }
      wa_admin_reply_set: {
        Args: { p_name: string; p_number: string; p_on: boolean }
        Returns: string
      }
      wa_auto_account_user: { Args: { p_number: string }; Returns: string }
      wa_auto_link: {
        Args: { p_number: string; p_user: string }
        Returns: string
      }
      wa_biz_catalog_add: {
        Args: {
          p_business: string
          p_name: string
          p_number: string
          p_photo_path: string
          p_price_paise: number
        }
        Returns: string
      }
      wa_biz_login: {
        Args: { p_code: string; p_name: string }
        Returns: {
          business_id: string
          kind: string
          legal_name: string
          worker_n: number
        }[]
      }
      wa_biz_mine: {
        Args: { p_number: string }
        Returns: {
          business_id: string
          health: boolean
          name: string
          role: string
        }[]
      }
      wa_biz_order_ready: {
        Args: { p_business: string; p_number: string; p_order: string }
        Returns: string
      }
      wa_biz_orders: {
        Args: { p_business: string; p_number: string }
        Returns: {
          customer_code: string
          id: string
          lines: number
          number: number
          status: string
          total_paise: number
        }[]
      }
      wa_biz_summary: {
        Args: { p_business: string; p_number: string }
        Returns: Json
      }
      wa_bot_keep_warm: { Args: Record<PropertyKey, never>; Returns: boolean }
      wa_chem_add_staff: {
        Args: {
          p_business: string
          p_email: string
          p_number: string
          p_role: string
        }
        Returns: string
      }
      wa_chem_inputs: {
        Args: { p_business: string; p_number: string }
        Returns: Json
      }
      wa_chem_shops: {
        Args: { p_number: string }
        Returns: {
          business_id: string
          kind: string
          name: string
          role: string
        }[]
      }
      wa_chem_staff: {
        Args: { p_business: string; p_number: string }
        Returns: {
          name: string
          role: string
        }[]
      }
      wa_claim_link: {
        Args: { p_code: string; p_number: string }
        Returns: string
      }
      wa_delete_document: {
        Args: { p_doc: string; p_number: string }
        Returns: string
      }
      wa_document_path: {
        Args: { p_doc: string; p_number: string }
        Returns: string
      }
      wa_find_documents: {
        Args: { p_number: string; p_words: string[] }
        Returns: {
          created_at: string
          id: string
          mime: string
          title: string
        }[]
      }
      wa_go_claim: {
        Args: { p_code: string }
        Returns: {
          path: string
          user_id: string
        }[]
      }
      wa_go_create: {
        Args: { p_number: string; p_path: string }
        Returns: string
      }
      wa_go_path_ok: { Args: { p_path: string }; Returns: boolean }
      wa_go_peek: {
        Args: { p_code: string }
        Returns: {
          has_pin: boolean
          number_end: string
          path: string
          user_id: string
        }[]
      }
      wa_guard_check: {
        Args: { p_number: string; p_signals: string[] }
        Returns: string
      }
      wa_guard_held: { Args: { p_number: string }; Returns: boolean }
      wa_my_documents: {
        Args: { p_number: string }
        Returns: {
          created_at: string
          id: string
          mime: string
          title: string
        }[]
      }
      wa_my_shops: {
        Args: { p_number: string }
        Returns: {
          business_id: string
          phone: string
          shop_name: string
        }[]
      }
      wa_pin_check: {
        Args: { p_number: string; p_pin: string }
        Returns: {
          problem: string
          user_id: string
        }[]
      }
      wa_pin_check_user: {
        Args: { p_pin: string; p_user: string }
        Returns: string
      }
      wa_pin_ok: { Args: { p: string }; Returns: boolean }
      wa_reg_patient: {
        Args: {
          p_age: number
          p_name: string
          p_number: string
          p_phone: string
          p_place: string
        }
        Returns: Json
      }
      wa_reply_ok: { Args: { p_number: string }; Returns: boolean }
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
      wa_vault_hold: {
        Args: { p_file: Json; p_number: string }
        Returns: number
      }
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
