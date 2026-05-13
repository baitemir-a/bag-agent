import { Router } from "express";
import { clients } from "../lib/sse";

const router = Router();

router.get("/:bugId", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  clients.set(req.params.bugId, res);
  req.on("close", () => clients.delete(req.params.bugId));
});

export default router;
