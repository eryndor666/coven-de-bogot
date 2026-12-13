import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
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

export function isCommunityAdmin(email: unknown) {
  const configured = process.env["COMMUNITY_ADMIN_EMAILS"];
  if (!configured) {
    throw new Error("Community administrator emails are not configured.");
  }

  if (typeof email !== "string") return false;

  const admins = configured
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  if (
    admins.length === 0 ||
    new Set(admins).size !== admins.length ||
    admins.some((admin) => !z.email().safeParse(admin).success)
  ) {
    throw new Error("Configure one or more distinct, valid community administrator emails.");
  }

  return admins.includes(email.trim().toLowerCase());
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
  // Read the verified email from Supabase Auth rather than trusting an optional JWT email claim.
  const email = await getAuthenticatedCommunityEmail(userId);
  const admin = isCommunityAdmin(email);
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
