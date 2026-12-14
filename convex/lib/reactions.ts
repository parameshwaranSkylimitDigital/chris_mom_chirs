import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";

export type ReactionKey = "tree" | "santa" | "gift" | "laugh" | "heart" | "fire";

export interface ReactionsCount {
  tree: number;
  santa: number;
  gift: number;
  laugh: number;
  heart: number;
  fire: number;
}

export interface RawReactionsCount {
  tree: number;
  santa: number;
  gift: number;
  laugh: number;
  heart: number;
  fire?: number;
}

export function normalizeReactions(r: RawReactionsCount): ReactionsCount {
  return {
    tree: r.tree,
    santa: r.santa,
    gift: r.gift,
    laugh: r.laugh,
    heart: r.heart,
    fire: r.fire ?? 0,
  };
}

export async function getMyReactionsForTarget(
  ctx: QueryCtx,
  targetType: "task" | "moment",
  targetId: string,
  memberId: Id<"members">
): Promise<ReactionKey[]> {
  const votes = await ctx.db
    .query("reactionVotes")
    .withIndex("by_target_member", (q) =>
      q
        .eq("targetType", targetType)
        .eq("targetId", targetId)
        .eq("memberId", memberId)
    )
    .take(10);

  return votes.map((v) => v.reaction);
}

export async function toggleReactionVote(
  ctx: MutationCtx,
  targetType: "task" | "moment",
  targetId: string,
  memberId: Id<"members">,
  reaction: ReactionKey,
  currentCounts: RawReactionsCount
): Promise<ReactionsCount> {
  const normalized = normalizeReactions(currentCounts);
  const existing = await ctx.db
    .query("reactionVotes")
    .withIndex("by_target_member_reaction", (q) =>
      q
        .eq("targetType", targetType)
        .eq("targetId", targetId)
        .eq("memberId", memberId)
        .eq("reaction", reaction)
    )
    .unique();

  if (existing) {
    await ctx.db.delete(existing._id);
    return {
      ...normalized,
      [reaction]: Math.max(0, normalized[reaction] - 1),
    };
  }

  await ctx.db.insert("reactionVotes", {
    targetType,
    targetId,
    memberId,
    reaction,
  });

  return {
    ...normalized,
    [reaction]: normalized[reaction] + 1,
  };
}
