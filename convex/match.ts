import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireMemberSession, tryMemberSession } from "./lib/auth";
import { todayDayKey } from "./lib/crypto";
import {
  getMyReactionsForTarget,
  normalizeReactions,
} from "./lib/reactions";

const reactionsValidator = v.object({
  tree: v.number(),
  santa: v.number(),
  gift: v.number(),
  laugh: v.number(),
  heart: v.number(),
  fire: v.number(),
});

export const getMyDashboard = query({
  args: { sessionToken: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      me: v.object({
        _id: v.id("members"),
        name: v.string(),
        locationIndex: v.number(),
        ownCodename: v.string(),
        creditsRemaining: v.number(),
        guessedMomId: v.union(v.null(), v.id("members")),
      }),
      event: v.object({
        title: v.string(),
        locations: v.array(v.string()),
        startDate: v.string(),
        endDate: v.string(),
        phase: v.union(
          v.literal("setup"),
          v.literal("drawn"),
          v.literal("ended")
        ),
        drawCompleted: v.boolean(),
        revealUnlocked: v.boolean(),
      }),
      lobby: v.object({
        totalMembers: v.number(),
        onboardedCount: v.number(),
      }),
      myMatch: v.union(
        v.null(),
        v.object({
          status: v.literal("ready_to_unwrap"),
        }),
        v.object({
          status: v.literal("codename_only"),
          childAliasForMom: v.string(),
          momTasksSentToday: v.number(),
          maxMomTasksPerDay: v.number(),
          anonCreditUsedToday: v.boolean(),
        })
      ),
      myChildTasks: v.array(
        v.object({
          _id: v.id("tasks"),
          dayKey: v.string(),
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
          reviewNote: v.union(v.null(), v.string()),
        })
      ),
      myIncomingTasks: v.array(
        v.object({
          _id: v.id("tasks"),
          taskType: v.union(v.literal("mom"), v.literal("anonymous")),
          dayKey: v.string(),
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
          reviewNote: v.union(v.null(), v.string()),
          reactions: reactionsValidator,
          myReactions: v.array(
            v.union(
              v.literal("tree"),
              v.literal("santa"),
              v.literal("gift"),
              v.literal("laugh"),
              v.literal("heart"),
              v.literal("fire")
            )
          ),
          createdAt: v.number(),
        })
      ),
    })
  ),
  handler: async (ctx, args) => {
    const auth = await tryMemberSession(ctx, args.sessionToken);
    if (!auth) return null;
    const { member, event } = auth;

    const allMembers = await ctx.db
      .query("members")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .take(200);

    const onboardedCount = allMembers.filter((m) => m.onboarded).length;
    const dayKey = todayDayKey();

    let myMatch:
      | null
      | { status: "ready_to_unwrap" }
      | {
          status: "codename_only";
          childAliasForMom: string;
          momTasksSentToday: number;
          maxMomTasksPerDay: number;
          anonCreditUsedToday: boolean;
        } = null;

    if (event.drawCompleted) {
      const pairingAsMom = await ctx.db
        .query("pairings")
        .withIndex("by_mom", (q) => q.eq("momId", member._id))
        .unique();

      if (pairingAsMom) {
        if (!pairingAsMom.hasViewedRealName) {
          // Real name is NEVER returned by this query; only via one-time unwrapMyMatch
          myMatch = { status: "ready_to_unwrap" };
        } else {
          const momTasksToday = await ctx.db
            .query("tasks")
            .withIndex("by_sender_and_day_and_type", (q) =>
              q
                .eq("senderId", member._id)
                .eq("dayKey", dayKey)
                .eq("taskType", "mom")
            )
            .take(5);

          const anonTasksToday = await ctx.db
            .query("tasks")
            .withIndex("by_sender_and_day_and_type", (q) =>
              q
                .eq("senderId", member._id)
                .eq("dayKey", dayKey)
                .eq("taskType", "anonymous")
            )
            .take(5);

          myMatch = {
            status: "codename_only",
            childAliasForMom: pairingAsMom.childAliasForMom,
            momTasksSentToday: momTasksToday.length,
            maxMomTasksPerDay: 1,
            anonCreditUsedToday: anonTasksToday.length >= 1,
          };
        }
      }
    }

    const myChildTasksRaw =
      myMatch?.status === "codename_only"
        ? await ctx.db
            .query("tasks")
            .withIndex("by_sender_and_type", (q) =>
              q.eq("senderId", member._id).eq("taskType", "mom")
            )
            .order("desc")
            .take(50)
        : [];

    const resolveMedia = async (t: (typeof incomingTasksRaw)[number]) => {
      const imageIds =
        t.proofStorageIds && t.proofStorageIds.length > 0
          ? t.proofStorageIds
          : t.proofStorageId
            ? [t.proofStorageId]
            : [];
      const urls = await Promise.all(
        imageIds.map((id) => ctx.storage.getUrl(id))
      );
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
    };

    const myChildTasks = await Promise.all(
      myChildTasksRaw.map(async (t) => {
        const media = await resolveMedia(t);
        return {
          _id: t._id,
          dayKey: t.dayKey,
          title: t.title,
          status: t.status,
          proofUrl: media.proofUrl,
          proofUrls: media.proofUrls,
          videoUrl: media.videoUrl,
          proofNote: t.proofNote ?? null,
          reviewNote: t.reviewNote ?? null,
        };
      })
    );

    const incomingTasksRaw = await ctx.db
      .query("tasks")
      .withIndex("by_receiver", (q) => q.eq("receiverId", member._id))
      .order("desc")
      .take(50);

    const myIncomingTasks = await Promise.all(
      incomingTasksRaw.map(async (t) => {
        const media = await resolveMedia(t);
        return {
          _id: t._id,
          taskType: t.taskType,
          dayKey: t.dayKey,
          title: t.title,
          status: t.status,
          proofUrl: media.proofUrl,
          proofUrls: media.proofUrls,
          videoUrl: media.videoUrl,
          proofNote: t.proofNote ?? null,
          reviewNote: t.reviewNote ?? null,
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

    return {
      me: {
        _id: member._id,
        name: member.name,
        locationIndex: member.locationIndex,
        ownCodename: member.ownCodename,
        creditsRemaining: member.creditsRemaining,
        guessedMomId: member.guessedMomId ?? null,
      },
      event: {
        title: event.title,
        locations: event.locations,
        startDate: event.startDate,
        endDate: event.endDate,
        phase: event.phase,
        drawCompleted: event.drawCompleted,
        revealUnlocked: event.revealUnlocked,
      },
      lobby: {
        totalMembers: allMembers.length,
        onboardedCount,
      },
      myMatch,
      myChildTasks,
      myIncomingTasks,
    };
  },
});

export const unwrapMyMatch = mutation({
  args: { sessionToken: v.string() },
  returns: v.object({
    childRealName: v.string(),
    childLocationName: v.string(),
    childAliasForMom: v.string(),
  }),
  handler: async (ctx, args) => {
    const { member, event } = await requireMemberSession(
      ctx,
      args.sessionToken
    );

    if (!event.drawCompleted) {
      throw new Error("The draw has not happened yet");
    }

    const pairing = await ctx.db
      .query("pairings")
      .withIndex("by_mom", (q) => q.eq("momId", member._id))
      .unique();

    if (!pairing) {
      throw new Error("Pairing not found");
    }
    if (pairing.hasViewedRealName) {
      throw new Error(
        "Real name was already revealed once and is now hidden for privacy"
      );
    }

    const child = await ctx.db.get(pairing.childId);
    if (!child) {
      throw new Error("Assigned child not found");
    }

    // Permanently lock out future real-name queries
    await ctx.db.patch(pairing._id, { hasViewedRealName: true });

    return {
      childRealName: child.name,
      childLocationName: event.locations[child.locationIndex] ?? "Office",
      childAliasForMom: pairing.childAliasForMom,
    };
  },
});
