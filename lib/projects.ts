import fs from "fs";
import path from "path";
import { PROJECTS_ROOT, EXCLUDED_DIRS } from "./config";
import type { Project } from "./types";

export function getProjects(): Project[] {
  return fs
    .readdirSync(PROJECTS_ROOT, { withFileTypes: true })
    .filter(
      (d) =>
        d.isDirectory() &&
        !EXCLUDED_DIRS.has(d.name) &&
        !d.name.startsWith("."),
    )
    .map((d) => {
      const projectPath = path.join(PROJECTS_ROOT, d.name);
      return {
        name: d.name,
        path: projectPath,
        hasClaudeMd: fs.existsSync(path.join(projectPath, "CLAUDE.md")),
        hasGit: fs.existsSync(path.join(projectPath, ".git")),
        hasPkg: fs.existsSync(path.join(projectPath, "package.json")),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
