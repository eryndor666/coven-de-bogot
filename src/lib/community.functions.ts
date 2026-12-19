import { z } from "zod";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  commentIdSchema,
  commentSchema,
  birthdayInputSchema,
  memberStatusInputSchema,
  adminNoteInputSchema,
  postIdSchema,
  postSchema,
  type CommunityCommentView,
  type CommunityPostView,
  type CommunityBirthdayView,
} from "./community";
import { sendCommunityDecisionEmail } from "./community-email.server";
import {
  getCommunityAdminClient,
  getCommunityProfile,
  getAuthenticatedCommunityEmail,
  isCommunityAdmin,
  requireCommunityMember,
} from "./community.server";

function reportDatabaseError(operation: string, error: { message: string }) {
  console.error(`${operation} failed`, error.message);
  throw new Error("No pudimos completar la operación. Inténtalo de nuevo.");
}

export const getCommunityAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const email = await getAuthenticatedCommunityEmail(context.userId);
    const profile = await getCommunityProfile(context.userId);
    const isAdmin = await isCommunityAdmin(context.userId);

    if (!profile && !isAdmin) {
      throw new Error("No encontramos tu perfil. Contacta a la administración.");
    }

    return {
      userId: context.userId,
      email: email ?? profile?.email ?? "",
      fullName: profile?.full_name ?? "Administración",
      status: profile?.status ?? "approved",
      isAdmin,
    };
  });

export const getCommunityFeed = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireCommunityMember(context.userId, context.claims["email"]);
    const db = getCommunityAdminClient();
    const { data: posts, error: postsError } = await db
      .from("community_posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (postsError) reportDatabaseError("community posts lookup", postsError);
    if (!posts?.length) return { posts: [] as CommunityPostView[] };

    const postIds = posts.map((post) => post.id);
    const { data: comments, error: commentsError } = await db
      .from("community_comments")
      .select("*")
      .in("post_id", postIds)
      .order("created_at", { ascending: true });

    if (commentsError) reportDatabaseError("community comments lookup", commentsError);

    const authorIds = [
      ...new Set([
        ...posts.map((post) => post.author_id),
        ...(comments ?? []).map((comment) => comment.author_id),
      ]),
    ];
    const { data: profiles, error: profilesError } = await db
      .from("community_profiles")
      .select("user_id, full_name")
      .in("user_id", authorIds);

    if (profilesError) reportDatabaseError("community authors lookup", profilesError);
    const names = new Map((profiles ?? []).map((profile) => [profile.user_id, profile.full_name]));
    const commentsByPost = new Map<string, CommunityCommentView[]>();

    for (const comment of comments ?? []) {
      const postComments = commentsByPost.get(comment.post_id) ?? [];
      postComments.push({
        ...comment,
        author_name: names.get(comment.author_id) ?? "Miembro",
      });
      commentsByPost.set(comment.post_id, postComments);
    }

    return {
      posts: posts.map((post) => ({
        ...post,
        author_name: names.get(post.author_id) ?? "Miembro",
        comments: commentsByPost.get(post.id) ?? [],
      })),
    };
  });

export const createCommunityPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(postSchema)
  .handler(async ({ data, context }) => {
    await requireCommunityMember(context.userId, context.claims["email"]);
    const { error } = await getCommunityAdminClient().from("community_posts").insert({
      author_id: context.userId,
      title: data.title,
      body: data.body,
    });

    if (error) reportDatabaseError("community post insert", error);
    return { ok: true };
  });

export const updateCommunityPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(postSchema.extend({ postId: postIdSchema.shape.postId }))
  .handler(async ({ data, context }) => {
    const { admin } = await requireCommunityMember(context.userId, context.claims["email"]);
    const db = getCommunityAdminClient();
    const { data: post, error: lookupError } = await db
      .from("community_posts")
      .select("author_id")
      .eq("id", data.postId)
      .maybeSingle();

    if (lookupError) reportDatabaseError("community post lookup", lookupError);
    if (!post) throw new Error("La publicación ya no existe.");
    if (!admin && post.author_id !== context.userId) {
      throw new Error("Solo puedes editar tus propias publicaciones.");
    }

    const { error } = await db
      .from("community_posts")
      .update({ title: data.title, body: data.body })
      .eq("id", data.postId);

    if (error) reportDatabaseError("community post update", error);
    return { ok: true };
  });

export const deleteCommunityPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(postIdSchema)
  .handler(async ({ data, context }) => {
    const { admin } = await requireCommunityMember(context.userId, context.claims["email"]);
    const db = getCommunityAdminClient();
    const { data: post, error: lookupError } = await db
      .from("community_posts")
      .select("author_id")
      .eq("id", data.postId)
      .maybeSingle();

    if (lookupError) reportDatabaseError("community post lookup", lookupError);
    if (!post) throw new Error("La publicación ya no existe.");
    if (!admin && post.author_id !== context.userId) {
      throw new Error("Solo puedes eliminar tus propias publicaciones.");
    }

    const { error } = await db.from("community_posts").delete().eq("id", data.postId);
    if (error) reportDatabaseError("community post delete", error);
    return { ok: true };
  });

export const createCommunityComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(commentSchema)
  .handler(async ({ data, context }) => {
    await requireCommunityMember(context.userId, context.claims["email"]);
    const { error } = await getCommunityAdminClient().from("community_comments").insert({
      post_id: data.postId,
      author_id: context.userId,
      body: data.body,
    });

    if (error) reportDatabaseError("community comment insert", error);
    return { ok: true };
  });

export const deleteCommunityComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(commentIdSchema)
  .handler(async ({ data, context }) => {
    const { admin } = await requireCommunityMember(context.userId, context.claims["email"]);
    const db = getCommunityAdminClient();
    const { data: comment, error: lookupError } = await db
      .from("community_comments")
      .select("author_id")
      .eq("id", data.commentId)
      .maybeSingle();

    if (lookupError) reportDatabaseError("community comment lookup", lookupError);
    if (!comment) throw new Error("El comentario ya no existe.");
    if (!admin && comment.author_id !== context.userId) {
      throw new Error("Solo puedes eliminar tus propios comentarios.");
    }

    const { error } = await db.from("community_comments").delete().eq("id", data.commentId);
    if (error) reportDatabaseError("community comment delete", error);
    return { ok: true };
  });

export const getCommunityAdminDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!(await isCommunityAdmin(context.userId))) {
      throw new Error("No tienes permisos de administración.");
    }

    const db = getCommunityAdminClient();
    const [
      { data: members, error: membersError },
      { data: posts, error: postsError },
      { data: notes, error: notesError },
      { data: adminRows, error: adminsError },
    ] = await Promise.all([
      db.from("community_profiles").select("*").order("created_at", { ascending: false }),
      db.from("community_posts").select("*").order("created_at", { ascending: false }).limit(100),
      db.from("community_admin_notes").select("*").order("created_at", { ascending: true }),
      db.from("page_admins").select("user_id"),
    ]);

    if (membersError) reportDatabaseError("community member list", membersError);
    if (postsError) reportDatabaseError("community moderation list", postsError);
    if (notesError) reportDatabaseError("community admin notes lookup", notesError);
    if (adminsError) reportDatabaseError("community administrator list", adminsError);

    const notesByMember = new Map<string, typeof notes>();
    for (const note of notes ?? []) {
      const memberNotes = notesByMember.get(note.member_user_id) ?? [];
      memberNotes.push(note);
      notesByMember.set(note.member_user_id, memberNotes);
    }

    const adminIds = new Set((adminRows ?? []).map((admin) => admin.user_id));
    const memberViews = await Promise.all(
      (members ?? [])
        .filter((member) => !adminIds.has(member.user_id))
        .map(async (member) => {
          const { data: authResult, error: authError } = await db.auth.admin.getUserById(member.user_id);
          if (authError) reportDatabaseError("community email confirmation lookup", authError);
          return {
            user_id: member.user_id,
            email: member.email,
            full_name: member.full_name,
            application_message: member.application_message,
            status: member.status,
            created_at: member.created_at,
            isAdmin: false,
            emailConfirmed: Boolean(authResult.user.email_confirmed_at),
            notes: notesByMember.get(member.user_id) ?? [],
          };
        }),
    );

    return {
      // Administrative accounts are not membership applications or ordinary members.
      members: memberViews,
      posts: (posts ?? []).map((post) => ({
        ...post,
        author_name:
          members?.find((member) => member.user_id === post.author_id)?.full_name ?? "Miembro",
      })),
    };
  });

export const setCommunityMemberStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(memberStatusInputSchema)
  .handler(async ({ data, context }) => {
    if (!(await isCommunityAdmin(context.userId))) {
      throw new Error("No tienes permisos de administración.");
    }

    const db = getCommunityAdminClient();
    const { data: member, error: lookupError } = await db
      .from("community_profiles")
      .select("user_id, email, full_name")
      .eq("user_id", data.userId)
      .maybeSingle();

    if (lookupError) reportDatabaseError("community member lookup", lookupError);
    if (!member) throw new Error("La solicitud ya no existe.");
    if (await isCommunityAdmin(data.userId)) {
      throw new Error("No puedes cambiar el estado de otra cuenta administradora.");
    }

    const { data: authResult, error: authError } = await db.auth.admin.getUserById(data.userId);
    if (authError) reportDatabaseError("community applicant auth lookup", authError);
    if (data.status === "approved" && !authResult.user.email_confirmed_at) {
      throw new Error("Esta persona debe confirmar su correo antes de que puedas aprobar la solicitud.");
    }

    const { error } = await db
      .from("community_profiles")
      .update({ status: data.status })
      .eq("user_id", data.userId);

    if (error) reportDatabaseError("community member status update", error);
    const notificationSent = await sendCommunityDecisionEmail({
      email: member.email,
      fullName: member.full_name,
      status: data.status,
    });
    return { ok: true, notificationSent };
  });

export const saveCommunityAdminNote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(adminNoteInputSchema)
  .handler(async ({ data, context }) => {
    const authorEmail = context.claims["email"];
    if (!isCommunityAdmin(authorEmail)) {
      throw new Error("No tienes permisos de administración.");
    }
    const { error } = await getCommunityAdminClient()
      .from("community_admin_notes")
      .insert({
        member_user_id: data.userId,
        author_email: typeof authorEmail === "string" ? authorEmail : "Administración",
        note: data.note,
      });
    if (error) reportDatabaseError("community admin note insert", error);
    return { ok: true };
  });

export const getCommunityBirthdaySettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ userId: z.uuid().optional() }).optional())
  .handler(async ({ data, context }) => {
    const { admin } = await requireCommunityMember(context.userId, context.claims["email"]);
    const targetUserId = data?.userId ?? context.userId;
    if (targetUserId !== context.userId && !admin) throw new Error("No tienes permiso para editar este perfil.");
    const db = getCommunityAdminClient();
    const { data: profile, error } = await db
      .from("community_profiles")
      .select("birthday_month, birthday_day, birthday_visibility, avatar_path")
      .eq("user_id", targetUserId)
      .maybeSingle();
    if (error) reportDatabaseError("birthday settings lookup", error);
    let avatarUrl: string | null = null;
    if (profile?.avatar_path) {
      const { data: signed, error: signedError } = await db.storage
        .from("community-birthday-avatars")
        .createSignedUrl(profile.avatar_path, 60 * 30);
      if (signedError) reportDatabaseError("birthday avatar signing", signedError);
      avatarUrl = signed.signedUrl;
    }
    return {
      month: profile?.birthday_month ?? null,
      day: profile?.birthday_day ?? null,
      visibility: profile?.birthday_visibility ?? "admins",
      avatarPath: profile?.avatar_path ?? null,
      avatarUrl,
    };
  });

export const getCommunityBirthdays = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { admin } = await requireCommunityMember(context.userId, context.claims["email"]);
    const db = getCommunityAdminClient();
    const { data: adminRows, error: adminsError } = await db.from("page_admins").select("user_id");
    if (adminsError) reportDatabaseError("community birthday administrator lookup", adminsError);
    const adminIds = new Set((adminRows ?? []).map((row) => row.user_id));
    const { data, error } = await db
      .from("community_profiles")
      .select("user_id, full_name, birthday_month, birthday_day, birthday_visibility, avatar_path, status")
      .not("birthday_month", "is", null)
      .not("birthday_day", "is", null)
      .order("birthday_month", { ascending: true })
      .order("birthday_day", { ascending: true });
    if (error) reportDatabaseError("community birthdays lookup", error);

    const birthdays = await Promise.all((data ?? [])
      .filter((person) => (person.status === "approved" || adminIds.has(person.user_id)) &&
        (person.birthday_visibility !== "hidden" && (admin || person.birthday_visibility === "members")))
      .map(async (person) => {
        let avatarUrl: string | null = null;
        if (person.avatar_path) {
          const { data: signed, error: signedError } = await db.storage
            .from("community-birthday-avatars")
            .createSignedUrl(person.avatar_path, 60 * 30);
          if (signedError) reportDatabaseError("community birthday avatar signing", signedError);
          avatarUrl = signed.signedUrl;
        }
        return {
          user_id: person.user_id,
          full_name: person.full_name,
          birthday_month: person.birthday_month!,
          birthday_day: person.birthday_day!,
          avatar_url: avatarUrl,
        };
      }));
    return { birthdays };
  });

export const saveCommunityBirthday = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(birthdayInputSchema)
  .handler(async ({ data, context }) => {
    const { admin } = await requireCommunityMember(context.userId, context.claims["email"]);
    const targetUserId = data.userId ?? context.userId;
    if (targetUserId !== context.userId && !admin) throw new Error("No tienes permiso para editar este perfil.");
    const db = getCommunityAdminClient();
    const { data: target, error: targetError } = await db
      .from("community_profiles")
      .select("user_id")
      .eq("user_id", targetUserId)
      .maybeSingle();
    if (targetError) reportDatabaseError("birthday target lookup", targetError);
    if (!target && targetUserId !== context.userId) throw new Error("No encontramos el perfil que deseas editar.");
    const visibility = data.visibility;
    if (target) {
      const updates = visibility === "hidden"
        ? { birthday_visibility: visibility, birthday_public: false }
        : { birthday_month: data.month, birthday_day: data.day, birthday_visibility: visibility, birthday_public: visibility === "members" };
      const { error } = await db.from("community_profiles").update(updates).eq("user_id", targetUserId);
      if (error) reportDatabaseError("community birthday update", error);
    } else if (admin && targetUserId === context.userId) {
      const { data: authResult, error: authError } = await db.auth.admin.getUserById(context.userId);
      if (authError) reportDatabaseError("administrator birthday account lookup", authError);
      const email = authResult.user.email;
      if (!email) throw new Error("No pudimos verificar el correo de tu cuenta.");
      const fullName = typeof authResult.user.user_metadata?.full_name === "string"
        ? authResult.user.user_metadata.full_name
        : "Administración";
      const { error } = await db.from("community_profiles").upsert({
        user_id: context.userId, email, full_name: fullName, application_message: "",
        status: "approved", birthday_month: data.month, birthday_day: data.day,
        birthday_visibility: visibility, birthday_public: visibility === "members",
      }, { onConflict: "user_id" });
      if (error) reportDatabaseError("administrator birthday save", error);
    }
    return { ok: true };
  });

export const saveCommunityBirthdayAvatar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ userId: z.uuid().optional(), avatarPath: z.string().min(1).max(500).nullable() }))
  .handler(async ({ data, context }) => {
    const { admin } = await requireCommunityMember(context.userId, context.claims["email"]);
    const targetUserId = data.userId ?? context.userId;
    if (targetUserId !== context.userId && !admin) throw new Error("No tienes permiso para editar este perfil.");
    if (data.avatarPath && !data.avatarPath.startsWith(targetUserId + "/")) {
      throw new Error("La ruta de la fotografía no es válida.");
    }
    const db = getCommunityAdminClient();
    const { data: profile, error: lookupError } = await db.from("community_profiles")
      .select("user_id").eq("user_id", targetUserId).maybeSingle();
    if (lookupError) reportDatabaseError("community birthday avatar profile lookup", lookupError);
    if (profile) {
      const { error } = await db.from("community_profiles")
        .update({ avatar_path: data.avatarPath }).eq("user_id", targetUserId);
      if (error) reportDatabaseError("community birthday avatar update", error);
    } else if (admin && targetUserId === context.userId) {
      const { data: authResult, error: authError } = await db.auth.admin.getUserById(context.userId);
      if (authError) reportDatabaseError("administrator avatar account lookup", authError);
      const email = authResult.user.email;
      if (!email) throw new Error("No pudimos verificar el correo de tu cuenta.");
      const fullName = typeof authResult.user.user_metadata?.full_name === "string"
        ? authResult.user.user_metadata.full_name
        : "Administración";
      const { error } = await db.from("community_profiles").upsert({
        user_id: context.userId, email, full_name: fullName, application_message: "",
        status: "approved", birthday_month: null, birthday_day: null,
        birthday_visibility: "admins", birthday_public: false, avatar_path: data.avatarPath,
      }, { onConflict: "user_id" });
      if (error) reportDatabaseError("administrator birthday avatar save", error);
    } else {
      throw new Error("No encontramos el perfil que deseas actualizar.");
    }
    return { ok: true };
  });

export const deleteCommunityBirthday = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ userId: z.uuid() }))
  .handler(async ({ data, context }) => {
    if (!(await isCommunityAdmin(context.userId))) {
      throw new Error("No tienes permisos de administración.");
    }
    if (await isCommunityAdmin(data.userId)) {
      throw new Error("No puedes eliminar el cumpleaños de otra cuenta administradora.");
    }
    const db = getCommunityAdminClient();
    const { data: profile, error: lookupError } = await db
      .from("community_profiles")
      .select("user_id")
      .eq("user_id", data.userId)
      .maybeSingle();
    if (lookupError) reportDatabaseError("community birthday deletion lookup", lookupError);
    if (!profile) throw new Error("No encontramos el perfil del integrante.");
    const { error } = await db
      .from("community_profiles")
      .update({ birthday_visibility: "hidden", birthday_public: false })
      .eq("user_id", data.userId);
    if (error) reportDatabaseError("community birthday deletion", error);
    return { ok: true };
  });
