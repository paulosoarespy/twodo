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
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      entries: {
        Row: {
          author_id: string | null
          created_at: string
          date: string
          dish: string | null
          id: string
          item_id: string
          negative: boolean
          note: string | null
          photo_path: string | null
          space_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          created_at?: string
          date?: string
          dish?: string | null
          id?: string
          item_id: string
          negative?: boolean
          note?: string | null
          photo_path?: string | null
          space_id: string
        }
        Update: {
          author_id?: string | null
          created_at?: string
          date?: string
          dish?: string | null
          id?: string
          item_id?: string
          negative?: boolean
          note?: string | null
          photo_path?: string | null
          space_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entries_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entries_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_stats"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "entries_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entries_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      entry_notes: {
        Row: {
          author_id: string | null
          created_at: string
          dish: string | null
          entry_id: string
          id: string
          note: string | null
          space_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          created_at?: string
          dish?: string | null
          entry_id: string
          id?: string
          note?: string | null
          space_id: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          created_at?: string
          dish?: string | null
          entry_id?: string
          id?: string
          note?: string | null
          space_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "entry_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_notes_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_notes_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      entry_photos: {
        Row: {
          author_id: string | null
          created_at: string
          entry_id: string
          id: string
          path: string
          space_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          created_at?: string
          entry_id: string
          id?: string
          path: string
          space_id: string
        }
        Update: {
          author_id?: string | null
          created_at?: string
          entry_id?: string
          id?: string
          path?: string
          space_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entry_photos_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_photos_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_photos_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      items: {
        Row: {
          created_at: string
          created_by: string | null
          external_id: string | null
          favorite: boolean
          id: string
          image_url: string | null
          kind: string
          metadata: NonNullable<Json>
          rewatch: boolean
          source: string
          space_id: string
          status: string
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          external_id?: string | null
          favorite?: boolean
          id?: string
          image_url?: string | null
          kind: string
          metadata?: NonNullable<Json>
          rewatch?: boolean
          source: string
          space_id: string
          status?: string
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          external_id?: string | null
          favorite?: boolean
          id?: string
          image_url?: string | null
          kind?: string
          metadata?: NonNullable<Json>
          rewatch?: boolean
          source?: string
          space_id?: string
          status?: string
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      match_seen: {
        Row: {
          item_id: string
          seen_at: string
          space_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          item_id: string
          seen_at?: string
          space_id: string
          user_id?: string
        }
        Update: {
          item_id?: string
          seen_at?: string
          space_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_seen_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_stats"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "match_seen_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_seen_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_seen_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_kind: string
          avatar_url: string | null
          color: string | null
          created_at: string
          display_name: string | null
          id: string
          onboarded_at: string | null
          shape: string
        }
        ComputedFields: never
        Insert: {
          avatar_kind?: string
          avatar_url?: string | null
          color?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          onboarded_at?: string | null
          shape?: string
        }
        Update: {
          avatar_kind?: string
          avatar_url?: string | null
          color?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          onboarded_at?: string | null
          shape?: string
        }
        Relationships: []
      }
      ratings: {
        Row: {
          author_id: string | null
          criteria: NonNullable<Json>
          id: string
          item_id: string
          space_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          criteria: NonNullable<Json>
          id?: string
          item_id: string
          space_id: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          criteria?: NonNullable<Json>
          id?: string
          item_id?: string
          space_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ratings_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_stats"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "ratings_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      space_members: {
        Row: {
          joined_at: string
          space_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          space_id: string
          user_id: string
        }
        Update: {
          joined_at?: string
          space_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_members_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces: {
        Row: {
          created_at: string
          created_by: string
          id: string
          invite_code: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          invite_code?: string
          name?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          invite_code?: string
          name?: string
        }
        Relationships: []
      }
      swipes: {
        Row: {
          author_id: string
          choice: string
          created_at: string
          item_id: string
          space_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          choice: string
          created_at?: string
          item_id: string
          space_id: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          choice?: string
          created_at?: string
          item_id?: string
          space_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "swipes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swipes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_stats"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "swipes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swipes_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_contributions: {
        Row: {
          amount_cents: number
          author_id: string | null
          created_at: string
          date: string
          id: string
          note: string | null
          space_id: string
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          author_id?: string | null
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          space_id: string
          trip_id: string
        }
        Update: {
          amount_cents?: number
          author_id?: string | null
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          space_id?: string
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_contributions_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trip_contributions_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trip_contributions_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_items: {
        Row: {
          added_by: string | null
          created_at: string
          item_id: string
          space_id: string
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          item_id: string
          space_id: string
          trip_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          item_id?: string
          space_id?: string
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_items_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trip_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_stats"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "trip_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trip_items_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trip_items_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trips: {
        Row: {
          created_at: string
          created_by: string | null
          destination: string
          end_date: string | null
          id: string
          lodging_cost_cents: number | null
          lodging_name: string | null
          lodging_url: string | null
          notes: string | null
          savings_goal_cents: number | null
          space_id: string
          start_date: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          destination: string
          end_date?: string | null
          id?: string
          lodging_cost_cents?: number | null
          lodging_name?: string | null
          lodging_url?: string | null
          notes?: string | null
          savings_goal_cents?: number | null
          space_id: string
          start_date?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          destination?: string
          end_date?: string | null
          id?: string
          lodging_cost_cents?: number | null
          lodging_name?: string | null
          lodging_url?: string | null
          notes?: string | null
          savings_goal_cents?: number | null
          space_id?: string
          start_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trips_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trips_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      item_stats: {
        Row: {
          item_id: string | null
          last_visit: string | null
          visit_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      create_space: {
        Args: { p_name?: string }
        Returns: {
          created_at: string
          created_by: string
          id: string
          invite_code: string
          name: string
        }
        SetofOptions: {
          from: "*"
          to: "spaces"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      entry_has_partner_content: {
        Args: { p_entry_id: string }
        Returns: boolean
      }
      generate_invite_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      has_rated: { Args: { p_item_id: string }; Returns: boolean }
      invite_preview: {
        Args: { p_code: string }
        Returns: {
          color: string
          display_name: string
          is_full: boolean
          shape: string
        }[]
      }
      is_space_member: { Args: { p_space_id: string }; Returns: boolean }
      join_space: {
        Args: { p_code: string }
        Returns: {
          created_at: string
          created_by: string
          id: string
          invite_code: string
          name: string
        }
        SetofOptions: {
          from: "*"
          to: "spaces"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      leave_space: {
        Args: { p_copy?: boolean; p_user: string }
        Returns: {
          new_path: string
          new_space_id: string
          old_path: string
        }[]
      }
      mark_matches_seen: { Args: { p_item_ids: string[] }; Returns: undefined }
      photo_space_id: { Args: { p_name: string }; Returns: string }
      rating_authors: { Args: { p_item_id: string }; Returns: string[] }
      rating_authors_many: {
        Args: { p_item_ids: string[] }
        Returns: {
          author_id: string
          item_id: string
        }[]
      }
      save_entry_note: {
        Args: { p_dish: string; p_entry_id: string; p_note: string }
        Returns: undefined
      }
      session_state: { Args: Record<PropertyKey, never>; Returns: Json }
      shares_space_with: { Args: { p_user_id: string }; Returns: boolean }
      space_matches: {
        Args: { p_kind: string }
        Returns: {
          created_at: string
          created_by: string | null
          external_id: string | null
          favorite: boolean
          id: string
          image_url: string | null
          kind: string
          metadata: NonNullable<Json>
          rewatch: boolean
          source: string
          space_id: string
          status: string
          tags: string[]
          title: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "items"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      swipe: { Args: { p_choice: string; p_item_id: string }; Returns: boolean }
      swipe_queue: {
        Args: { p_kind: string }
        Returns: {
          created_at: string
          created_by: string | null
          external_id: string | null
          favorite: boolean
          id: string
          image_url: string | null
          kind: string
          metadata: NonNullable<Json>
          rewatch: boolean
          source: string
          space_id: string
          status: string
          tags: string[]
          title: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "items"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      unseen_matches: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          created_by: string | null
          external_id: string | null
          favorite: boolean
          id: string
          image_url: string | null
          kind: string
          metadata: NonNullable<Json>
          rewatch: boolean
          source: string
          space_id: string
          status: string
          tags: string[]
          title: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "items"
          isOneToOne: false
          isSetofReturn: true
        }
      }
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
