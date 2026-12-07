import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { requireMemberSession } from "./lib/auth";

export const getVapidPublicKey = query({
  args: {},
  returns: v.union(v.string(), v.null()),
  handler: async () => {
    return process.env.VAPID_PUBLIC_KEY ?? null;
  },
});

export const saveSubscription = mutation({
  args: {
    sessionToken: v.string(),
    endpoint: v.string(),
    p256dh: v.string(),
    auth: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { member, event } = await requireMemberSession(
      ctx,
      args.sessionToken
    );

    const existing = await ctx.db
      .query("pushSubscriptions")
      .withIndex("by_endpoint", (q) => q.eq("endpoint", args.endpoint))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        eventId: event._id,
        memberId: member._id,
        p256dh: args.p256dh,
        auth: args.auth,
      });
    } else {
      await ctx.db.insert("pushSubscriptions", {
        eventId: event._id,
        memberId: member._id,
        endpoint: args.endpoint,
        p256dh: args.p256dh,
        auth: args.auth,
        createdAt: Date.now(),
      });
    }
    return null;
  },
});

export const removeSubscription = mutation({
  args: {
    sessionToken: v.string(),
    endpoint: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { member } = await requireMemberSession(ctx, args.sessionToken);
    const existing = await ctx.db
      .query("pushSubscriptions")
      .withIndex("by_endpoint", (q) => q.eq("endpoint", args.endpoint))
      .first();

    if (existing && existing.memberId === member._id) {
      await ctx.db.delete(existing._id);
    }
    return null;
  },
});

export const getSubscriptionsForMember = internalQuery({
  args: { memberId: v.id("members") },
  returns: v.array(
    v.object({
      _id: v.id("pushSubscriptions"),
      endpoint: v.string(),
      p256dh: v.string(),
      auth: v.string(),
    })
  ),
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("pushSubscriptions")
      .withIndex("by_member", (q) => q.eq("memberId", args.memberId))
      .take(20);
    return rows.map((r) => ({
      _id: r._id,
      endpoint: r.endpoint,
      p256dh: r.p256dh,
      auth: r.auth,
    }));
  },
});

export const getSubscriptionsForEvent = internalQuery({
  args: { eventId: v.id("events") },
  returns: v.array(
    v.object({
      _id: v.id("pushSubscriptions"),
      endpoint: v.string(),
      p256dh: v.string(),
      auth: v.string(),
    })
  ),
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("pushSubscriptions")
      .withIndex("by_event", (q) => q.eq("eventId", args.eventId))
      .take(500);
    return rows.map((r) => ({
      _id: r._id,
      endpoint: r.endpoint,
      p256dh: r.p256dh,
      auth: r.auth,
    }));
  },
});

export const deleteSubscriptionById = internalMutation({
  args: { id: v.id("pushSubscriptions") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const doc = await ctx.db.get(args.id);
    if (doc) {
      await ctx.db.delete(args.id);
    }
    return null;
  },
});
