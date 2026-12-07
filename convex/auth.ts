import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  isValidTaskPassword,
  randomTokenHex,
  sha256Hex,
} from "./lib/crypto";

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

export const getPublicLanding = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      eventId: v.id("events"),
      title: v.string(),
      locations: v.array(v.string()),
      startDate: v.string(),
      endDate: v.string(),
      phase: v.union(v.literal("setup"), v.literal("drawn"), v.literal("ended")),
      members: v.array(
        v.object({
          _id: v.id("members"),
          name: v.string(),
          locationIndex: v.number(),
          onboarded: v.boolean(),
        })
      ),
    })
  ),
  handler: async (ctx) => {
    const event = await ctx.db.query("events").first();
    if (!event) return null;

    const members = await ctx.db
      .query("members")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .take(200);

    return {
      eventId: event._id,
      title: event.title,
      locations: event.locations,
      startDate: event.startDate,
      endDate: event.endDate,
      phase: event.phase,
      members: members.map((m) => ({
        _id: m._id,
        name: m.name,
        locationIndex: m.locationIndex,
        onboarded: m.onboarded,
      })),
    };
  },
});

export const adminLogin = mutation({
  args: { passcode: v.string() },
  returns: v.object({ sessionToken: v.string() }),
  handler: async (ctx, args) => {
    const expected = process.env.ADMIN_PASSCODE ?? "CHRIS2026";
    if (args.passcode.trim() !== expected) {
      throw new Error("Invalid admin passcode");
    }

    const sessionToken = randomTokenHex(24);
    const tokenHash = await sha256Hex(sessionToken);
    const now = Date.now();

    await ctx.db.insert("sessions", {
      tokenHash,
      role: "admin",
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    });

    return { sessionToken };
  },
});

export const getInviteInfo = query({
  args: { inviteToken: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      memberName: v.string(),
      locationName: v.string(),
      eventTitle: v.string(),
      alreadyOnboarded: v.boolean(),
    })
  ),
  handler: async (ctx, args) => {
    if (!args.inviteToken) return null;
    const tokenHash = await sha256Hex(args.inviteToken);
    const member = await ctx.db
      .query("members")
      .withIndex("by_invite_token_hash", (q) =>
        q.eq("inviteTokenHash", tokenHash)
      )
      .unique();

    if (!member) return null;
    const event = await ctx.db.get(member.eventId);
    if (!event) return null;

    return {
      memberName: member.name,
      locationName: event.locations[member.locationIndex] ?? "Office",
      eventTitle: event.title,
      alreadyOnboarded: member.onboarded,
    };
  },
});

export const completeInviteOnboarding = mutation({
  args: {
    inviteToken: v.string(),
    taskPassword: v.string(),
  },
  returns: v.object({
    sessionToken: v.string(),
    memberName: v.string(),
    ownCodename: v.string(),
  }),
  handler: async (ctx, args) => {
    if (!isValidTaskPassword(args.taskPassword)) {
      throw new Error("Task password must be 4 to 7 letters (A-Z only)");
    }

    const tokenHash = await sha256Hex(args.inviteToken);
    const member = await ctx.db
      .query("members")
      .withIndex("by_invite_token_hash", (q) =>
        q.eq("inviteTokenHash", tokenHash)
      )
      .unique();

    if (!member) {
      throw new Error("Invite link is invalid or already used");
    }

    const normalized = args.taskPassword.trim().toLowerCase();
    const taskPasswordHash = await sha256Hex(`${member._id}:${normalized}`);
    // Rotate invite token hash so the invite link is strictly single-use
    const rotatedInviteHash = await sha256Hex(randomTokenHex(16));

    await ctx.db.patch(member._id, {
      taskPasswordHash,
      onboarded: true,
      inviteTokenHash: rotatedInviteHash,
    });

    const sessionToken = randomTokenHex(24);
    const sessionTokenHash = await sha256Hex(sessionToken);
    const now = Date.now();

    await ctx.db.insert("sessions", {
      tokenHash: sessionTokenHash,
      role: "member",
      memberId: member._id,
      eventId: member.eventId,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    });

    return {
      sessionToken,
      memberName: member.name,
      ownCodename: member.ownCodename,
    };
  },
});

export const memberLoginWithPin = mutation({
  args: {
    memberId: v.id("members"),
    pin: v.string(),
    taskPassword: v.optional(v.string()),
  },
  returns: v.object({
    sessionToken: v.string(),
    needsOnboarding: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const member = await ctx.db.get(args.memberId);
    if (!member) {
      throw new Error("Member not found");
    }

    const pinHash = await sha256Hex(`${member._id}:${args.pin.trim()}`);
    if (pinHash !== member.pinHash) {
      throw new Error("Incorrect 4-digit PIN");
    }

    if (!member.onboarded) {
      if (!args.taskPassword) {
        return { sessionToken: "", needsOnboarding: true };
      }
      if (!isValidTaskPassword(args.taskPassword)) {
        throw new Error("Task password must be 4 to 7 letters (A-Z only)");
      }
      const normalized = args.taskPassword.trim().toLowerCase();
      const taskPasswordHash = await sha256Hex(`${member._id}:${normalized}`);
      await ctx.db.patch(member._id, {
        taskPasswordHash,
        onboarded: true,
      });
    }

    const sessionToken = randomTokenHex(24);
    const sessionTokenHash = await sha256Hex(sessionToken);
    const now = Date.now();

    await ctx.db.insert("sessions", {
      tokenHash: sessionTokenHash,
      role: "member",
      memberId: member._id,
      eventId: member.eventId,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    });

    return { sessionToken, needsOnboarding: false };
  },
});

export const logout = mutation({
  args: { sessionToken: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    if (!args.sessionToken) return null;
    const tokenHash = await sha256Hex(args.sessionToken);
    const session = await ctx.db
      .query("sessions")
      .withIndex("by_token_hash", (q) => q.eq("tokenHash", tokenHash))
      .unique();
    if (session) {
      await ctx.db.delete(session._id);
    }
    return null;
  },
});
