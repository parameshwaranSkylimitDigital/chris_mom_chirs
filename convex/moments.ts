import { mutation, query } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { requireMemberSession, tryMemberSession } from "./lib/auth";
import {
  getMyReactionsForTarget,
  normalizeReactions,
  toggleReactionVote,
} from "./lib/reactions";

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

export const listMoments = query({
  args: {
    sessionToken: v.string(),
    paginationOpts: paginationOptsValidator,
  },
  returns: v.object({
    page: v.array(
      v.object({
        _id: v.id("moments"),
        authorName: v.string(),
        authorLocationIndex: v.number(),
        caption: v.string(),
        imageUrl: v.union(v.null(), v.string()),
        videoUrl: v.union(v.null(), v.string()),
        mediaType: v.union(v.literal("image"), v.literal("video")),
        videoExpiresAt: v.optional(v.number()),
        reactions: reactionsValidator,
        myReactions: v.array(reactionKeyValidator),
        createdAt: v.number(),
      })
    ),
    isDone: v.boolean(),
    continueCursor: v.string(),
    splitCursor: v.optional(v.union(v.string(), v.null())),
    pageStatus: v.optional(
      v.union(
        v.literal("SplitRecommended"),
        v.literal("SplitRequired"),
        v.null()
      )
    ),
  }),
  handler: async (ctx, args) => {
    const auth = await tryMemberSession(ctx, args.sessionToken);
    if (!auth) {
      return { page: [], isDone: true, continueCursor: "" };
    }
    const { member, event } = auth;

    const members = await ctx.db
      .query("members")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .take(200);
    const memberMap = new Map(members.map((m) => [m._id, m]));

    const paginated = await ctx.db
      .query("moments")
      .withIndex("by_event", (q) => q.eq("eventId", event._id))
      .order("desc")
      .paginate(args.paginationOpts);

    const now = Date.now();
    const page = await Promise.all(
      paginated.page
        .filter((m) => !m.deletedAt)
        .filter(
          (m) =>
            m.storageId ||
            m.externalImageUrl ||
            ((m.videoStorageId || m.externalVideoUrl) &&
              (!m.videoExpiresAt || m.videoExpiresAt > now))
        )
        .map(async (m) => {
          const author = memberMap.get(m.authorId);
          const imageUrl = m.externalImageUrl
            ? m.externalImageUrl
            : m.storageId
              ? await ctx.storage.getUrl(m.storageId)
              : null;
          const videoActive =
            (Boolean(m.videoStorageId) || Boolean(m.externalVideoUrl)) &&
            (!m.videoExpiresAt || m.videoExpiresAt > now);
          const videoUrl = !videoActive
            ? null
            : m.externalVideoUrl
              ? m.externalVideoUrl
              : m.videoStorageId
                ? await ctx.storage.getUrl(m.videoStorageId)
                : null;
          const mediaType: "image" | "video" =
            m.mediaType === "video" || (!imageUrl && Boolean(videoUrl))
              ? "video"
              : "image";
          return {
            _id: m._id,
            authorName: author?.name ?? "Teammate",
            authorLocationIndex: author?.locationIndex ?? 0,
            caption: m.caption,
            imageUrl,
            videoUrl,
            mediaType,
            videoExpiresAt: m.videoExpiresAt,
            reactions: normalizeReactions(m.reactions),
            myReactions: await getMyReactionsForTarget(
              ctx,
              "moment",
              m._id,
              member._id
            ),
            createdAt: m.createdAt,
          };
        })
    );

    return {
      ...paginated,
      page,
    };
  },
});

export const createMoment = mutation({
  args: {
    sessionToken: v.string(),
    storageId: v.optional(v.id("_storage")),
    externalImageUrl: v.optional(v.string()),
    videoStorageId: v.optional(v.id("_storage")),
    externalVideoUrl: v.optional(v.string()),
    caption: v.string(),
  },
  returns: v.id("moments"),
  handler: async (ctx, args) => {
    const { member, event } = await requireMemberSession(
      ctx,
      args.sessionToken
    );

    const extImg = args.externalImageUrl?.trim() || undefined;
    const extVid = args.externalVideoUrl?.trim() || undefined;
    if (!args.storageId && !extImg && !args.videoStorageId && !extVid) {
      throw new Error("Please attach a photo or video");
    }

    const caption = args.caption.trim();
    if (!caption || caption.length > 200) {
      throw new Error("Caption must be between 1 and 200 characters");
    }

    const now = Date.now();
    const hasVideo = Boolean(args.videoStorageId) || Boolean(extVid);
    return await ctx.db.insert("moments", {
      eventId: event._id,
      authorId: member._id,
      caption,
      storageId: args.storageId,
      externalImageUrl: extImg,
      videoStorageId: args.videoStorageId,
      externalVideoUrl: extVid,
      videoExpiresAt: hasVideo ? now + 24 * 60 * 60 * 1000 : undefined,
      mediaType: hasVideo ? "video" : "image",
      reactions: { tree: 0, santa: 0, gift: 0, laugh: 0, heart: 0, fire: 0 },
      createdAt: now,
    });
  },
});

export const reactToMoment = mutation({
  args: {
    sessionToken: v.string(),
    momentId: v.id("moments"),
    reaction: reactionKeyValidator,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { member, event } = await requireMemberSession(
      ctx,
      args.sessionToken
    );
    const moment = await ctx.db.get(args.momentId);
    if (!moment || moment.eventId !== event._id) {
      throw new Error("Moment not found");
    }

    const updated = await toggleReactionVote(
      ctx,
      "moment",
      moment._id,
      member._id,
      args.reaction,
      moment.reactions
    );
    await ctx.db.patch(moment._id, { reactions: updated });

    return null;
  },
});
