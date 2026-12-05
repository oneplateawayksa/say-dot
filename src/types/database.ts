export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_url: string | null;
          timezone: string;
          appearance: 'Light' | 'Dark' | 'System';
          voice: 'System' | 'Off';
          commit_mins: 5 | 10 | 15;
          autodel_policy: 'Keep' | 'After 30 days' | 'After 90 days';
          signin_provider: 'Apple' | 'Google' | 'Email' | null;
          onboarded: boolean;
          tips_dismissed: boolean;
          shuffle: number;
          stripe_customer_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['profiles']['Row']> & {
          id: string;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Row']>;
        Relationships: [];
      };
      user_goals: {
        Row: {
          id: string;
          user_id: string;
          goal_name: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          goal_name: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['user_goals']['Insert']>;
        Relationships: [];
      };
      practice_plans: {
        Row: {
          user_id: string;
          days: string[];
          reminder_time: string;
          session_len_mins: 5 | 10 | 15;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          days?: string[];
          reminder_time?: string;
          session_len_mins?: 5 | 10 | 15;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['practice_plans']['Insert']>;
        Relationships: [];
      };
      subscriptions: {
        Row: {
          id: string;
          user_id: string;
          plan: 'year' | 'month';
          status: string;
          provider: 'stripe' | 'manual';
          stripe_subscription_id: string | null;
          stripe_price_id: string | null;
          trial_ends_at: string | null;
          current_period_start: string | null;
          current_period_end: string | null;
          cancel_at_period_end: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          plan: 'year' | 'month';
          status?: string;
          provider?: 'stripe' | 'manual';
          stripe_subscription_id?: string | null;
          stripe_price_id?: string | null;
          trial_ends_at?: string | null;
          current_period_start?: string | null;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
        };
        Update: Partial<Database['public']['Tables']['subscriptions']['Insert']>;
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          subscription_id: string | null;
          stripe_payment_intent_id: string | null;
          stripe_invoice_id: string | null;
          stripe_checkout_session_id: string | null;
          amount_cents: number | null;
          currency: string | null;
          status: string;
          description: string | null;
          raw: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subscription_id?: string | null;
          stripe_payment_intent_id?: string | null;
          stripe_invoice_id?: string | null;
          stripe_checkout_session_id?: string | null;
          amount_cents?: number | null;
          currency?: string | null;
          status?: string;
          description?: string | null;
          raw?: Json;
        };
        Update: Partial<Database['public']['Tables']['transactions']['Insert']>;
        Relationships: [];
      };
      own_prompts: {
        Row: {
          id: string;
          user_id: string;
          question: string;
          category: string;
          difficulty: number;
          seconds: number;
          opener: string;
          hints: string[];
          model_answer: string;
          audience: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          question: string;
          category?: string;
          difficulty?: number;
          seconds?: number;
          opener?: string;
          hints?: string[];
          model_answer?: string;
          audience?: string | null;
        };
        Update: Partial<Database['public']['Tables']['own_prompts']['Insert']>;
        Relationships: [];
      };
      takes: {
        Row: {
          id: string;
          user_id: string;
          prompt_id: string;
          is_own_prompt: boolean;
          take_number: number;
          recorded_on: string;
          recorded_at: string;
          duration_secs: number;
          transcript: string;
          audio_path: string | null;
          scores: Json;
          segs: Json;
          reasons: Json;
          tip: string;
          weak_step: string | null;
          headline: string;
          delivery: Json;
          notes: string[];
          baseline: boolean;
          sample: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          prompt_id: string;
          is_own_prompt?: boolean;
          take_number?: number;
          recorded_on?: string;
          recorded_at?: string;
          duration_secs?: number;
          transcript?: string;
          audio_path?: string | null;
          scores?: Json;
          segs?: Json;
          reasons?: Json;
          tip?: string;
          weak_step?: string | null;
          headline?: string;
          delivery?: Json;
          notes?: string[];
          baseline?: boolean;
          sample?: boolean;
        };
        Update: Partial<Database['public']['Tables']['takes']['Insert']>;
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          user_id: string;
          report_type: 'Feedback' | 'Report a bug';
          message: string;
          attachment_path: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          report_type: 'Feedback' | 'Report a bug';
          message: string;
          attachment_path?: string | null;
        };
        Update: Partial<Database['public']['Tables']['reports']['Insert']>;
        Relationships: [];
      };
      push_tokens: {
        Row: {
          id: string;
          user_id: string;
          token: string;
          platform: 'ios' | 'android' | 'web' | 'unknown';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          token: string;
          platform?: 'ios' | 'android' | 'web' | 'unknown';
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['push_tokens']['Insert']>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      delete_own_account: {
        Args: Record<string, never>;
        Returns: undefined;
      };
      has_active_membership: {
        Args: { uid?: string };
        Returns: boolean;
      };
      user_progress_summary: {
        Args: Record<string, never>;
        Returns: Json;
      };
      purge_expired_takes: {
        Args: Record<string, never>;
        Returns: Json;
      };
      replace_user_goals: {
        Args: { p_goals: string[] };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
