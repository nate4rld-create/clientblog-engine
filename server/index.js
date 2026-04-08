import "dotenv/config";
import express from "express";
import cron from "node-cron";
import { generateWeeklyPosts } from "./cron/generate-weekly-posts.js";
import { autoPublish } from "./cron/auto-publish.js";

const app = express();
app.use(express.json());

const PORT = process.env.SERVER_PORT || 3001;

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

// Manual triggers
app.post("/api/generate-posts", async (req, res) => {
  try {
    const result = await generateWeeklyPosts(req.body?.client_id);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/api/publish", async (req, res) => {
  try {
    const result = await autoPublish();
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Scheduled jobs
// Generate posts every Monday at 6:00 AM
cron.schedule("0 6 * * 1", async () => {
  console.log("[cron] Running weekly post generation...");
  try {
    const result = await generateWeeklyPosts();
    console.log("[cron] Post generation complete:", JSON.stringify(result));
  } catch (e) {
    console.error("[cron] Post generation failed:", e);
  }
});

// Auto-publish every 15 minutes
cron.schedule("*/15 * * * *", async () => {
  console.log("[cron] Running auto-publish check...");
  try {
    const result = await autoPublish();
    console.log("[cron] Auto-publish complete:", JSON.stringify(result));
  } catch (e) {
    console.error("[cron] Auto-publish failed:", e);
  }
});

app.listen(PORT, () => {
  console.log(`[server] Cron server running on port ${PORT}`);
  console.log("[server] Scheduled jobs:");
  console.log("  - Weekly post generation: Mondays at 6:00 AM");
  console.log("  - Auto-publish check: every 15 minutes");
});
