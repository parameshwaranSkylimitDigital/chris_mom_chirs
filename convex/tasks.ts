import { internalMutation, mutation, query, type QueryCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { v } from "convex/values";
import { requireMemberSession, verifyTaskPassword } from "./lib/auth";
import { todayDayKey } from "./lib/crypto";
import {
  getMyReactionsForTarget,
  normalizeReactions,
  toggleReactionVote,
} from "./lib/reactions";

const EMPTY_REACTIONS = {
  tree: 0,
  santa: 0,
  gift: 0,
  laugh: 0,
  heart: 0,
  fire: 0,
};

const reactionsValidator = v.object({
  tree: v.number(),
  santa: v.number(),
  gift: v.number(),
  laugh: v.number(),
  heart: v.number(),
  fire: v.number(),
});

const reactionKeyValidator = v.union(
  v.literal("tree"),
  v.literal("santa"),
  v.literal("gift"),
  v.literal("laugh"),
  v.literal("heart"),
  v.literal("fire")
);

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

async function resolveTaskMedia(
  ctx: QueryCtx,
  t: {
    proofStorageId?: Id<"_storage">;
    proofStorageIds?: Id<"_storage">[];
    externalProofUrls?: string[];
    videoStorageId?: Id<"_storage">;
    externalVideoUrl?: string;
    videoExpiresAt?: number;
  }
) {
  const imageIds =
    t.proofStorageIds && t.proofStorageIds.length > 0
      ? t.proofStorageIds
      : t.proofStorageId
        ? [t.proofStorageId]
        : [];
  const urls = await Promise.all(imageIds.map((id) => ctx.storage.getUrl(id)));
  const storageUrls = urls.filter((u): u is string => Boolean(u));
  const proofUrls = [...(t.externalProofUrls ?? []), ...storageUrls];
  const videoActive =
    (Boolean(t.videoStorageId) || Boolean(t.externalVideoUrl)) &&
    (!t.videoExpiresAt || t.videoExpiresAt > Date.now());
  const videoUrl = !videoActive
    ? null
    : t.externalVideoUrl
      ? t.externalVideoUrl
      : t.videoStorageId
        ? await ctx.storage.getUrl(t.videoStorageId)
        : null;
  return {
    proofUrl: proofUrls[0] ?? null,
    proofUrls,
    videoUrl,
  };
}

export const generateUploadUrl = mutation({
  args: { sessionToken: v.string() },
  returns: v.string(),
  handler: async (ctx, args) => {
    await requireMemberSession(ctx, args.sessionToken);
    return await ctx.storage.generateUploadUrl();
  },
});

export const sendMomTask = mutation({
  args: {
    sessionToken: v.string(),
    title: v.string(),
    taskPassword: v.string(),
  },
  returns: v.id("tasks"),
  handler: async (ctx, args) => {
    const { member, event } = await requireMemberSession(
      ctx,
      args.sessionToken
    );
    await verifyTaskPassword(member, args.taskPassword);

    if (event.phase !== "drawn") {
      throw new Error("Tasks can only be sent while the event is active");
    }

    const title = args.title.trim();
    if (!title || title.length > 500) {
      throw new Error("Task must be between 1 and 500 characters");
    }

    const pairing = await ctx.db
      .query("pairings")
      .withIndex("by_mom", (q) => q.eq("momId", member._id))
      .unique();

    if (!pairing) {
      throw new Error("Pairing not found");
    }

    const dayKey = todayDayKey();
    const sentToday = await ctx.db
      .query("tasks")
      .withIndex("by_sender_and_day_and_type", (q) =>
        q.eq("senderId", member._id).eq("dayKey", dayKey).eq("taskType", "mom")
      )
      .take(5);

    if (sentToday.length >= 1) {
      throw new Error("Daily limit reached: max 1 Mom task per day");
    }

    const taskId = await ctx.db.insert("tasks", {
      eventId: event._id,
      receiverId: pairing.childId,
      senderId: member._id,
      taskType: "mom",
      dayKey,
      title,
      status: "pending",
      reactions: EMPTY_REACTIONS,
      createdAt: Date.now(),
    });

    await ctx.scheduler.runAfter(0, internal.pushNode.sendPushToMember, {
      memberId: pairing.childId,
      title: "🎅 New Secret Mom Task!",
      body: title,
      url: "/dashboard",
      tag: `task-${taskId}`,
    });

    return taskId;
  },
});

export const sendAnonymousCreditTask = mutation({
  args: {
    sessionToken: v.string(),
    targetMemberId: v.id("members"),
    title: v.string(),
    taskPassword: v.string(),
  },
  returns: v.object({
    taskId: v.id("tasks"),
    creditsRemaining: v.number(),
  }),
  handler: async (ctx, args) => {
    const { member, event } = await requireMemberSession(
      ctx,
      args.sessionToken
    );
    await verifyTaskPassword(member, args.taskPassword);

    if (event.phase !== "drawn") {
      throw new Error("Tasks can only be sent while the event is active");
    }
    if (args.targetMemberId === member._id) {
      throw new Error("You cannot send an anonymous task to yourself");
    }
    if (member.creditsRemaining < 1) {
      throw new Error("No anonymous task credits remaining");
    }

    const target = await ctx.db.get(args.targetMemberId);
    if (!target || target.eventId !== event._id) {
      throw new Error("Target member not found");
    }

    const title = args.title.trim();
    if (!title || title.length > 500) {
      throw new Error("Task must be between 1 and 500 characters");
    }

    const dayKey = todayDayKey();

    // Sender limit: max 1 anonymous credit used per day
    const senderAnonToday = await ctx.db
      .query("tasks")
      .withIndex("by_sender_and_day_and_type", (q) =>
        q
          .eq("senderId", member._id)
          .eq("dayKey", dayKey)
          .eq("taskType", "anonymous")
      )
      .take(5);

    if (senderAnonToday.length >= 1) {
      throw new Error("You can only use 1 anonymous credit per day");
    }

    // Receiver anti-dogpile cap: max 1 anonymous task received per day
    const receiverTasksToday = await ctx.db
      .query("tasks")
      .withIndex("by_receiver_and_day", (q) =>
        q.eq("receiverId", args.targetMemberId).eq("dayKey", dayKey)
      )
      .take(10);

    const hasAnonToday = receiverTasksToday.some(
      (t) => t.taskType === "anonymous"
    );
    if (hasAnonToday) {
      throw new Error(
        "This teammate already has an anonymous task today — pick someone else!"
      );
    }

    const nextCredits = member.creditsRemaining - 1;
    await ctx.db.patch(member._id, { creditsRemaining: nextCredits });

    const taskId = await ctx.db.insert("tasks", {
      eventId: event._id,
      receiverId: args.targetMemberId,
      senderId: member._id,
      taskType: "anonymous",
      dayKey,
      title,
      status: "pending",
      reactions: EMPTY_REACTIONS,
      createdAt: Date.now(),
    });

    await ctx.scheduler.runAfter(0, internal.pushNode.sendPushToMember, {
      memberId: args.targetMemberId,
      title: "🧝 Surprise Elf Task!",
      body: title,
      url: "/dashboard",
      tag: `task-${taskId}`,
    });

    return { taskId, creditsRemaining: nextCredits };
  },
});

export const completeTask = mutation({
  args: {
    sessionToken: v.string(),
    taskId: v.id("tasks"),
    proofStorageId: v.optional(v.id("_storage")),
    proofStorageIds: v.optional(v.array(v.id("_storage"))),
    externalProofUrls: v.optional(v.array(v.string())),
    videoStorageId: v.optional(v.id("_storage")),
    externalVideoUrl: v.optional(v.string()),
    proofNote: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { member } = await requireMemberSession(ctx, args.sessionToken);
    const task = await ctx.db.get(args.taskId);
    if (!task || task.receiverId !== member._id) {
      throw new Error("Task not found or unauthorized");
    }

    const cleanedNote = args.proofNote?.trim() || undefined;
    const rawImageIds =
      args.proofStorageIds && args.proofStorageIds.length > 0
        ? args.proofStorageIds
        : args.proofStorageId
          ? [args.proofStorageId]
          : [];
    const imageIds = rawImageIds.slice(0, 4);
    const externalImages = (args.externalProofUrls ?? [])
      .map((u) => u.trim())
      .filter(Boolean)
      .slice(0, 4);
    const externalVideo = args.externalVideoUrl?.trim() || undefined;
    const hasVideo = Boolean(args.videoStorageId) || Boolean(externalVideo);
    const now = Date.now();
    const videoExpiresAt = hasVideo ? now + ONE_DAY_MS : undefined;

    const postMediaToMoments = async () => {
      const captionText = (
        cleanedNote ? `${task.title} — ${cleanedNote}` : task.title
      ).slice(0, 200);

      for (const imgId of imageIds) {
        await ctx.db.insert("moments", {
          eventId: task.eventId,
          authorId: member._id,
          caption: captionText,
          storageId: imgId,
          mediaType: "image",
          reactions: EMPTY_REACTIONS,
          createdAt: now,
        });
      }

      for (const extUrl of externalImages) {
        await ctx.db.insert("moments", {
          eventId: task.eventId,
          authorId: member._id,
          caption: captionText,
          externalImageUrl: extUrl,
          mediaType: "image",
          reactions: EMPTY_REACTIONS,
          createdAt: now,
        });
      }

      if (args.videoStorageId || externalVideo) {
        await ctx.db.insert("moments", {
          eventId: task.eventId,
          authorId: member._id,
          caption: captionText,
          videoStorageId: args.videoStorageId,
          externalVideoUrl: externalVideo,
          videoExpiresAt,
          mediaType: "video",
          reactions: EMPTY_REACTIONS,
          createdAt: now,
        });
      }
    };

    if (task.taskType === "mom") {
      if (
        imageIds.length === 0 &&
        externalImages.length === 0 &&
        !hasVideo &&
        !cleanedNote
      ) {
        throw new Error(
          "Please attach a proof photo, video, or note before submitting for Mom's review"
        );
      }
      await ctx.db.patch(task._id, {
        status: "in_review",
        proofStorageId: imageIds[0],
        proofStorageIds: imageIds.length > 0 ? imageIds : undefined,
        externalProofUrls:
          externalImages.length > 0 ? externalImages : undefined,
        videoStorageId: args.videoStorageId,
        externalVideoUrl: externalVideo,
        videoExpiresAt,
        proofNote: cleanedNote,
        reviewNote: undefined,
      });
      await postMediaToMoments();
      await ctx.scheduler.runAfter(0, internal.pushNode.sendPushToMember, {
        memberId: task.senderId,
        title: "👀 Proof Submitted for Review!",
        body: `Your Secret Child submitted proof for "${task.title}"`,
        url: "/dashboard",
        tag: `review-${task._id}`,
      });
      return null;
    }

    await ctx.db.patch(task._id, {
      status: "done",
      proofStorageId: imageIds[0],
      proofStorageIds: imageIds.length > 0 ? imageIds : undefined,
      externalProofUrls: externalImages.length > 0 ? externalImages : undefined,
      videoStorageId: args.videoStorageId,
      externalVideoUrl: externalVideo,
      videoExpiresAt,
      proofNote: cleanedNote,
      completedAt: now,
    });
    await postMediaToMoments();

    return null;
  },
});

export const skipElfTask = mutation({
  args: {
    sessionToken: v.string(),
    taskId: v.id("tasks"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { member } = await requireMemberSession(ctx, args.sessionToken);
    const task = await ctx.db.get(args.taskId);
    if (!task || task.receiverId !== member._id) {
      throw new Error("Task not found or unauthorized");
    }
    if (task.taskType !== "anonymous") {
      throw new Error("Only anonymous Elf tasks can be skipped");
    }
    if (task.status !== "pending") {
      throw new Error("Only pending tasks can be skipped");
    }

    await ctx.db.patch(task._id, { status: "skipped" });
    return null;
  },
});

export const reviewChildTask = mutation({
  args: {
    sessionToken: v.string(),
    taskId: v.id("tasks"),
    decision: v.union(v.literal("approve"), v.literal("redo")),
    reviewNote: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { member } = await requireMemberSession(ctx, args.sessionToken);
    const task = await ctx.db.get(args.taskId);
    if (!task || task.senderId !== member._id || task.taskType !== "mom") {
      throw new Error("Task not found or unauthorized");
    }
    if (task.status !== "in_review") {
      throw new Error("This task is not awaiting review");
    }

    if (args.decision === "approve") {
      await ctx.db.patch(task._id, {
        status: "done",
        reviewNote: undefined,
        completedAt: Date.now(),
      });
      await ctx.scheduler.runAfter(0, internal.pushNode.sendPushToMember, {
        memberId: task.receiverId,
        title: "✅ Task Approved!",
        body: `Your Secret Mom approved "${task.title}"`,
        url: "/dashboard",
        tag: `approved-${task._id}`,
      });
      return null;
    }

    const note =
      args.reviewNote?.trim() || "Please try again with clear proof!";
    await ctx.db.patch(task._id, {
      status: "pending",
      reviewNote: note,
    });
    await ctx.scheduler.runAfter(0, internal.pushNode.sendPushToMember, {
      memberId: task.receiverId,
      title: "↩️ Mom Asked for a Redo",
      body: note,
      url: "/dashboard",
      tag: `redo-${task._id}`,
    });
    return null;
  },
});

export const reactToTask = mutation({
  args: {
    sessionToken: v.string(),
    taskId: v.id("tasks"),
    reaction: reactionKeyValidator,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { member, event } = await requireMemberSession(
      ctx,
      args.sessionToken
    );
    const task = await ctx.db.get(args.taskId);
    if (!task || task.eventId !== event._id) {
      throw new Error("Task not found");
    }

    const updated = await toggleReactionVote(
      ctx,
      "task",
      task._id,
      member._id,
      args.reaction,
      task.reactions
    );
    await ctx.db.patch(task._id, { reactions: updated });

    return null;
  },
});

export const getDailyTasksDashboard = query({
  args: {
    sessionToken: v.string(),
    dayKey: v.optional(v.string()),
  },
  returns: v.object({
    dayKey: v.string(),
    memberBadges: v.array(
      v.object({
        memberId: v.id("members"),
        name: v.string(),
        locationIndex: v.number(),
        totalToday: v.number(),
        doneToday: v.number(),
        hasAnonToday: v.boolean(),
      })
    ),
    tasks: v.array(
      v.object({
        _id: v.id("tasks"),
        receiverId: v.id("members"),
        receiverName: v.string(),
        receiverLocationIndex: v.number(),
        taskType: v.union(v.literal("mom"), v.literal("anonymous")),
        title: v.string(),
        status: v.union(
          v.literal("pending"),
          v.literal("in_review"),
          v.literal("done"),
          v.literal("skipped")
        ),
        proofUrl: v.union(v.null(), v.string()),
        proofUrls: v.array(v.string()),
        videoUrl: v.union(v.null(), v.string()),
        proofNote: v.union(v.null(), v.string()),
        reactions: reactionsValidator,
        myReactions: v.array(reactionKeyValidator),
        createdAt: v.number(),
      })
    ),
  }),
  handler: async (ctx, args) => {
    const { member, event } = await requireMemberSession(
      ctx,
      args.sessionToken
    );
    const dayKey = args.dayKey ?? todayDayKey();

    const members = await ctx.db
      .query("members")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .take(200);

    const memberMap = new Map(members.map((m) => [m._id, m]));

    const dayTasks = await ctx.db
      .query("tasks")
      .withIndex("by_event_and_day", (q) =>
        q.eq("eventId", event._id).eq("dayKey", dayKey)
      )
      .order("desc")
      .take(350);

    const counts = new Map<
      string,
      { total: number; done: number; hasAnon: boolean }
    >();
    for (const t of dayTasks) {
      const prev = counts.get(t.receiverId) ?? {
        total: 0,
        done: 0,
        hasAnon: false,
      };
      prev.total++;
      if (t.status === "done") prev.done++;
      if (t.taskType === "anonymous") prev.hasAnon = true;
      counts.set(t.receiverId, prev);
    }

    const memberBadges = members.map((m) => {
      const c = counts.get(m._id) ?? { total: 0, done: 0, hasAnon: false };
      return {
        memberId: m._id,
        name: m.name,
        locationIndex: m.locationIndex,
        totalToday: c.total,
        doneToday: c.done,
        hasAnonToday: c.hasAnon,
      };
    });

    // Zero sender leakage: senderId is NEVER included in the returned objects
    const tasks = await Promise.all(
      dayTasks.map(async (t) => {
        const receiver = memberMap.get(t.receiverId);
        const media = await resolveTaskMedia(ctx, t);
        return {
          _id: t._id,
          receiverId: t.receiverId,
          receiverName: receiver?.name ?? "Teammate",
          receiverLocationIndex: receiver?.locationIndex ?? 0,
          taskType: t.taskType,
          title: t.title,
          status: t.status,
          proofUrl: media.proofUrl,
          proofUrls: media.proofUrls,
          videoUrl: media.videoUrl,
          proofNote: t.proofNote ?? null,
          reactions: normalizeReactions(t.reactions),
          myReactions: await getMyReactionsForTarget(
            ctx,
            "task",
            t._id,
            member._id
          ),
          createdAt: t.createdAt,
        };
      })
    );

    return { dayKey, memberBadges, tasks };
  },
});

export const cleanupExpiredVideos = internalMutation({
  args: {},
  returns: v.object({ deletedCount: v.number() }),
  handler: async (ctx) => {
    const now = Date.now();
    const deletedStorageIds = new Set<string>();

    for await (const task of ctx.db.query("tasks")) {
      if (
        (task.videoStorageId || task.externalVideoUrl) &&
        task.videoExpiresAt &&
        task.videoExpiresAt <= now
      ) {
        if (task.videoStorageId && !deletedStorageIds.has(task.videoStorageId)) {
          deletedStorageIds.add(task.videoStorageId);
          try {
            await ctx.storage.delete(task.videoStorageId);
          } catch {
            // Storage object may already be removed
          }
        }
        await ctx.db.patch(task._id, {
          videoStorageId: undefined,
          externalVideoUrl: undefined,
          videoExpiresAt: undefined,
        });
      }
    }

    for await (const moment of ctx.db.query("moments")) {
      if (
        (moment.videoStorageId || moment.externalVideoUrl) &&
        moment.videoExpiresAt &&
        moment.videoExpiresAt <= now
      ) {
        if (
          moment.videoStorageId &&
          !deletedStorageIds.has(moment.videoStorageId)
        ) {
          deletedStorageIds.add(moment.videoStorageId);
          try {
            await ctx.storage.delete(moment.videoStorageId);
          } catch {
            // Storage object may already be removed
          }
        }
        await ctx.db.patch(moment._id, {
          videoStorageId: undefined,
          externalVideoUrl: undefined,
          videoExpiresAt: undefined,
          deletedAt:
            moment.storageId || moment.externalImageUrl
              ? moment.deletedAt
              : now,
        });
      }
    }

    return { deletedCount: deletedStorageIds.size };
  },
});
