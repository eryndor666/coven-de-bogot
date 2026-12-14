import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { CommunityComment, CommunityPost, CommunityProfile } from "./community";

type CommunityDatabase = {
  public: {
    Tables: {
      community_profiles: {
        Row: CommunityProfile;
        Insert: Omit<CommunityProfile, "created_at"> & { created_at?: string };
        Update: Partial<Omit<CommunityProfile, "user_id" | "created_at">>;
        Relationships: [];
      };
      community_posts: {
        Row: CommunityPost;
        Insert: Omit<CommunityPost, "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<CommunityPost, "id" | "author_id" | "created_at">>;
        Relationships: [];
      };
      community_comments: {
        Row: CommunityComment;
        Insert: Omit<CommunityComment, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<CommunityComment, "id" | "author_id" | "post_id" | "created_at">>;
        Relationships: [];
      };
      community_admin_notes: {
        Row: { id: string; member_user_id: string; author_email: string; note: string; created_at: string };
        Insert: { id?: string; member_user_id: string; author_email: string; note: string; created_at?: string };
        Update: never;
        Relationships: [];
      };
      community_events: {
        Row: {
          id: string; created_by: string; title: string; description: string;
          starts_at: string; ends_at: string | null; location: string;
          visibility: "public" | "private"; status: "draft" | "published" | "cancelled";
          capacity: number | null; registration_deadline: string | null;
          created_at: string; updated_at: string;
        };
        Insert: {
          id?: string; created_by: string; title: string; description: string;
          starts_at: string; ends_at?: string | null; location?: string;
          visibility?: "public" | "private"; status?: "draft" | "published" | "cancelled";
          capacity?: number | null; registration_deadline?: string | null;
          created_at?: string; updated_at?: string;
        };
        Update: Partial<{
          title: string; description: string; starts_at: string; ends_at: string | null;
          location: string; visibility: "public" | "private";
          status: "draft" | "published" | "cancelled"; capacity: number | null;
          registration_deadline: string | null; updated_at: string;
        }>;
        Relationships: [];
      };
      event_registrations: {
        Row: {
          id: string; event_id: string; full_name: string; email: string;
          phone: string; note: string; status: "pending" | "approved" | "rejected";
          created_at: string;
        };
        Insert: {
          id?: string; event_id: string; full_name: string; email: string;
          phone?: string; note?: string; status?: "pending" | "approved" | "rejected";
          created_at?: string;
        };
        Update: Partial<{ status: "pending" | "approved" | "rejected" }>;
        Relationships: [];
      };
      event_attendance_responses: {
        Row: { id: string; event_id: string; user_id: string; attendance: "yes" | "no" | "maybe"; bring_item: string; created_at: string; updated_at: string };
        Insert: { id?: string; event_id: string; user_id: string; attendance: "yes" | "no" | "maybe"; bring_item?: string; created_at?: string; updated_at?: string };
        Update: Partial<{ attendance: "yes" | "no" | "maybe"; bring_item: string; updated_at: string }>;
        Relationships: [];
      };
      page_admins: {
        Row: { user_id: string; created_at: string };
        Insert: { user_id: string; created_at?: string };
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

let adminClient: SupabaseClient<CommunityDatabase> | undefined;

export function getCommunityAdminClient() {
  if (adminClient) return adminClient;

  const url = process.env["SUPABASE_URL"];
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];

  if (!url || !serviceRoleKey) {
    throw new Error("Supabase server configuration is incomplete.");
  }

  adminClient = createClient<CommunityDatabase>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });

  return adminClient;
}

export async function isCommunityAdmin(userId: string) {
  const { data, error } = await getCommunityAdminClient()
    .from("page_admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("community administrator lookup failed", error.message);
    throw new Error("No pudimos verificar tus permisos de administración.");
  }

  return Boolean(data);
}

export async function getCommunityProfile(userId: string) {
  const { data, error } = await getCommunityAdminClient()
    .from("community_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("community profile lookup failed", error.message);
    throw new Error("No pudimos cargar tu perfil de comunidad.");
  }

  return data;
}

export async function getAuthenticatedCommunityEmail(userId: string) {
  const { data, error } = await getCommunityAdminClient().auth.admin.getUserById(userId);

  if (error) {
    console.error("community authenticated account lookup failed", error.message);
    throw new Error("No pudimos verificar tu cuenta. Inicia sesión nuevamente.");
  }

  return data.user.email ?? null;
}

export async function requireCommunityMember(userId: string, _email?: unknown) {
  // Supabase page_admins is the canonical source of administrative permissions.
  const admin = await isCommunityAdmin(userId);
  const profile = await getCommunityProfile(userId);

  // Administrators may access the community even if their profile row has not been provisioned.
  if (!profile && !admin) {
    throw new Error("No encontramos tu perfil. Contacta a la administración.");
  }

  if (!admin && profile?.status !== "approved") {
    throw new Error("Tu acceso a la comunidad aún no ha sido aprobado.");
  }

  return { admin, profile };
}
