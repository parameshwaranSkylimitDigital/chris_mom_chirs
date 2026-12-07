import { internalAction, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { generateCodename, randomTokenHex, sha256Hex } from "./lib/crypto";

function makeFestiveSvg(
  bg1: string,
  bg2: string,
  emoji: string,
  title: string,
  subtitle: string
): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="520" rx="28" fill="url(#g)"/>
  <circle cx="110" cy="95" r="5" fill="#ffffff" opacity="0.45"/>
  <circle cx="690" cy="85" r="7" fill="#fde047" opacity="0.55"/>
  <circle cx="640" cy="430" r="6" fill="#ffffff" opacity="0.4"/>
  <circle cx="150" cy="420" r="8" fill="#fde047" opacity="0.35"/>
  <text x="400" y="235" font-size="132" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
  <text x="400" y="360" font-family="sans-serif" font-size="34" font-weight="bold" fill="#ffffff" text-anchor="middle">${title}</text>
  <text x="400" y="405" font-family="sans-serif" font-size="20" fill="#e2e8f0" text-anchor="middle">${subtitle}</text>
</svg>`;
}

function isoDateOffset(daysDelta: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysDelta);
  return d.toISOString().slice(0, 10);
}

const DEMO_MEMBERS: Array<{ name: string; locationIndex: number }> = [
  { name: "Aarav", locationIndex: 0 },
  { name: "Priya", locationIndex: 0 },
  { name: "Rohan", locationIndex: 0 },
  { name: "Meera", locationIndex: 1 },
  { name: "Vikram", locationIndex: 1 },
  { name: "Ananya", locationIndex: 1 },
  { name: "Kabir", locationIndex: 2 },
  { name: "Sneha", locationIndex: 2 },
  { name: "Arjun", locationIndex: 2 },
  { name: "Divya", locationIndex: 3 },
  { name: "Nikhil", locationIndex: 3 },
  { name: "Isha", locationIndex: 3 },
  { name: "Siddharth", locationIndex: 4 },
  { name: "Kavya", locationIndex: 4 },
  { name: "Rahul", locationIndex: 4 },
];

const MOMENT_CAPTIONS = [
  "Finally finished decorating the lobby tree!",
  "Warm peppermint cocoa to beat the December chill",
  "Completed my Secret Mom task with a monitor snowman!",
  "Someone brought fresh gingerbread cookies for the floor!",
  "Everyone showed up in red & Santa hats for standup",
  "Cross-office gifts packed and ready to ship!",
  "An anonymous Elf dared me to wear antlers for an hour",
  "Cozy golden fairy lights at my workstation all week",
  "Secret Santa clue hunt in the break room",
  "Best holiday mug contest winner today!",
];

export const insertSeedData = internalMutation({
  args: {
    momentStorageIds: v.array(v.id("_storage")),
    proofStorageIds: v.array(v.id("_storage")),
  },
  returns: v.object({
    membersCount: v.number(),
    tasksCount: v.number(),
    momentsCount: v.number(),
  }),
  handler: async (ctx, args) => {
    // Clear existing dev tables cleanly
    const tables = [
      "reactionVotes",
      "moments",
      "tasks",
      "pairings",
      "sessions",
      "members",
      "events",
    ] as const;

    for (const table of tables) {
      const rows = await ctx.db.query(table).take(500);
      for (const row of rows) {
        await ctx.db.delete(row._id);
      }
    }

    const startDate = isoDateOffset(-3);
    const endDate = isoDateOffset(10);
    const today = isoDateOffset(0);
    const yesterday = isoDateOffset(-1);

    const eventId = await ctx.db.insert("events", {
      title: "Office Chris Mom 2026",
      locations: [
        "HQ - Main",
        "North Branch",
        "South Branch",
        "Design Studio",
        "Remote Hub",
      ],
      startDate,
      endDate,
      phase: "drawn",
      drawCompleted: true,
      drawnAt: Date.now() - 1000 * 60 * 60 * 48,
      revealUnlocked: false,
    });

    const usedCodenames = new Set<string>();
    const memberIds: Id<"members">[] = [];
    const now = Date.now();

    for (let i = 0; i < DEMO_MEMBERS.length; i++) {
      const m = DEMO_MEMBERS[i];
      const ownCodename = generateCodename(usedCodenames);
      usedCodenames.add(ownCodename);

      const memberId = await ctx.db.insert("members", {
        eventId,
        name: m.name,
        locationIndex: m.locationIndex,
        inviteTokenHash: await sha256Hex(randomTokenHex(16)),
        pinHash: "",
        onboarded: true,
        ownCodename,
        creditsRemaining: i % 3 === 0 ? 4 : 5,
        createdAt: now - 1000 * 60 * 60 * 72,
      });

      const pinHash = await sha256Hex(`${memberId}:1234`);
      const taskPasswordHash = await sha256Hex(`${memberId}:holly`);
      await ctx.db.patch(memberId, { pinHash, taskPasswordHash });
      memberIds.push(memberId);
    }

    // Single-cycle pairings across the 5 offices
    for (let i = 0; i < memberIds.length; i++) {
      const momId = memberIds[i];
      const childId = memberIds[(i + 1) % memberIds.length];
      const childAliasForMom = generateCodename(usedCodenames);
      usedCodenames.add(childAliasForMom);

      await ctx.db.insert("pairings", {
        eventId,
        momId,
        childId,
        // First 8 have unwrapped; remaining 7 still have the gift box ready to unwrap
        hasViewedRealName: i < 8,
        childAliasForMom,
      });
    }

    // Seed lively tasks across Today & Yesterday
    const taskSpecs: Array<{
      momIdx: number;
      childIdx: number;
      taskType: "mom" | "anonymous";
      dayKey: string;
      title: string;
      status: "pending" | "in_review" | "done" | "skipped";
      proofIdx?: number;
      proofNote?: string;
      reviewNote?: string;
      reactions: {
        tree: number;
        santa: number;
        gift: number;
        laugh: number;
        heart: number;
      };
    }> = [
      {
        momIdx: 0,
        childIdx: 1,
        taskType: "mom",
        dayKey: today,
        title: "Wear something red or green today and snap a quick desk selfie!",
        status: "in_review",
        proofIdx: 0,
        proofNote: "Wearing my favorite cranberry sweater!",
        reactions: { tree: 2, santa: 1, gift: 0, laugh: 0, heart: 3 },
      },
      {
        momIdx: 1,
        childIdx: 2,
        taskType: "mom",
        dayKey: today,
        title: "Draw a festive snowman on a sticky note and stick it on your monitor.",
        status: "done",
        proofIdx: 1,
        proofNote: "Monitor buddy is ready!",
        reactions: { tree: 1, santa: 2, gift: 1, laugh: 2, heart: 2 },
      },
      {
        momIdx: 2,
        childIdx: 3,
        taskType: "mom",
        dayKey: today,
        title: "Make your favorite warm drink and share a cozy mug photo!",
        status: "pending",
        reactions: { tree: 0, santa: 0, gift: 0, laugh: 0, heart: 0 },
      },
      {
        momIdx: 3,
        childIdx: 4,
        taskType: "mom",
        dayKey: today,
        title: "Send a warm holiday compliment to 2 teammates in another office.",
        status: "in_review",
        proofNote: "Messaged Aarav in HQ and Divya in Design Studio!",
        reactions: { tree: 0, santa: 1, gift: 0, laugh: 0, heart: 2 },
      },
      {
        momIdx: 5,
        childIdx: 0,
        taskType: "anonymous",
        dayKey: today,
        title: "Hum Jingle Bells for 5 seconds before your next meeting!",
        status: "pending",
        reactions: { tree: 0, santa: 0, gift: 0, laugh: 1, heart: 0 },
      },
      {
        momIdx: 6,
        childIdx: 7,
        taskType: "mom",
        dayKey: yesterday,
        title: "Take a photo with the nearest holiday decoration or office plant.",
        status: "done",
        proofIdx: 0,
        proofNote: "Found the office poinsettia!",
        reactions: { tree: 3, santa: 1, gift: 0, laugh: 1, heart: 4 },
      },
      {
        momIdx: 9,
        childIdx: 10,
        taskType: "anonymous",
        dayKey: yesterday,
        title: "Change your Slack/Teams status to a Christmas pun for the day.",
        status: "done",
        proofNote: "Set to: Sleighing my tasks today 🛷",
        reactions: { tree: 1, santa: 0, gift: 0, laugh: 3, heart: 1 },
      },
      {
        momIdx: 12,
        childIdx: 13,
        taskType: "anonymous",
        dayKey: yesterday,
        title: "Wear reindeer antlers during afternoon coffee!",
        status: "skipped",
        reactions: { tree: 0, santa: 0, gift: 0, laugh: 1, heart: 0 },
      },
    ];

    for (let i = 0; i < taskSpecs.length; i++) {
      const s = taskSpecs[i];
      await ctx.db.insert("tasks", {
        eventId,
        receiverId: memberIds[s.childIdx],
        senderId: memberIds[s.momIdx],
        taskType: s.taskType,
        dayKey: s.dayKey,
        title: s.title,
        status: s.status,
        proofStorageId:
          s.proofIdx !== undefined
            ? args.proofStorageIds[s.proofIdx % args.proofStorageIds.length]
            : undefined,
        proofNote: s.proofNote,
        reviewNote: s.reviewNote,
        reactions: s.reactions,
        createdAt: now - (taskSpecs.length - i) * 1000 * 60 * 35,
        completedAt:
          s.status === "done"
            ? now - (taskSpecs.length - i) * 1000 * 60 * 15
            : undefined,
      });
    }

    // Seed 50 Christmas Moments for the right-side Bento Grid & infinite scroll
    for (let i = 0; i < args.momentStorageIds.length; i++) {
      const storageId = args.momentStorageIds[i];
      const baseCaption = MOMENT_CAPTIONS[i % MOMENT_CAPTIONS.length];

      await ctx.db.insert("moments", {
        eventId,
        authorId: memberIds[(i * 3 + 1) % memberIds.length],
        caption: `${baseCaption} (#${i + 1})`,
        storageId,
        reactions: {
          tree: (i % 3) + 1,
          santa: i % 2,
          gift: (i + 1) % 3,
          laugh: i % 4 === 0 ? 2 : 0,
          heart: (i % 4) + 1,
        },
        createdAt: now - (args.momentStorageIds.length - i) * 1000 * 60 * 20,
      });
    }

    return {
      membersCount: memberIds.length,
      tasksCount: taskSpecs.length,
      momentsCount: args.momentStorageIds.length,
    };
  },
});

export const seedLocalDev = internalAction({
  args: {},
  returns: v.object({
    membersCount: v.number(),
    tasksCount: v.number(),
    momentsCount: v.number(),
  }),
  handler: async (
    ctx
  ): Promise<{
    membersCount: number;
    tasksCount: number;
    momentsCount: number;
  }> => {
    const momentStorageIds: Id<"_storage">[] = [];
    const totalMoments = 50;

    // Fetch 50 real photos from Lorem Picsum in batches of 10
    // Featured wide cards (idx % 5 === 0) use 16:9 (960x540); others alternate 4:3 (600x450) & 1:1 (600x600)
    for (let start = 0; start < totalMoments; start += 10) {
      const batch = Array.from({ length: 10 }, (_, offset) => {
        const idx = start + offset;
        const isFeatured = idx % 5 === 0;
        const w = isFeatured ? 960 : 600;
        const h = isFeatured ? 540 : idx % 2 === 0 ? 450 : 600;
        const url = `https://picsum.photos/seed/chris-moment-${idx + 1}/${w}/${h}.jpg`;

        return (async () => {
          try {
            const res = await fetch(url);
            if (res.ok) {
              const blob = await res.blob();
              return await ctx.storage.store(blob);
            }
          } catch {
            // Fallback to festive SVG if network fetch fails
          }
          const fallbackSvg = makeFestiveSvg(
            "#7f1d1d",
            "#14532d",
            "🎄",
            `Holiday Moment #${idx + 1}`,
            "Office Christmas Exchange"
          );
          return await ctx.storage.store(
            new Blob([fallbackSvg], { type: "image/svg+xml" })
          );
        })();
      });

      const batchIds = await Promise.all(batch);
      momentStorageIds.push(...batchIds);
    }

    const proofSvgs = [
      makeFestiveSvg(
        "#991b1b",
        "#7f1d1d",
        "🧥",
        "Festive Sweater Proof",
        "Ready for office holiday cheer"
      ),
      makeFestiveSvg(
        "#0f172a",
        "#14532d",
        "⛄",
        "Sticky-Note Snowman",
        "Chillin on my monitor"
      ),
    ];
    const proofStorageIds: Id<"_storage">[] = [];
    for (const svg of proofSvgs) {
      const id = await ctx.storage.store(
        new Blob([svg], { type: "image/svg+xml" })
      );
      proofStorageIds.push(id);
    }

    return await ctx.runMutation(internal.seed.insertSeedData, {
      momentStorageIds,
      proofStorageIds,
    });
  },
});
