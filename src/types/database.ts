/**
 * Hand-written until migrations are applied and `supabase gen types` is run.
 * Status: unverified — not generated from a live database.
 */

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
      branches: {
        Row: {
          id: string;
          code: string;
          name: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          name: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          name?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          is_owner: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          is_owner?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          is_owner?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      products: {
        Row: {
          id: string;
          sku: string;
          name: string;
          base_price: number;
          is_active: boolean;
        };
        Insert: { id?: string; sku: string; name: string; base_price: number; is_active?: boolean };
        Update: Partial<{ sku: string; name: string; base_price: number; is_active: boolean }>;
      };
      services: {
        Row: {
          id: string;
          name: string;
          price_method: string;
          base_price: number;
          is_active: boolean;
        };
        Insert: { id?: string; name: string; price_method?: string; base_price: number; is_active?: boolean };
        Update: Partial<{ name: string; base_price: number; is_active: boolean }>;
      };
      branch_stock: {
        Row: { id: string; branch_id: string; qty_on_hand: number };
        Insert: { branch_id: string; qty_on_hand?: number };
        Update: Partial<{ qty_on_hand: number }>;
      };
      stock_transfers: {
        Row: { id: string; ref_code: string; status: string };
        Insert: { ref_code: string; status?: string };
        Update: Partial<{ status: string }>;
      };
      payments: {
        Row: {
          id: string;
          amount: number;
          channel: string;
          reference: string | null;
          created_at: string;
        };
        Insert: { amount: number; channel: string };
        Update: Partial<{ amount: number }>;
      };
      expenses: {
        Row: {
          expense_date: string;
          category: string;
          amount: number;
        };
        Insert: { category: string; amount: number; expense_date?: string };
        Update: Partial<{ amount: number }>;
      };
      cash_sessions: {
        Row: {
          session_label: string;
          expected_cash: number;
          actual_cash: number | null;
        };
        Insert: { session_label: string; expected_cash: number };
        Update: Partial<{ actual_cash: number }>;
      };
      payroll_runs: {
        Row: {
          period_start: string;
          period_end: string;
          status: string;
          total_amount: number;
        };
        Insert: { period_start: string; period_end: string; total_amount: number };
        Update: Partial<{ status: string }>;
      };
      job_orders: {
        Row: {
          job_number: string;
          production_status: string;
          payment_status: string;
          due_date: string | null;
        };
        Insert: { job_number: string; production_status?: string };
        Update: Partial<{ production_status: string }>;
      };
      audit_log: {
        Row: {
          created_at: string;
          action: string;
          branch_id: string | null;
        };
        Insert: { action: string };
        Update: Partial<{ action: string }>;
      };
      orders: {
        Row: { total: number };
        Insert: { total: number };
        Update: Partial<{ total: number }>;
      };
      attendance_events: {
        Row: { event_type: string; at: string };
        Insert: { event_type: string; user_id: string; branch_id: string };
        Update: Partial<{ event_type: string }>;
      };
      branch_memberships: {
        Row: {
          id: string;
          user_id: string;
          branch_id: string;
          role: "owner" | "branch_admin" | "staff";
          permissions: Json;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          branch_id: string;
          role: "owner" | "branch_admin" | "staff";
          permissions?: Json;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          branch_id?: string;
          role?: "owner" | "branch_admin" | "staff";
          permissions?: Json;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: Record<string, never>;
    Functions: {
      owner_list_users: {
        Args: Record<string, never>;
        Returns: {
          user_id: string;
          email: string;
          full_name: string | null;
          is_owner: boolean;
          branch_labels: string;
          role_labels: string;
        }[];
      };
      owner_dashboard_kpis: {
        Args: Record<string, never>;
        Returns: Json;
      };
    };
    Enums: {
      app_role: "owner" | "branch_admin" | "staff";
    };
  };
};