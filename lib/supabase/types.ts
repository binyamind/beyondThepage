export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      universes: {
        Row: {
          id: string
          slug: string
          display_name: string
          description: string | null
          is_active: boolean
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          slug: string
          display_name: string
          description?: string | null
          is_active?: boolean
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: string
          slug?: string
          display_name?: string
          description?: string | null
          is_active?: boolean
          metadata?: Json
          created_at?: string
        }
        Relationships: []
      }
      universe_outcomes: {
        Row: {
          id: string
          universe_id: string
          outcome_key: string
          display_name: string
          description: string | null
          color_hex: string | null
          icon_url: string | null
          sort_order: number
          created_at: string
        }
        Insert: {
          id?: string
          universe_id: string
          outcome_key: string
          display_name: string
          description?: string | null
          color_hex?: string | null
          icon_url?: string | null
          sort_order?: number
          created_at?: string
        }
        Update: {
          id?: string
          universe_id?: string
          outcome_key?: string
          display_name?: string
          description?: string | null
          color_hex?: string | null
          icon_url?: string | null
          sort_order?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "universe_outcomes_universe_id_fkey"
            columns: ["universe_id"]
            isOneToOne: false
            referencedRelation: "universes"
            referencedColumns: ["id"]
          }
        ]
      }
      pre_configured_prompts: {
        Row: {
          id: string
          universe_id: string
          title: string
          body: string
          is_active: boolean
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          universe_id: string
          title: string
          body: string
          is_active?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          universe_id?: string
          title?: string
          body?: string
          is_active?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pre_configured_prompts_universe_id_fkey"
            columns: ["universe_id"]
            isOneToOne: false
            referencedRelation: "universes"
            referencedColumns: ["id"]
          }
        ]
      }
      anonymous_sessions: {
        Row: {
          id: string
          supabase_user_id: string | null
          display_name: string | null
          user_agent: string | null
          ip_hash: string | null
          referrer: string | null
          first_seen_at: string
          last_seen_at: string
        }
        Insert: {
          id?: string
          supabase_user_id?: string | null
          display_name?: string | null
          user_agent?: string | null
          ip_hash?: string | null
          referrer?: string | null
          first_seen_at?: string
          last_seen_at?: string
        }
        Update: {
          id?: string
          supabase_user_id?: string | null
          display_name?: string | null
          user_agent?: string | null
          ip_hash?: string | null
          referrer?: string | null
          first_seen_at?: string
          last_seen_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          id: string
          session_id: string
          provider: string
          provider_payment_id: string
          status: 'pending' | 'succeeded' | 'failed' | 'refunded'
          amount_cents: number
          currency: string
          provider_metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          session_id: string
          provider: string
          provider_payment_id: string
          status?: 'pending' | 'succeeded' | 'failed' | 'refunded'
          amount_cents: number
          currency?: string
          provider_metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          session_id?: string
          provider?: string
          provider_payment_id?: string
          status?: 'pending' | 'succeeded' | 'failed' | 'refunded'
          amount_cents?: number
          currency?: string
          provider_metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "anonymous_sessions"
            referencedColumns: ["id"]
          }
        ]
      }
      generations: {
        Row: {
          id: string
          session_id: string
          payment_id: string | null
          universe_id: string
          prompt_id: string | null
          outcome_id: string | null
          share_token: string
          custom_twist: string | null
          final_prompt_sent: string | null
          ai_provider: string | null
          ai_model_version: string | null
          chapter_title: string | null
          story_full: string | null
          story_summary: string | null
          prompt_tokens: number | null
          completion_tokens: number | null
          latency_ms: number | null
          status: 'pending' | 'processing' | 'completed' | 'failed'
          ai_raw_response: Json | null
          like_count: number
          creator_name: string | null
          created_at: string
          completed_at: string | null
        }
        Insert: {
          id?: string
          session_id: string
          payment_id?: string | null
          universe_id: string
          prompt_id?: string | null
          outcome_id?: string | null
          share_token: string
          custom_twist?: string | null
          final_prompt_sent?: string | null
          ai_provider?: string | null
          ai_model_version?: string | null
          chapter_title?: string | null
          story_full?: string | null
          story_summary?: string | null
          prompt_tokens?: number | null
          completion_tokens?: number | null
          latency_ms?: number | null
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          ai_raw_response?: Json | null
          like_count?: number
          creator_name?: string | null
          created_at?: string
          completed_at?: string | null
        }
        Update: {
          id?: string
          session_id?: string
          payment_id?: string | null
          universe_id?: string
          prompt_id?: string | null
          outcome_id?: string | null
          share_token?: string
          custom_twist?: string | null
          final_prompt_sent?: string | null
          ai_provider?: string | null
          ai_model_version?: string | null
          chapter_title?: string | null
          story_full?: string | null
          story_summary?: string | null
          prompt_tokens?: number | null
          completion_tokens?: number | null
          latency_ms?: number | null
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          ai_raw_response?: Json | null
          like_count?: number
          creator_name?: string | null
          created_at?: string
          completed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "generations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "anonymous_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generations_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generations_universe_id_fkey"
            columns: ["universe_id"]
            isOneToOne: false
            referencedRelation: "universes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generations_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "pre_configured_prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generations_outcome_id_fkey"
            columns: ["outcome_id"]
            isOneToOne: false
            referencedRelation: "universe_outcomes"
            referencedColumns: ["id"]
          }
        ]
      }
      share_events: {
        Row: {
          id: string
          generation_id: string
          platform: string | null
          user_agent: string | null
          ip_hash: string | null
          created_at: string
        }
        Insert: {
          id?: string
          generation_id: string
          platform?: string | null
          user_agent?: string | null
          ip_hash?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          generation_id?: string
          platform?: string | null
          user_agent?: string | null
          ip_hash?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "share_events_generation_id_fkey"
            columns: ["generation_id"]
            isOneToOne: false
            referencedRelation: "generations"
            referencedColumns: ["id"]
          }
        ]
      }
      share_clicks: {
        Row: {
          id: string
          generation_id: string
          platform: string | null
          user_agent: string | null
          ip_hash: string | null
          referrer: string | null
          landing_utm_source: string | null
          landing_utm_medium: string | null
          created_at: string
        }
        Insert: {
          id?: string
          generation_id: string
          platform?: string | null
          user_agent?: string | null
          ip_hash?: string | null
          referrer?: string | null
          landing_utm_source?: string | null
          landing_utm_medium?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          generation_id?: string
          platform?: string | null
          user_agent?: string | null
          ip_hash?: string | null
          referrer?: string | null
          landing_utm_source?: string | null
          landing_utm_medium?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "share_clicks_generation_id_fkey"
            columns: ["generation_id"]
            isOneToOne: false
            referencedRelation: "generations"
            referencedColumns: ["id"]
          }
        ]
      }
      story_ratings: {
        Row: {
          id: string
          generation_id: string
          session_id: string
          created_at: string
        }
        Insert: {
          id?: string
          generation_id: string
          session_id: string
          created_at?: string
        }
        Update: {
          id?: string
          generation_id?: string
          session_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_ratings_generation_id_fkey"
            columns: ["generation_id"]
            isOneToOne: false
            referencedRelation: "generations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_ratings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "anonymous_sessions"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}

// Convenience row types
export type Universe = Database['public']['Tables']['universes']['Row']
export type UniverseOutcome = Database['public']['Tables']['universe_outcomes']['Row']
export type PreConfiguredPrompt = Database['public']['Tables']['pre_configured_prompts']['Row']
export type AnonymousSession = Database['public']['Tables']['anonymous_sessions']['Row']
export type Payment = Database['public']['Tables']['payments']['Row']
export type Generation = Database['public']['Tables']['generations']['Row']
export type GenerationRow = Generation
export type ShareEvent = Database['public']['Tables']['share_events']['Row']
export type ShareClick = Database['public']['Tables']['share_clicks']['Row']
export type StoryRating = Database['public']['Tables']['story_ratings']['Row']
