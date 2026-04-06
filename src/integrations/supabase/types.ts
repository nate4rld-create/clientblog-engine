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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      approvals: {
        Row: {
          blog_post_id: string
          created_at: string
          id: string
          notes: string | null
          reviewer_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          blog_post_id: string
          created_at?: string
          id?: string
          notes?: string | null
          reviewer_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          blog_post_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          reviewer_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "approvals_blog_post_id_fkey"
            columns: ["blog_post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          approval_status: string | null
          approved_by: string | null
          body: string | null
          categories: string[] | null
          client_id: string
          created_at: string
          created_by: string | null
          cta_section: string | null
          excerpt: string | null
          faq_section: Json | null
          featured_image_prompt: string | null
          featured_image_url: string | null
          id: string
          internal_link_suggestions: string[] | null
          meta_description: string | null
          meta_title: string | null
          platform_post_id: string | null
          published_at: string | null
          published_url: string | null
          scheduled_at: string | null
          slug: string | null
          status: Database["public"]["Enums"]["post_status"]
          tags: string[] | null
          title: string
          updated_at: string
        }
        Insert: {
          approval_status?: string | null
          approved_by?: string | null
          body?: string | null
          categories?: string[] | null
          client_id: string
          created_at?: string
          created_by?: string | null
          cta_section?: string | null
          excerpt?: string | null
          faq_section?: Json | null
          featured_image_prompt?: string | null
          featured_image_url?: string | null
          id?: string
          internal_link_suggestions?: string[] | null
          meta_description?: string | null
          meta_title?: string | null
          platform_post_id?: string | null
          published_at?: string | null
          published_url?: string | null
          scheduled_at?: string | null
          slug?: string | null
          status?: Database["public"]["Enums"]["post_status"]
          tags?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          approval_status?: string | null
          approved_by?: string | null
          body?: string | null
          categories?: string[] | null
          client_id?: string
          created_at?: string
          created_by?: string | null
          cta_section?: string | null
          excerpt?: string | null
          faq_section?: Json | null
          featured_image_prompt?: string | null
          featured_image_url?: string | null
          id?: string
          internal_link_suggestions?: string[] | null
          meta_description?: string | null
          meta_title?: string | null
          platform_post_id?: string | null
          published_at?: string | null
          published_url?: string | null
          scheduled_at?: string | null
          slug?: string | null
          status?: Database["public"]["Enums"]["post_status"]
          tags?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_posts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_brand_profiles: {
        Row: {
          audience_persona: string | null
          author_persona: string | null
          brand_voice_instructions: string | null
          client_id: string
          competitor_notes: string | null
          compliance_notes: string | null
          created_at: string
          cta_style: string | null
          desired_article_length: number | null
          eeat_notes: string | null
          faq_preference: boolean | null
          formatting_prefs: string | null
          id: string
          internal_linking_prefs: string | null
          location_relevance: string | null
          originality_guidance: string | null
          point_of_view: string | null
          reading_level: string | null
          seo_intensity: string | null
          tone_of_voice: string | null
          updated_at: string
          words_to_avoid: string[] | null
          words_to_use: string[] | null
          writing_style: string | null
        }
        Insert: {
          audience_persona?: string | null
          author_persona?: string | null
          brand_voice_instructions?: string | null
          client_id: string
          competitor_notes?: string | null
          compliance_notes?: string | null
          created_at?: string
          cta_style?: string | null
          desired_article_length?: number | null
          eeat_notes?: string | null
          faq_preference?: boolean | null
          formatting_prefs?: string | null
          id?: string
          internal_linking_prefs?: string | null
          location_relevance?: string | null
          originality_guidance?: string | null
          point_of_view?: string | null
          reading_level?: string | null
          seo_intensity?: string | null
          tone_of_voice?: string | null
          updated_at?: string
          words_to_avoid?: string[] | null
          words_to_use?: string[] | null
          writing_style?: string | null
        }
        Update: {
          audience_persona?: string | null
          author_persona?: string | null
          brand_voice_instructions?: string | null
          client_id?: string
          competitor_notes?: string | null
          compliance_notes?: string | null
          created_at?: string
          cta_style?: string | null
          desired_article_length?: number | null
          eeat_notes?: string | null
          faq_preference?: boolean | null
          formatting_prefs?: string | null
          id?: string
          internal_linking_prefs?: string | null
          location_relevance?: string | null
          originality_guidance?: string | null
          point_of_view?: string | null
          reading_level?: string | null
          seo_intensity?: string | null
          tone_of_voice?: string | null
          updated_at?: string
          words_to_avoid?: string[] | null
          words_to_use?: string[] | null
          writing_style?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_brand_profiles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_content_strategies: {
        Row: {
          client_id: string
          competitor_opportunities: string[] | null
          content_pillars: string[] | null
          created_at: string
          excluded_topics: string[] | null
          id: string
          keyword_clusters: Json | null
          local_seo_targets: string[] | null
          primary_categories: string[] | null
          seasonal_topics: string[] | null
          service_page_topics: string[] | null
          supporting_categories: string[] | null
          updated_at: string
        }
        Insert: {
          client_id: string
          competitor_opportunities?: string[] | null
          content_pillars?: string[] | null
          created_at?: string
          excluded_topics?: string[] | null
          id?: string
          keyword_clusters?: Json | null
          local_seo_targets?: string[] | null
          primary_categories?: string[] | null
          seasonal_topics?: string[] | null
          service_page_topics?: string[] | null
          supporting_categories?: string[] | null
          updated_at?: string
        }
        Update: {
          client_id?: string
          competitor_opportunities?: string[] | null
          content_pillars?: string[] | null
          created_at?: string
          excluded_topics?: string[] | null
          id?: string
          keyword_clusters?: Json | null
          local_seo_targets?: string[] | null
          primary_categories?: string[] | null
          seasonal_topics?: string[] | null
          service_page_topics?: string[] | null
          supporting_categories?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_content_strategies_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_integrations: {
        Row: {
          api_endpoint: string | null
          author_mapping: Json | null
          category_mapping: Json | null
          client_id: string
          collection_id: string | null
          connection_status: string | null
          created_at: string
          encrypted_credentials: Json | null
          id: string
          last_error: string | null
          last_successful_publish: string | null
          platform: Database["public"]["Enums"]["platform_type"]
          publish_status_mapping: Json | null
          site_url: string | null
          updated_at: string
        }
        Insert: {
          api_endpoint?: string | null
          author_mapping?: Json | null
          category_mapping?: Json | null
          client_id: string
          collection_id?: string | null
          connection_status?: string | null
          created_at?: string
          encrypted_credentials?: Json | null
          id?: string
          last_error?: string | null
          last_successful_publish?: string | null
          platform?: Database["public"]["Enums"]["platform_type"]
          publish_status_mapping?: Json | null
          site_url?: string | null
          updated_at?: string
        }
        Update: {
          api_endpoint?: string | null
          author_mapping?: Json | null
          category_mapping?: Json | null
          client_id?: string
          collection_id?: string | null
          connection_status?: string | null
          created_at?: string
          encrypted_credentials?: Json | null
          id?: string
          last_error?: string | null
          last_successful_publish?: string | null
          platform?: Database["public"]["Enums"]["platform_type"]
          publish_status_mapping?: Json | null
          site_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_integrations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          auto_approve: boolean
          business_name: string
          created_at: string
          generation_day: number
          id: string
          internal_notes: string | null
          niche: string | null
          posts_per_week: number
          preferred_publish_time: string | null
          primary_contact: string | null
          publishing_frequency: string | null
          status: Database["public"]["Enums"]["client_status"]
          target_keywords: string[] | null
          target_locations: string[] | null
          target_services: string[] | null
          timezone: string | null
          updated_at: string
          website_url: string | null
          workspace_id: string
        }
        Insert: {
          auto_approve?: boolean
          business_name: string
          created_at?: string
          generation_day?: number
          id?: string
          internal_notes?: string | null
          niche?: string | null
          posts_per_week?: number
          preferred_publish_time?: string | null
          primary_contact?: string | null
          publishing_frequency?: string | null
          status?: Database["public"]["Enums"]["client_status"]
          target_keywords?: string[] | null
          target_locations?: string[] | null
          target_services?: string[] | null
          timezone?: string | null
          updated_at?: string
          website_url?: string | null
          workspace_id: string
        }
        Update: {
          auto_approve?: boolean
          business_name?: string
          created_at?: string
          generation_day?: number
          id?: string
          internal_notes?: string | null
          niche?: string | null
          posts_per_week?: number
          preferred_publish_time?: string | null
          primary_contact?: string | null
          publishing_frequency?: string | null
          status?: Database["public"]["Enums"]["client_status"]
          target_keywords?: string[] | null
          target_locations?: string[] | null
          target_services?: string[] | null
          timezone?: string | null
          updated_at?: string
          website_url?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          message: string | null
          read: boolean | null
          title: string
          type: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string | null
          read?: boolean | null
          title: string
          type?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string | null
          read?: boolean | null
          title?: string
          type?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      publish_logs: {
        Row: {
          action: string
          blog_post_id: string
          client_id: string
          created_at: string
          error_message: string | null
          id: string
          response_data: Json | null
          status: string
        }
        Insert: {
          action: string
          blog_post_id: string
          client_id: string
          created_at?: string
          error_message?: string | null
          id?: string
          response_data?: Json | null
          status: string
        }
        Update: {
          action?: string
          blog_post_id?: string
          client_id?: string
          created_at?: string
          error_message?: string | null
          id?: string
          response_data?: Json | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "publish_logs_blog_post_id_fkey"
            columns: ["blog_post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publish_logs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      topics_queue: {
        Row: {
          category: string | null
          client_id: string
          created_at: string
          id: string
          keywords: string[] | null
          priority: number | null
          topic: string
          used: boolean | null
        }
        Insert: {
          category?: string | null
          client_id: string
          created_at?: string
          id?: string
          keywords?: string[] | null
          priority?: number | null
          topic: string
          used?: boolean | null
        }
        Update: {
          category?: string | null
          client_id?: string
          created_at?: string
          id?: string
          keywords?: string[] | null
          priority?: number | null
          topic?: string
          used?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "topics_queue_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      workspaces: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "team_member" | "client_viewer"
      client_status:
        | "active"
        | "paused"
        | "approval_required"
        | "integration_error"
        | "archived"
      platform_type:
        | "wordpress"
        | "webflow"
        | "shopify"
        | "rest_api"
        | "manual"
        | "lovable"
      post_status:
        | "queued"
        | "generating"
        | "draft"
        | "pending_approval"
        | "approved"
        | "scheduled"
        | "publishing"
        | "published"
        | "failed"
        | "archived"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "team_member", "client_viewer"],
      client_status: [
        "active",
        "paused",
        "approval_required",
        "integration_error",
        "archived",
      ],
      platform_type: [
        "wordpress",
        "webflow",
        "shopify",
        "rest_api",
        "manual",
        "lovable",
      ],
      post_status: [
        "queued",
        "generating",
        "draft",
        "pending_approval",
        "approved",
        "scheduled",
        "publishing",
        "published",
        "failed",
        "archived",
      ],
    },
  },
} as const
