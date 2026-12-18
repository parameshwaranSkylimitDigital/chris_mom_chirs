import {
  internalMutation,
  mutation,
  query,
  type MutationCtx,
} from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { v } from "convex/values";
import { requireAdminSession } from "./lib/auth";
import { requireMemberSession } from "./lib/auth";

export const MAX_JAR_SUBMISSIONS = 3;
export const MAX_JAR_PICKS = 2;

const jarStatusValidator = v.union(
  v.literal("idle"),
  v.literal("open"),
  v.literal("picking"),
  v.literal("closed")
);

function randomIndex(length: number): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % length;
}

async function transitionJarToPicking(
  ctx: MutationCtx,
  event: Doc<"events">
): Promise<void> {
  if (event.jarStatus !== "open") return;
  await ctx.db.patch(event._id, {
    jarStatus: "picking",
    jarClosesAt: undefined,
  });
  await ctx.scheduler.runAfter(0, internal.pushNode.sendPushToEvent, {
    eventId: event._id,
    title: "🎁 Time to Shake Santa's Jar!",
    body: "Santa's Dare Jar is closed! Tap to pull your 2 surprise Christmas dares!",
    url: "/dashboard",
    tag: `jar-picking-${event.jarRound ?? 1}`,
  });
}

export const getAdminJarStatus = query({
  args: { sessionToken: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      jarStatus: jarStatusValidator,
      jarOpenedAt: v.union(v.number(), v.null()),
      jarClosesAt: v.union(v.number(), v.null()),
      totalSlips: v.number(),
      pickedSlips: v.number(),
      remainingSlips: v.number(),
      contributorsCount: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);
    const event = await ctx.db.query("events").first();
    if (!event) return null;

    const slips = await ctx.db
      .query("jarTasks")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .take(500);

    const contributors = new Set<string>();
    let pickedSlips = 0;
    for (const s of slips) {
      contributors.add(s.authorId);
      if (s.pickedByMemberId) pickedSlips += 1;
    }

    return {
      jarStatus: event.jarStatus ?? "idle",
      jarOpenedAt: event.jarOpenedAt ?? null,
      jarClosesAt: event.jarClosesAt ?? null,
      totalSlips: slips.length,
      pickedSlips,
      remainingSlips: slips.length - pickedSlips,
      contributorsCount: contributors.size,
    };
  },
});

export const adminOpenJar = mutation({
  args: {
    sessionToken: v.string(),
    durationMinutes: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);
    const event = await ctx.db.query("events").first();
    if (!event) {
      throw new Error("No event found");
    }
    if (event.phase === "setup") {
      throw new Error("Run the draw before opening the Task Jar");
    }

    const now = Date.now();
    const mins =
      args.durationMinutes !== undefined && args.durationMinutes > 0
        ? Math.min(Math.round(args.durationMinutes), 180)
        : undefined;
    const jarClosesAt = mins ? now + mins * 60_000 : undefined;
    const nextRound = (event.jarRound ?? 0) + 1;

    await ctx.db.patch(event._id, {
      jarStatus: "open",
      jarOpenedAt: now,
      jarClosesAt,
      jarRound: nextRound,
    });

    if (mins) {
      await ctx.scheduler.runAfter(mins * 60_000, internal.jar.autoCloseJar, {
        eventId: event._id,
        expectedRound: nextRound,
      });
    }

    await ctx.scheduler.runAfter(0, internal.pushNode.sendPushToEvent, {
      eventId: event._id,
      title: "🎅 Santa's Dare Jar is Open!",
      body: mins
        ? `Toss up to 3 funny Christmas dares into Santa's jar within ${mins} mins!`
        : "Toss up to 3 funny Christmas dares into Santa's jar before it closes!",
      url: "/dashboard",
      tag: `jar-open-${nextRound}`,
    });

    return null;
  },
});

export const adminCloseJar = mutation({
  args: { sessionToken: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);
    const event = await ctx.db.query("events").first();
    if (!event) {
      throw new Error("No event found");
    }
    if (event.jarStatus !== "open") {
      throw new Error("Task Jar is not currently open");
    }
    await transitionJarToPicking(ctx, event);
    return null;
  },
});

export const adminEndJar = mutation({
  args: { sessionToken: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);
    const event = await ctx.db.query("events").first();
    if (!event) {
      throw new Error("No event found");
    }
    await ctx.db.patch(event._id, {
      jarStatus: "closed",
      jarClosesAt: undefined,
    });
    return null;
  },
});

export const autoCloseJar = internalMutation({
  args: {
    eventId: v.id("events"),
    expectedRound: v.number(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId);
    if (
      !event ||
      event.jarStatus !== "open" ||
      event.jarRound !== args.expectedRound
    ) {
      return null;
    }
    await transitionJarToPicking(ctx, event);
    return null;
  },
});

export const getMemberJarState = query({
  args: { sessionToken: v.string() },
  returns: v.object({
    jarStatus: jarStatusValidator,
    jarClosesAt: v.union(v.number(), v.null()),
    totalSlipsInJar: v.number(),
    unclaimedSlipsInJar: v.number(),
    maxSubmissions: v.number(),
    maxPicks: v.number(),
    mySubmittedTasks: v.array(
      v.object({
        _id: v.id("jarTasks"),
        title: v.string(),
        createdAt: v.number(),
      })
    ),
    myPickedTasks: v.array(
      v.object({
        _id: v.id("jarTasks"),
        title: v.string(),
        pickedAt: v.number(),
        completedAt: v.union(v.number(), v.null()),
      })
    ),
    everyonePicks: v.array(
      v.object({
        memberId: v.id("members"),
        memberName: v.string(),
        locationIndex: v.number(),
        tasks: v.array(
          v.object({
            _id: v.id("jarTasks"),
            title: v.string(),
            completedAt: v.union(v.number(), v.null()),
          })
        ),
      })
    ),
  }),
  handler: async (ctx, args) => {
    const { member, event } = await requireMemberSession(
      ctx,
      args.sessionToken
    );

    const allSlips = await ctx.db
      .query("jarTasks")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .take(500);

    const mySubmittedTasks: Array<{
      _id: Id<"jarTasks">;
      title: string;
      createdAt: number;
    }> = [];
    const myPickedTasks: Array<{
      _id: Id<"jarTasks">;
      title: string;
      pickedAt: number;
      completedAt: number | null;
    }> = [];
    let unclaimedSlipsInJar = 0;

    for (const s of allSlips) {
      if (!s.pickedByMemberId) {
        unclaimedSlipsInJar += 1;
      }
      if (s.authorId === member._id) {
        mySubmittedTasks.push({
          _id: s._id,
          title: s.title,
          createdAt: s.createdAt,
        });
      }
      if (s.pickedByMemberId === member._id) {
        myPickedTasks.push({
          _id: s._id,
          title: s.title,
          pickedAt: s.pickedAt ?? s.createdAt,
          completedAt: s.completedAt ?? null,
        });
      }
    }

    mySubmittedTasks.sort((a, b) => a.createdAt - b.createdAt);
    myPickedTasks.sort((a, b) => a.pickedAt - b.pickedAt);

    const jarStatus = event.jarStatus ?? "idle";
    const everyonePicks: Array<{
      memberId: Id<"members">;
      memberName: string;
      locationIndex: number;
      tasks: Array<{
        _id: Id<"jarTasks">;
        title: string;
        completedAt: number | null;
      }>;
    }> = [];

    if (jarStatus === "picking" || jarStatus === "closed") {
      const members = await ctx.db
        .query("members")
        .withIndex("by_event", (q) => q.eq("eventId", event._id))
        .take(100);
      const memberMap = new Map(members.map((m) => [m._id, m]));
      const grouped = new Map<
        Id<"members">,
        Array<{
          _id: Id<"jarTasks">;
          title: string;
          pickedAt: number;
          completedAt: number | null;
        }>
      >();

      for (const s of allSlips) {
        if (!s.pickedByMemberId) continue;
        const list = grouped.get(s.pickedByMemberId) ?? [];
        list.push({
          _id: s._id,
          title: s.title,
          pickedAt: s.pickedAt ?? s.createdAt,
          completedAt: s.completedAt ?? null,
        });
        grouped.set(s.pickedByMemberId, list);
      }

      for (const [mId, list] of grouped.entries()) {
        const m = memberMap.get(mId);
        if (!m) continue;
        list.sort((a, b) => a.pickedAt - b.pickedAt);
        everyonePicks.push({
          memberId: m._id,
          memberName: m.name,
          locationIndex: m.locationIndex,
          tasks: list.map((t) => ({
            _id: t._id,
            title: t.title,
            completedAt: t.completedAt,
          })),
        });
      }
      everyonePicks.sort((a, b) => a.memberName.localeCompare(b.memberName));
    }

    return {
      jarStatus,
      jarClosesAt: event.jarClosesAt ?? null,
      totalSlipsInJar: allSlips.length,
      unclaimedSlipsInJar,
      maxSubmissions: MAX_JAR_SUBMISSIONS,
      maxPicks: MAX_JAR_PICKS,
      mySubmittedTasks,
      myPickedTasks,
      everyonePicks,
    };
  },
});

export const addJarTask = mutation({
  args: {
    sessionToken: v.string(),
    title: v.string(),
  },
  returns: v.id("jarTasks"),
  handler: async (ctx, args) => {
    const { member, event } = await requireMemberSession(
      ctx,
      args.sessionToken
    );

    if (event.jarStatus !== "open") {
      throw new Error("The Task Jar is not open for adding tasks right now");
    }

    const title = args.title.trim();
    if (!title || title.length > 300) {
      throw new Error("Task must be between 1 and 300 characters");
    }

    const mine = await ctx.db
      .query("jarTasks")
      .withIndex("by_event_and_author", (q) =>
        q.eq("eventId", event._id).eq("authorId", member._id)
      )
      .take(10);

    if (mine.length >= MAX_JAR_SUBMISSIONS) {
      throw new Error(
        `You can only drop up to ${MAX_JAR_SUBMISSIONS} tasks into the jar`
      );
    }

    return await ctx.db.insert("jarTasks", {
      eventId: event._id,
      authorId: member._id,
      title,
      createdAt: Date.now(),
    });
  },
});

export const pickFromJar = mutation({
  args: { sessionToken: v.string() },
  returns: v.object({
    _id: v.id("jarTasks"),
    title: v.string(),
  }),
  handler: async (ctx, args) => {
    const { member, event } = await requireMemberSession(
      ctx,
      args.sessionToken
    );

    if (event.jarStatus !== "picking") {
      throw new Error(
        event.jarStatus === "open"
          ? "Wait until Admin closes the jar to start picking!"
          : "Task Jar picking is not active right now"
      );
    }

    const alreadyPicked = await ctx.db
      .query("jarTasks")
      .withIndex("by_event_and_picker", (q) =>
        q.eq("eventId", event._id).eq("pickedByMemberId", member._id)
      )
      .take(5);

    if (alreadyPicked.length >= MAX_JAR_PICKS) {
      throw new Error(
        `You already picked your ${MAX_JAR_PICKS} tasks from the jar!`
      );
    }

    const allSlips = await ctx.db
      .query("jarTasks")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .take(500);

    const unclaimed = allSlips.filter((s) => !s.pickedByMemberId);
    if (unclaimed.length === 0) {
      throw new Error("The jar is empty! No tasks left to pick.");
    }

    // Prefer tasks written by other players; fall back to own only if nothing else remains
    const fromOthers = unclaimed.filter((s) => s.authorId !== member._id);
    const pool = fromOthers.length > 0 ? fromOthers : unclaimed;
    const chosen = pool[randomIndex(pool.length)];

    await ctx.db.patch(chosen._id, {
      pickedByMemberId: member._id,
      pickedAt: Date.now(),
    });

    return {
      _id: chosen._id,
      title: chosen.title,
    };
  },
});

export const toggleJarTaskDone = mutation({
  args: {
    sessionToken: v.string(),
    jarTaskId: v.id("jarTasks"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { member } = await requireMemberSession(ctx, args.sessionToken);
    const task = await ctx.db.get(args.jarTaskId);
    if (!task || task.pickedByMemberId !== member._id) {
      throw new Error("Task not found or unauthorized");
    }

    await ctx.db.patch(task._id, {
      completedAt: task.completedAt ? undefined : Date.now(),
    });
    return null;
  },
});
