import { Router } from "express";
import { getProjects } from "../lib/projects";

const router = Router();

router.get("/", (_req, res) => res.json(getProjects()));

export default router;
