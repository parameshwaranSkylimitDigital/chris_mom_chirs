import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const reactionsValidator = v.object({
  tree: v.number(),
  santa: v.number(),
  gift: v.number(),
  laugh: v.number(),
  heart: v.number(),
  fire: v.optional(v.number()),
});

export default defineSchema({
  events: defineTable({
    title: v.string(),
    locations: v.array(v.string()),
    startDate: v.string(),
    endDate: v.string(),
    phase: v.union(v.literal("setup"), v.literal("drawn"), v.literal("ended")),
    drawCompleted: v.boolean(),
    drawnAt: v.optional(v.number()),
    revealUnlocked: v.boolean(),
    jarStatus: v.optional(
      v.union(
        v.literal("idle"),
        v.literal("open"),
        v.literal("picking"),
        v.literal("closed")
      )
    ),
    jarOpenedAt: v.optional(v.number()),
    jarClosesAt: v.optional(v.number()),
    jarRound: v.optional(v.number()),
  }),

  members: defineTable({
    eventId: v.id("events"),
    name: v.string(),
    locationIndex: v.number(),
    inviteTokenHash: v.string(),
    pinHash: v.string(),
    taskPasswordHash: v.optional(v.string()),
    onboarded: v.boolean(),
    ownCodename: v.string(),
    creditsRemaining: v.number(),
    guessedMomId: v.optional(v.id("members")),
    createdAt: v.number(),
  })
    .index("by_event", ["eventId"])
    .index("by_invite_token_hash", ["inviteTokenHash"])
    .index("by_event_and_name", ["eventId", "name"]),

  sessions: defineTable({
    tokenHash: v.string(),
    role: v.union(v.literal("admin"), v.literal("member")),
    memberId: v.optional(v.id("members")),
    eventId: v.optional(v.id("events")),
    createdAt: v.number(),
    expiresAt: v.number(),
  })
    .index("by_token_hash", ["tokenHash"])
    .index("by_member", ["memberId"]),

  pairings: defineTable({
    eventId: v.id("events"),
    momId: v.id("members"),
    childId: v.id("members"),
    hasViewedRealName: v.boolean(),
    childAliasForMom: v.string(),
    clues: v.optional(v.array(v.string())),
  })
    .index("by_event", ["eventId"])
    .index("by_mom", ["momId"])
    .index("by_child", ["childId"]),

  tasks: defineTable({
    eventId: v.id("events"),
    receiverId: v.id("members"),
    senderId: v.id("members"),
    taskType: v.union(v.literal("mom"), v.literal("anonymous")),
    dayKey: v.string(),
    title: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("in_review"),
      v.literal("done"),
      v.literal("skipped")
    ),
    proofStorageId: v.optional(v.id("_storage")),
    proofStorageIds: v.optional(v.array(v.id("_storage"))),
    externalProofUrls: v.optional(v.array(v.string())),
    videoStorageId: v.optional(v.id("_storage")),
    externalVideoUrl: v.optional(v.string()),
    videoExpiresAt: v.optional(v.number()),
    proofNote: v.optional(v.string()),
    reviewNote: v.optional(v.string()),
    reactions: reactionsValidator,
    createdAt: v.number(),
    completedAt: v.optional(v.number()),
  })
    .index("by_event_and_day", ["eventId", "dayKey"])
    .index("by_receiver_and_day", ["receiverId", "dayKey"])
    .index("by_sender_and_day_and_type", ["senderId", "dayKey", "taskType"])
    .index("by_sender_and_type", ["senderId", "taskType"])
    .index("by_receiver", ["receiverId"]),

  moments: defineTable({
    eventId: v.id("events"),
    authorId: v.id("members"),
    caption: v.string(),
    storageId: v.optional(v.id("_storage")),
    externalImageUrl: v.optional(v.string()),
    videoStorageId: v.optional(v.id("_storage")),
    externalVideoUrl: v.optional(v.string()),
    videoExpiresAt: v.optional(v.number()),
    mediaType: v.optional(v.union(v.literal("image"), v.literal("video"))),
    reactions: reactionsValidator,
    createdAt: v.number(),
    deletedAt: v.optional(v.number()),
  }).index("by_event", ["eventId"]),

  reactionVotes: defineTable({
    targetType: v.union(v.literal("task"), v.literal("moment")),
    targetId: v.string(),
    memberId: v.id("members"),
    reaction: v.union(
      v.literal("tree"),
      v.literal("santa"),
      v.literal("gift"),
      v.literal("laugh"),
      v.literal("heart"),
      v.literal("fire")
    ),
  })
    .index("by_target_member", ["targetType", "targetId", "memberId"])
    .index("by_target_member_reaction", [
      "targetType",
      "targetId",
      "memberId",
      "reaction",
    ]),

  pushSubscriptions: defineTable({
    eventId: v.id("events"),
    memberId: v.id("members"),
    endpoint: v.string(),
    p256dh: v.string(),
    auth: v.string(),
    createdAt: v.number(),
  })
    .index("by_member", ["memberId"])
    .index("by_event", ["eventId"])
    .index("by_endpoint", ["endpoint"]),

  jarTasks: defineTable({
    eventId: v.id("events"),
    authorId: v.id("members"),
    title: v.string(),
    pickedByMemberId: v.optional(v.id("members")),
    pickedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_event", ["eventId"])
    .index("by_event_and_author", ["eventId", "authorId"])
    .index("by_event_and_picker", ["eventId", "pickedByMemberId"]),
});
