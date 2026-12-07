import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";

export type ReactionKey = "tree" | "santa" | "gift" | "laugh" | "heart";

export interface ReactionsCount {
  tree: number;
  santa: number;
  gift: number;
  laugh: number;
  heart: number;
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
  currentCounts: ReactionsCount
): Promise<ReactionsCount> {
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
      ...currentCounts,
      [reaction]: Math.max(0, currentCounts[reaction] - 1),
    };
  }

  await ctx.db.insert("reactionVotes", {
    targetType,
    targetId,
    memberId,
    reaction,
  });

  return {
    ...currentCounts,
    [reaction]: currentCounts[reaction] + 1,
  };
}
