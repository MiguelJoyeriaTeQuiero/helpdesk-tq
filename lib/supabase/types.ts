export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type TicketStatus = "abierta" | "en_progreso" | "resuelta" | "cerrada";
export type TicketPriority = "critica" | "alta" | "media" | "baja";
export type UserRole = "admin" | "store";

// Application domain types (used in components)
export interface Store {
  id: string;
  name: string;
  code: string;
  email: string;
  user_id: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  store_id: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  attachments: string[];
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export interface TicketCategory {
  id: string;
  name: string;
  is_default: boolean;
  created_at: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  monday_item_id: string | null;
  monday_board_id: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface SurveySend {
  id: string;
  sent_at: string;
  google_form_url: string;
  recipients: string[];
}

export interface SurveyResponse {
  id: string;
  survey_send_id: string | null;
  director_name: string;
  score: number;
  comments: string | null;
  submitted_at: string;
}

export interface AppConfig {
  id: string;
  key: string;
  value: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  user_id: string;
  role: UserRole;
  full_name: string | null;
  created_at: string;
}

// Supabase Database type
export interface Database {
  public: {
    Tables: {
      stores: {
        Row: Store;
        Insert: Omit<Store, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Omit<Store, "id">>;
        Relationships: [];
      };
      ticket_categories: {
        Row: TicketCategory;
        Insert: Omit<TicketCategory, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Omit<TicketCategory, "id">>;
        Relationships: [];
      };
      tickets: {
        Row: Ticket;
        Insert: Omit<Ticket, "id" | "created_at" | "updated_at" | "resolved_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
          resolved_at?: string | null;
          attachments?: string[];
          status?: TicketStatus;
          priority?: TicketPriority;
        };
        Update: Partial<Omit<Ticket, "id">>;
        Relationships: [
          {
            foreignKeyName: "tickets_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          }
        ];
      };
      ticket_comments: {
        Row: TicketComment;
        Insert: Omit<TicketComment, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Omit<TicketComment, "id">>;
        Relationships: [];
      };
      projects: {
        Row: Project;
        Insert: Omit<Project, "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
          status?: string;
        };
        Update: Partial<Omit<Project, "id">>;
        Relationships: [];
      };
      survey_sends: {
        Row: SurveySend;
        Insert: Omit<SurveySend, "id" | "sent_at"> & { id?: string; sent_at?: string };
        Update: Partial<Omit<SurveySend, "id">>;
        Relationships: [];
      };
      survey_responses: {
        Row: SurveyResponse;
        Insert: Omit<SurveyResponse, "id" | "submitted_at"> & { id?: string; submitted_at?: string };
        Update: Partial<Omit<SurveyResponse, "id">>;
        Relationships: [];
      };
      app_config: {
        Row: AppConfig;
        Insert: Omit<AppConfig, "id" | "updated_at"> & { id?: string; updated_at?: string };
        Update: Partial<Omit<AppConfig, "id">>;
        Relationships: [];
      };
      user_profiles: {
        Row: UserProfile;
        Insert: Omit<UserProfile, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Omit<UserProfile, "id">>;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      ticket_priority: TicketPriority;
      ticket_status: TicketStatus;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
