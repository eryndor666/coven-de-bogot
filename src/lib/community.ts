import { z } from "zod";

export const membershipStatusSchema = z.enum(["pending", "approved", "rejected"]);
export type MembershipStatus = z.infer<typeof membershipStatusSchema>;

export const signupSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.email().max(255),
  password: z.string().min(8).max(128),
  applicationMessage: z.string().trim().min(10).max(1000),
});

export const loginSchema = z.object({
  email: z.email().max(255),
  password: z.string().min(8).max(128),
});

export const postSchema = z.object({
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(10).max(5000),
});

export const commentSchema = z.object({
  postId: z.uuid(),
  body: z.string().trim().min(1).max(2000),
});

export const postIdSchema = z.object({ postId: z.uuid() });

export const commentIdSchema = z.object({ commentId: z.uuid() });

export const memberStatusInputSchema = z.object({
  userId: z.uuid(),
  status: z.enum(["approved", "rejected"]),
});

export const adminNoteInputSchema = z.object({
  userId: z.uuid(),
  note: z.string().trim().min(1).max(2000),
});

export type CommunityAdminNote = {
  id: string;
  member_user_id: string;
  author_email: string;
  note: string;
  created_at: string;
};

export type CommunityProfile = {
  user_id: string;
  email: string;
  full_name: string;
  application_message: string;
  status: MembershipStatus;
  birthday_month: number | null;
  birthday_day: number | null;
  birthday_public: boolean;
  birthday_visibility?: "members" | "admins" | "hidden";
  avatar_path?: string | null;
  created_at: string;
};

export type CommunityPost = {
  id: string;
  author_id: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
};

export type CommunityComment = {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
};

export type CommunityCommentView = CommunityComment & { author_name: string };
export type CommunityPostView = CommunityPost & {
  author_name: string;
  comments: CommunityCommentView[];
};

export type CommunityAccess = {
  userId: string;
  email: string;
  fullName: string;
  status: MembershipStatus;
  isAdmin: boolean;
};

export type AdminMemberView = Omit<CommunityProfile, "birthday_month" | "birthday_day" | "birthday_public"> & { isAdmin: boolean; emailConfirmed: boolean; notes: CommunityAdminNote[] };


export const birthdayInputSchema = z.object({
  userId: z.uuid().optional(),
  month: z.number().int().min(1).max(12).nullable(),
  day: z.number().int().min(1).max(31).nullable(),
  visibility: z.enum(["members", "admins", "hidden"]),
}).refine(({ visibility, month, day }) => visibility === "hidden" || (month !== null && day !== null), {
  message: "Selecciona el día y el mes de tu cumpleaños.",
}).refine(({ month, day }) => month === null || day === null || day <= new Date(Date.UTC(2024, month, 0)).getUTCDate(), {
  message: "La fecha de cumpleaños no es válida.",
});
export type CommunityBirthdayView = { user_id: string; full_name: string; birthday_month: number; birthday_day: number; avatar_url: string | null };
