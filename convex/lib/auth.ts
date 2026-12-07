import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { sha256Hex } from "./crypto";

type DbCtx = QueryCtx | MutationCtx;

export async function tryMemberSession(
  ctx: DbCtx,
  sessionToken: string
): Promise<{
  session: Doc<"sessions">;
  member: Doc<"members">;
  event: Doc<"events">;
} | null> {
  if (!sessionToken) return null;
  const tokenHash = await sha256Hex(sessionToken);
  const session = await ctx.db
    .query("sessions")
    .withIndex("by_token_hash", (q) => q.eq("tokenHash", tokenHash))
    .unique();

  if (
    !session ||
    session.role !== "member" ||
    !session.memberId ||
    session.expiresAt < Date.now()
  ) {
    return null;
  }

  const member = await ctx.db.get(session.memberId);
  if (!member) return null;

  const event = await ctx.db.get(member.eventId);
  if (!event) return null;

  return { session, member, event };
}

export async function requireMemberSession(
  ctx: DbCtx,
  sessionToken: string
): Promise<{
  session: Doc<"sessions">;
  member: Doc<"members">;
  event: Doc<"events">;
}> {
  const res = await tryMemberSession(ctx, sessionToken);
  if (!res) {
    throw new Error("Unauthorized: invalid or expired member session");
  }
  return res;
}

export async function tryAdminSession(
  ctx: DbCtx,
  sessionToken: string
): Promise<Doc<"sessions"> | null> {
  if (!sessionToken) return null;
  const tokenHash = await sha256Hex(sessionToken);
  const session = await ctx.db
    .query("sessions")
    .withIndex("by_token_hash", (q) => q.eq("tokenHash", tokenHash))
    .unique();

  if (!session || session.role !== "admin" || session.expiresAt < Date.now()) {
    return null;
  }
  return session;
}

export async function requireAdminSession(
  ctx: DbCtx,
  sessionToken: string
): Promise<Doc<"sessions">> {
  const session = await tryAdminSession(ctx, sessionToken);
  if (!session) {
    throw new Error("Unauthorized: invalid or expired admin session");
  }
  return session;
}

export async function verifyTaskPassword(
  member: Doc<"members">,
  taskPassword: string
): Promise<void> {
  if (!member.taskPasswordHash) {
    throw new Error("Task password not configured");
  }
  const normalized = taskPassword.trim().toLowerCase();
  const hash = await sha256Hex(`${member._id}:${normalized}`);
  if (hash !== member.taskPasswordHash) {
    throw new Error("Incorrect task password");
  }
}
