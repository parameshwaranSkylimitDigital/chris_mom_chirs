import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Delete expired video attachments after 24h to stay well within 1 GB storage
crons.interval(
  "cleanup expired videos",
  { hours: 1 },
  internal.tasks.cleanupExpiredVideos
);

export default crons;
