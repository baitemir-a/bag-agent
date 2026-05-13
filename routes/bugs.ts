import { Router } from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import upload from "../lib/upload";
import { BUGS_DIR, PROJECTS_ROOT } from "../lib/config";
import { spawnAgent } from "../lib/agent";
import type { Bug } from "../lib/types";

const router = Router();

router.get("/", (_req, res) => {
  const bugs = fs
    .readdirSync(BUGS_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => {
      try {
        return JSON.parse(fs.readFileSync(path.join(BUGS_DIR, f), "utf8")) as Bug;
      } catch {
        return null;
      }
    })
    .filter((b): b is Bug => b !== null)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json(bugs);
});

router.get("/:id", (req, res) => {
  const file = path.join(BUGS_DIR, `${req.params.id}.json`);
  if (!fs.existsSync(file)) return res.status(404).json({ error: "Not found" });
  res.json(JSON.parse(fs.readFileSync(file, "utf8")));
});

router.post("/", upload.array("screenshots", 10), (req, res) => {
  const id = `bug-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
  const files = (req.files as Express.Multer.File[]) ?? [];
  const screenshots = files.map((f) => ({
    filename: f.filename,
    originalName: f.originalname,
    url: `/media/${f.filename}`,
  }));

  const bug: Bug = {
    id,
    title: req.body.title || "Untitled bug",
    description: req.body.description || "",
    priority: req.body.priority || "medium",
    url: req.body.url || "",
    project: req.body.project || "",
    screenshots,
    status: "pending",
    createdAt: new Date().toISOString(),
    log: [],
  };

  fs.writeFileSync(path.join(BUGS_DIR, `${id}.json`), JSON.stringify(bug, null, 2));
  res.json({ id, message: "Bug saved" });
});

router.post("/:id/run", (req, res) => {
  const file = path.join(BUGS_DIR, `${req.params.id}.json`);
  if (!fs.existsSync(file)) return res.status(404).json({ error: "Not found" });

  const bug: Bug = JSON.parse(fs.readFileSync(file, "utf8"));
  if (bug.status === "running")
    return res.status(409).json({ error: "Already running" });

  const { project: projectName } = bug;
  if (!projectName)
    return res.status(400).json({ error: "Bug has no project assigned" });

  const projectPath = path.join(PROJECTS_ROOT, projectName);
  if (!fs.existsSync(projectPath))
    return res.status(400).json({ error: `Project folder not found: ${projectName}` });

  bug.status = "running";
  bug.startedAt = new Date().toISOString();
  bug.log = [];
  fs.writeFileSync(file, JSON.stringify(bug, null, 2));

  res.json({ message: "Agent started" });

  spawnAgent(bug, file, projectPath);
});

export default router;
