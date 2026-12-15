import { v } from "convex/values";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

const CLOUD_NAME = "dcpgb06dc";
const UPLOAD_PRESET = "chris_mom_chirs";

interface StorageTarget {
  storageId: Id<"_storage">;
  url: string;
  resourceType: "image" | "video";
}

export const getPendingMedia = internalQuery({
  args: {},
  returns: v.object({
    targets: v.array(
      v.object({
        storageId: v.id("_storage"),
        url: v.string(),
        resourceType: v.union(v.literal("image"), v.literal("video")),
      })
    ),
  }),
  handler: async (ctx) => {
    const seen = new Map<string, StorageTarget>();

    const addTarget = async (
      storageId: Id<"_storage"> | undefined,
      resourceType: "image" | "video"
    ) => {
      if (!storageId || seen.has(storageId)) return;
      const url = await ctx.storage.getUrl(storageId);
      if (url) {
        seen.set(storageId, { storageId, url, resourceType });
      }
    };

    for await (const task of ctx.db.query("tasks")) {
      const imgIds =
        task.proofStorageIds && task.proofStorageIds.length > 0
          ? task.proofStorageIds
          : task.proofStorageId
            ? [task.proofStorageId]
            : [];
      for (const id of imgIds) {
        await addTarget(id, "image");
      }
      await addTarget(task.videoStorageId, "video");
    }

    for await (const moment of ctx.db.query("moments")) {
      await addTarget(moment.storageId, "image");
      await addTarget(moment.videoStorageId, "video");
    }

    return { targets: Array.from(seen.values()) };
  },
});

export const applyMigratedUrls = internalMutation({
  args: {
    urlMap: v.array(
      v.object({
        storageId: v.id("_storage"),
        cloudinaryUrl: v.string(),
      })
    ),
  },
  returns: v.object({
    tasksUpdated: v.number(),
    momentsUpdated: v.number(),
    storageDeleted: v.number(),
  }),
  handler: async (ctx, args) => {
    const map = new Map<string, string>(
      args.urlMap.map((entry) => [entry.storageId, entry.cloudinaryUrl])
    );

    let tasksUpdated = 0;
    let momentsUpdated = 0;
    let storageDeleted = 0;

    for await (const task of ctx.db.query("tasks")) {
      const imgIds =
        task.proofStorageIds && task.proofStorageIds.length > 0
          ? task.proofStorageIds
          : task.proofStorageId
            ? [task.proofStorageId]
            : [];
      const mappedImages = imgIds
        .map((id) => map.get(id))
        .filter((u): u is string => Boolean(u));
      const mappedVideo = task.videoStorageId
        ? map.get(task.videoStorageId)
        : undefined;

      if (mappedImages.length > 0 || mappedVideo) {
        await ctx.db.patch(task._id, {
          externalProofUrls:
            mappedImages.length > 0
              ? [...(task.externalProofUrls ?? []), ...mappedImages]
              : task.externalProofUrls,
          proofStorageId:
            mappedImages.length > 0 ? undefined : task.proofStorageId,
          proofStorageIds:
            mappedImages.length > 0 ? undefined : task.proofStorageIds,
          externalVideoUrl: mappedVideo ?? task.externalVideoUrl,
          videoStorageId: mappedVideo ? undefined : task.videoStorageId,
        });
        tasksUpdated += 1;
      }
    }

    for await (const moment of ctx.db.query("moments")) {
      const mappedImg = moment.storageId
        ? map.get(moment.storageId)
        : undefined;
      const mappedVid = moment.videoStorageId
        ? map.get(moment.videoStorageId)
        : undefined;

      if (mappedImg || mappedVid) {
        await ctx.db.patch(moment._id, {
          externalImageUrl: mappedImg ?? moment.externalImageUrl,
          storageId: mappedImg ? undefined : moment.storageId,
          externalVideoUrl: mappedVid ?? moment.externalVideoUrl,
          videoStorageId: mappedVid ? undefined : moment.videoStorageId,
        });
        momentsUpdated += 1;
      }
    }

    for (const entry of args.urlMap) {
      try {
        await ctx.storage.delete(entry.storageId);
        storageDeleted += 1;
      } catch {
        // Already deleted
      }
    }

    return { tasksUpdated, momentsUpdated, storageDeleted };
  },
});

export const migrateAllToCloudinary = internalAction({
  args: {},
  returns: v.object({
    uploaded: v.number(),
    failed: v.number(),
    tasksUpdated: v.number(),
    momentsUpdated: v.number(),
    storageDeleted: v.number(),
  }),
  handler: async (ctx) => {
    const { targets }: { targets: StorageTarget[] } = await ctx.runQuery(
      internal.migrateMedia.getPendingMedia,
      {}
    );

    const migrated: Array<{
      storageId: Id<"_storage">;
      cloudinaryUrl: string;
    }> = [];
    let failed = 0;

    for (const target of targets) {
      try {
        const fileRes = await fetch(target.url);
        if (!fileRes.ok) {
          failed += 1;
          continue;
        }
        const blob = await fileRes.blob();
        const form = new FormData();
        form.append("file", blob);
        form.append("upload_preset", UPLOAD_PRESET);

        const uploadRes = await fetch(
          `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${target.resourceType}/upload`,
          { method: "POST", body: form }
        );
        if (!uploadRes.ok) {
          failed += 1;
          continue;
        }
        const json = (await uploadRes.json()) as { secure_url?: string };
        if (!json.secure_url) {
          failed += 1;
          continue;
        }
        migrated.push({
          storageId: target.storageId,
          cloudinaryUrl: json.secure_url,
        });
      } catch {
        failed += 1;
      }
    }

    if (migrated.length === 0) {
      return {
        uploaded: 0,
        failed,
        tasksUpdated: 0,
        momentsUpdated: 0,
        storageDeleted: 0,
      };
    }

    const applied: {
      tasksUpdated: number;
      momentsUpdated: number;
      storageDeleted: number;
    } = await ctx.runMutation(internal.migrateMedia.applyMigratedUrls, {
      urlMap: migrated,
    });

    return {
      uploaded: migrated.length,
      failed,
      ...applied,
    };
  },
});
