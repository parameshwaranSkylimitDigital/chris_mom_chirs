import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireMemberSession } from "./lib/auth";

export const submitGuess = mutation({
  args: {
    sessionToken: v.string(),
    guessedMomId: v.id("members"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { member, event } = await requireMemberSession(
      ctx,
      args.sessionToken
    );

    if (event.phase !== "ended") {
      throw new Error("Guess Who opens when the event ends");
    }
    if (args.guessedMomId === member._id) {
      throw new Error("You cannot guess yourself");
    }

    const target = await ctx.db.get(args.guessedMomId);
    if (!target || target.eventId !== event._id) {
      throw new Error("Invalid member selection");
    }

    await ctx.db.patch(member._id, { guessedMomId: args.guessedMomId });
    return null;
  },
});

export const getGuessCandidates = query({
  args: { sessionToken: v.string() },
  returns: v.array(
    v.object({
      _id: v.id("members"),
      name: v.string(),
      locationIndex: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const { member, event } = await requireMemberSession(
      ctx,
      args.sessionToken
    );

    const members = await ctx.db
      .query("members")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .take(200);

    return members
      .filter((m) => m._id !== member._id)
      .map((m) => ({
        _id: m._id,
        name: m.name,
        locationIndex: m.locationIndex,
      }));
  },
});

export const getRevealBoard = query({
  args: { sessionToken: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      pairings: v.array(
        v.object({
          momName: v.string(),
          momLocationIndex: v.number(),
          childName: v.string(),
          childLocationIndex: v.number(),
          guessedMomName: v.union(v.null(), v.string()),
          guessedRight: v.boolean(),
        })
      ),
      awards: v.object({
        mostTasksCompleted: v.union(
          v.null(),
          v.object({ memberName: v.string(), count: v.number() })
        ),
        bestPhotoProof: v.union(
          v.null(),
          v.object({
            memberName: v.string(),
            taskTitle: v.string(),
            proofUrl: v.string(),
            reactionCount: v.number(),
          })
        ),
        sharpestDetectives: v.array(v.string()),
      }),
      memoryReel: v.array(
        v.object({
          imageUrl: v.string(),
          caption: v.string(),
          authorName: v.string(),
          source: v.union(v.literal("moment"), v.literal("task")),
        })
      ),
    })
  ),
  handler: async (ctx, args) => {
    const { event } = await requireMemberSession(ctx, args.sessionToken);

    // Strictly locked until event ends AND reveal is unlocked
    if (event.phase !== "ended" || !event.revealUnlocked) {
      return null;
    }

    const members = await ctx.db
      .query("members")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .take(200);
    const memberMap = new Map(members.map((m) => [m._id, m]));

    const pairingsRaw = await ctx.db
      .query("pairings")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .take(200);

    const sharpestDetectives: string[] = [];
    const pairings = pairingsRaw.map((p) => {
      const mom = memberMap.get(p.momId);
      const child = memberMap.get(p.childId);
      const guessedMom = child?.guessedMomId
        ? memberMap.get(child.guessedMomId)
        : undefined;
      const guessedRight = Boolean(
        child?.guessedMomId && child.guessedMomId === p.momId
      );
      if (guessedRight && child) {
        sharpestDetectives.push(child.name);
      }
      return {
        momName: mom?.name ?? "Unknown",
        momLocationIndex: mom?.locationIndex ?? 0,
        childName: child?.name ?? "Unknown",
        childLocationIndex: child?.locationIndex ?? 0,
        guessedMomName: guessedMom?.name ?? null,
        guessedRight,
      };
    });

    // Compute Most Tasks Completed & Best Photo Proof across recent tasks
    const allTasks = await ctx.db
      .query("tasks")
      .withIndex("by_event_and_day", (q) => q.eq("eventId", event._id))
      .take(1500);

    const completedCounts = new Map<string, number>();
    let bestTask: {
      memberName: string;
      taskTitle: string;
      proofStorageId: (typeof allTasks)[number]["proofStorageId"];
      reactionCount: number;
    } | null = null;

    const memoryReel: Array<{
      imageUrl: string;
      caption: string;
      authorName: string;
      source: "moment" | "task";
    }> = [];

    for (const t of allTasks) {
      if (t.status === "done") {
        completedCounts.set(
          t.receiverId,
          (completedCounts.get(t.receiverId) ?? 0) + 1
        );
      }
      if (t.proofStorageId) {
        const totalReactions =
          t.reactions.tree +
          t.reactions.santa +
          t.reactions.gift +
          t.reactions.laugh +
          t.reactions.heart;
        const receiver = memberMap.get(t.receiverId);
        if (!bestTask || totalReactions > bestTask.reactionCount) {
          bestTask = {
            memberName: receiver?.name ?? "Teammate",
            taskTitle: t.title,
            proofStorageId: t.proofStorageId,
            reactionCount: totalReactions,
          };
        }
        const url = await ctx.storage.getUrl(t.proofStorageId);
        if (url) {
          memoryReel.push({
            imageUrl: url,
            caption: t.proofNote || t.title,
            authorName: receiver?.name ?? "Teammate",
            source: "task",
          });
        }
      }
    }

    let mostTasksCompleted: { memberName: string; count: number } | null = null;
    for (const [memberId, count] of completedCounts.entries()) {
      if (!mostTasksCompleted || count > mostTasksCompleted.count) {
        const m = memberMap.get(memberId as (typeof members)[number]["_id"]);
        mostTasksCompleted = {
          memberName: m?.name ?? "Teammate",
          count,
        };
      }
    }

    let bestPhotoProof: {
      memberName: string;
      taskTitle: string;
      proofUrl: string;
      reactionCount: number;
    } | null = null;
    if (bestTask?.proofStorageId) {
      const url = await ctx.storage.getUrl(bestTask.proofStorageId);
      if (url) {
        bestPhotoProof = {
          memberName: bestTask.memberName,
          taskTitle: bestTask.taskTitle,
          proofUrl: url,
          reactionCount: bestTask.reactionCount,
        };
      }
    }

    const moments = await ctx.db
      .query("moments")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .order("desc")
      .take(40);

    for (const mom of moments) {
      if (mom.deletedAt) continue;
      const url = mom.externalImageUrl
        ? mom.externalImageUrl
        : mom.storageId
          ? await ctx.storage.getUrl(mom.storageId)
          : null;
      if (url) {
        const author = memberMap.get(mom.authorId);
        memoryReel.push({
          imageUrl: url,
          caption: mom.caption,
          authorName: author?.name ?? "Teammate",
          source: "moment",
        });
      }
    }

    return {
      pairings,
      awards: {
        mostTasksCompleted,
        bestPhotoProof,
        sharpestDetectives,
      },
      memoryReel,
    };
  },
});
