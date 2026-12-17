import { internalMutation, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { requireAdminSession, tryAdminSession } from "./lib/auth";
import {
  cryptoShuffle,
  generateCodename,
  randomPin4,
  randomTokenHex,
  sha256Hex,
  todayDayKey,
} from "./lib/crypto";

export const getAdminOverview = query({
  args: { sessionToken: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      event: v.union(
        v.null(),
        v.object({
          _id: v.id("events"),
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
          drawnAt: v.union(v.null(), v.number()),
          revealUnlocked: v.boolean(),
        })
      ),
      members: v.array(
        v.object({
          _id: v.id("members"),
          name: v.string(),
          locationIndex: v.number(),
          onboarded: v.boolean(),
        })
      ),
      stats: v.object({
        totalMembers: v.number(),
        onboardedCount: v.number(),
        locationCounts: v.array(v.number()),
      }),
    })
  ),
  handler: async (ctx, args) => {
    const session = await tryAdminSession(ctx, args.sessionToken);
    if (!session) return null;

    const event = await ctx.db.query("events").first();
    if (!event) {
      return {
        event: null,
        members: [],
        stats: { totalMembers: 0, onboardedCount: 0, locationCounts: [0, 0, 0] },
      };
    }

    const members = await ctx.db
      .query("members")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .take(200);

    const locationCounts = event.locations.map(() => 0);
    let onboardedCount = 0;
    for (const m of members) {
      if (m.onboarded) onboardedCount++;
      if (m.locationIndex >= 0 && m.locationIndex < locationCounts.length) {
        locationCounts[m.locationIndex]++;
      }
    }

    return {
      event: {
        _id: event._id,
        title: event.title,
        locations: event.locations,
        startDate: event.startDate,
        endDate: event.endDate,
        phase: event.phase,
        drawCompleted: event.drawCompleted,
        drawnAt: event.drawnAt ?? null,
        revealUnlocked: event.revealUnlocked,
      },
      members: members.map((m) => ({
        _id: m._id,
        name: m.name,
        locationIndex: m.locationIndex,
        onboarded: m.onboarded,
      })),
      stats: {
        totalMembers: members.length,
        onboardedCount,
        locationCounts,
      },
    };
  },
});

export const upsertEvent = mutation({
  args: {
    sessionToken: v.string(),
    title: v.string(),
    locations: v.array(v.string()),
    startDate: v.string(),
    endDate: v.string(),
  },
  returns: v.id("events"),
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    if (
      args.locations.length < 1 ||
      args.locations.some((l) => !l.trim())
    ) {
      throw new Error("Please provide at least 1 non-empty office location");
    }
    if (!args.startDate || !args.endDate || args.endDate < args.startDate) {
      throw new Error("End date must be on or after start date");
    }

    const existing = await ctx.db.query("events").first();
    const cleanedLocations = args.locations.map((l) => l.trim());

    if (existing) {
      await ctx.db.patch(existing._id, {
        title: args.title.trim() || "Office Chris Mom / Chris",
        locations: cleanedLocations,
        startDate: args.startDate,
        endDate: args.endDate,
      });
      return existing._id;
    }

    return await ctx.db.insert("events", {
      title: args.title.trim() || "Office Chris Mom / Chris",
      locations: cleanedLocations,
      startDate: args.startDate,
      endDate: args.endDate,
      phase: "setup",
      drawCompleted: false,
      revealUnlocked: false,
    });
  },
});

export const addMember = mutation({
  args: {
    sessionToken: v.string(),
    name: v.string(),
    locationIndex: v.number(),
  },
  returns: v.object({
    memberId: v.id("members"),
    inviteToken: v.string(),
    pin: v.string(),
  }),
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    const event = await ctx.db.query("events").first();
    if (!event) {
      throw new Error("Create the event first before adding members");
    }
    if (event.drawCompleted) {
      throw new Error("Cannot add members after the draw is completed");
    }
    if (
      args.locationIndex < 0 ||
      args.locationIndex >= event.locations.length
    ) {
      throw new Error("Invalid location selection");
    }

    const existing = await ctx.db
      .query("members")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .take(200);

    const trimmedName = args.name.trim();
    if (!trimmedName) {
      throw new Error("Member name is required");
    }
    if (
      existing.some((m) => m.name.toLowerCase() === trimmedName.toLowerCase())
    ) {
      throw new Error("A member with this name already exists");
    }

    const usedCodenames = new Set(existing.map((m) => m.ownCodename));
    const ownCodename = generateCodename(usedCodenames);
    const inviteToken = randomTokenHex(16);
    const inviteTokenHash = await sha256Hex(inviteToken);
    const pin = randomPin4();

    // Placeholder hash until we have member._id to salt it
    const memberId = await ctx.db.insert("members", {
      eventId: event._id,
      name: trimmedName,
      locationIndex: args.locationIndex,
      inviteTokenHash,
      pinHash: "",
      onboarded: false,
      ownCodename,
      creditsRemaining: 3,
      createdAt: Date.now(),
    });

    const saltedPinHash = await sha256Hex(`${memberId}:${pin}`);
    await ctx.db.patch(memberId, { pinHash: saltedPinHash });

    return { memberId, inviteToken, pin };
  },
});

export const resetMemberInvite = mutation({
  args: {
    sessionToken: v.string(),
    memberId: v.id("members"),
  },
  returns: v.object({
    inviteToken: v.string(),
    pin: v.string(),
  }),
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    const member = await ctx.db.get(args.memberId);
    if (!member) {
      throw new Error("Member not found");
    }

    // Invalidate existing sessions for this member
    const oldSessions = await ctx.db
      .query("sessions")
      .withIndex("by_member", (q) => q.eq("memberId", member._id))
      .take(25);
    for (const s of oldSessions) {
      await ctx.db.delete(s._id);
    }

    const inviteToken = randomTokenHex(16);
    const inviteTokenHash = await sha256Hex(inviteToken);
    const pin = randomPin4();
    const saltedPinHash = await sha256Hex(`${member._id}:${pin}`);

    await ctx.db.patch(member._id, {
      inviteTokenHash,
      pinHash: saltedPinHash,
      onboarded: false,
      taskPasswordHash: undefined,
    });

    return { inviteToken, pin };
  },
});

export const deleteMember = mutation({
  args: {
    sessionToken: v.string(),
    memberId: v.id("members"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    const event = await ctx.db.query("events").first();
    if (!event) {
      throw new Error("Event not found");
    }
    if (event.drawCompleted) {
      throw new Error("Cannot remove a member after the draw has already run");
    }

    const member = await ctx.db.get(args.memberId);
    if (!member || member.eventId !== event._id) {
      throw new Error("Member not found");
    }

    for await (const session of ctx.db
      .query("sessions")
      .withIndex("by_member", (q) => q.eq("memberId", member._id))) {
      await ctx.db.delete(session._id);
    }

    for await (const sub of ctx.db
      .query("pushSubscriptions")
      .withIndex("by_member", (q) => q.eq("memberId", member._id))) {
      await ctx.db.delete(sub._id);
    }

    await ctx.db.delete(member._id);
    return null;
  },
});

export const runOneTimeDraw = mutation({
  args: { sessionToken: v.string() },
  returns: v.object({
    drawCompleted: v.boolean(),
    participantCount: v.number(),
  }),
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    const event = await ctx.db.query("events").first();
    if (!event) {
      throw new Error("Event not found");
    }
    if (event.drawCompleted) {
      throw new Error("Draw has already been completed and cannot be re-run");
    }

    const members = await ctx.db
      .query("members")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .take(200);

    if (members.length < 2) {
      throw new Error("Need at least 2 members to run the draw");
    }

    const shuffled = cryptoShuffle(members);
    const usedAliases = new Set(members.map((m) => m.ownCodename));

    for (let i = 0; i < shuffled.length; i++) {
      const mom = shuffled[i];
      const child = shuffled[(i + 1) % shuffled.length];
      // Ensure mom's alias for child never matches child's own screen codename
      const childAliasForMom = generateCodename(usedAliases);
      usedAliases.add(childAliasForMom);

      await ctx.db.insert("pairings", {
        eventId: event._id,
        momId: mom._id,
        childId: child._id,
        hasViewedRealName: false,
        childAliasForMom,
        clues: [],
      });
    }

    await ctx.db.patch(event._id, {
      drawCompleted: true,
      drawnAt: Date.now(),
      phase: "drawn",
    });

    await ctx.scheduler.runAfter(0, internal.pushNode.sendPushToEvent, {
      eventId: event._id,
      title: "🎁 The Christmas Draw Is Live!",
      body: "Open the app to unwrap your Secret Child.",
      url: "/dashboard",
      tag: `draw-${event._id}`,
    });

    // Zero-knowledge guarantee: return only aggregate confirmation
    return {
      drawCompleted: true,
      participantCount: members.length,
    };
  },
});

export const unlockReveal = mutation({
  args: {
    sessionToken: v.string(),
    forcePartyDay: v.optional(v.boolean()),
  },
  returns: v.object({ revealUnlocked: v.boolean() }),
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    const event = await ctx.db.query("events").first();
    if (!event) throw new Error("Event not found");
    if (!event.drawCompleted) {
      throw new Error("Cannot end event before the draw is completed");
    }

    const today = todayDayKey();
    if (today < event.endDate && !args.forcePartyDay) {
      throw new Error(
        `Reveal is locked until Event End Date (${event.endDate}). Pass forcePartyDay to override.`
      );
    }

    await ctx.db.patch(event._id, {
      phase: "ended",
      revealUnlocked: true,
    });

    await ctx.scheduler.runAfter(0, internal.pushNode.sendPushToEvent, {
      eventId: event._id,
      title: "🎉 Reveal Day Is Open!",
      body: "Find out who your Secret Chris Mom was!",
      url: "/dashboard",
      tag: `reveal-${event._id}`,
    });

    return { revealUnlocked: true };
  },
});

export const deleteEvent = mutation({
  args: { sessionToken: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    const event = await ctx.db.query("events").first();
    if (!event) return null;

    const preservedMomentStorageIds = new Set<string>();
    for await (const moment of ctx.db
      .query("moments")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))) {
      if (moment.storageId) {
        preservedMomentStorageIds.add(moment.storageId);
      }
      if (moment.videoStorageId) {
        try {
          await ctx.storage.delete(moment.videoStorageId);
        } catch {
          // ignore
        }
      }
      for await (const rv of ctx.db
        .query("reactionVotes")
        .withIndex("by_target_member", (q) =>
          q.eq("targetType", "moment").eq("targetId", moment._id)
        )) {
        await ctx.db.delete(rv._id);
      }
      if (!moment.deletedAt) {
        await ctx.db.patch(moment._id, {
          deletedAt: Date.now(),
          videoStorageId: undefined,
          videoExpiresAt: undefined,
        });
      }
    }

    for await (const member of ctx.db
      .query("members")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))) {
      for await (const task of ctx.db
        .query("tasks")
        .withIndex("by_receiver", (q) => q.eq("receiverId", member._id))) {
        for await (const rv of ctx.db
          .query("reactionVotes")
          .withIndex("by_target_member", (q) =>
            q.eq("targetType", "task").eq("targetId", task._id)
          )) {
          await ctx.db.delete(rv._id);
        }
        const taskImageIds =
          task.proofStorageIds && task.proofStorageIds.length > 0
            ? task.proofStorageIds
            : task.proofStorageId
              ? [task.proofStorageId]
              : [];
        for (const imgId of taskImageIds) {
          if (!preservedMomentStorageIds.has(imgId)) {
            await ctx.storage.delete(imgId);
          }
        }
        if (task.videoStorageId) {
          try {
            await ctx.storage.delete(task.videoStorageId);
          } catch {
            // ignore
          }
        }
        await ctx.db.delete(task._id);
      }

      for await (const session of ctx.db
        .query("sessions")
        .withIndex("by_member", (q) => q.eq("memberId", member._id))) {
        await ctx.db.delete(session._id);
      }

      await ctx.db.delete(member._id);
    }

    for await (const pairing of ctx.db
      .query("pairings")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))) {
      await ctx.db.delete(pairing._id);
    }

    for await (const sub of ctx.db
      .query("pushSubscriptions")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))) {
      await ctx.db.delete(sub._id);
    }

    await ctx.db.delete(event._id);
    return null;
  },
});

export const capElfCreditsToThree = internalMutation({
  args: {},
  returns: v.object({ updatedCount: v.number() }),
  handler: async (ctx) => {
    let updatedCount = 0;
    for await (const member of ctx.db.query("members")) {
      const sentAnon = await ctx.db
        .query("tasks")
        .withIndex("by_sender_and_type", (q) =>
          q.eq("senderId", member._id).eq("taskType", "anonymous")
        )
        .take(10);
      const targetCredits = Math.max(0, 3 - sentAnon.length);
      if (member.creditsRemaining > 3 || member.creditsRemaining !== targetCredits) {
        await ctx.db.patch(member._id, { creditsRemaining: targetCredits });
        updatedCount += 1;
      }
    }
    return { updatedCount };
  },
});
