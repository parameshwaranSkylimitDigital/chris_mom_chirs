"use node";

import * as webpush from "web-push";
import { v } from "convex/values";
import { internalAction, type ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

interface SubRecord {
  _id: Id<"pushSubscriptions">;
  endpoint: string;
  p256dh: string;
  auth: string;
}

async function deliverToSubscriptions(
  ctx: ActionCtx,
  subs: SubRecord[],
  payload: { title: string; body: string; url?: string; tag?: string }
) {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject =
    process.env.VAPID_SUBJECT ?? "mailto:hello@chris-mom-chris.app";

  if (!publicKey || !privateKey || subs.length === 0) {
    return;
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  const bodyStr = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url ?? "/dashboard",
    tag: payload.tag ?? "chris-mom-alert",
  });

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          bodyStr
        );
      } catch (err: unknown) {
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? (err as { statusCode?: number }).statusCode
            : undefined;
        if (statusCode === 404 || statusCode === 410) {
          await ctx.runMutation(internal.push.deleteSubscriptionById, {
            id: sub._id,
          });
        }
      }
    })
  );
}

export const sendPushToMember = internalAction({
  args: {
    memberId: v.id("members"),
    title: v.string(),
    body: v.string(),
    url: v.optional(v.string()),
    tag: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const subs: SubRecord[] = await ctx.runQuery(
      internal.push.getSubscriptionsForMember,
      { memberId: args.memberId }
    );
    await deliverToSubscriptions(ctx, subs, args);
    return null;
  },
});

export const sendPushToEvent = internalAction({
  args: {
    eventId: v.id("events"),
    title: v.string(),
    body: v.string(),
    url: v.optional(v.string()),
    tag: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const subs: SubRecord[] = await ctx.runQuery(
      internal.push.getSubscriptionsForEvent,
      { eventId: args.eventId }
    );
    await deliverToSubscriptions(ctx, subs, args);
    return null;
  },
});
