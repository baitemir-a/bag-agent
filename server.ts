import express from "express";
import path from "path";
import { PORT, BUGS_DIR, MEDIA_DIR, PROJECTS_ROOT } from "./lib/config";
import { getProjects } from "./lib/projects";
import bugsRouter from "./routes/bugs";
import projectsRouter from "./routes/projects";
import logRouter from "./routes/log";

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/media", express.static(MEDIA_DIR));

app.use("/api/projects", projectsRouter);
app.use("/api/bugs", bugsRouter);
app.use("/api/log", logRouter);

app.listen(PORT, () => {
  const projects = getProjects();
  console.log(`\n  Bug Agent running at http://localhost:${PORT}\n`);
  console.log(`  Scanning projects in: ${PROJECTS_ROOT}`);
  console.log(`  Found ${projects.length} project(s): ${projects.map((p) => p.name).join(", ")}`);
  console.log(`  Bugs stored in: ${BUGS_DIR}`);
  console.log(`  Media stored in: ${MEDIA_DIR}\n`);
});
