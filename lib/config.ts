import path from "path";
import fs from "fs";

export const PORT = 3333;
export const BUGS_DIR = path.join(__dirname, "..", "bugs");
export const MEDIA_DIR = path.join(__dirname, "..", "media");
export const PROJECTS_ROOT = path.join(__dirname, "..", "..");
export const EXCLUDED_DIRS = new Set(["bug-agent", "node_modules", ".git", ".DS_Store"]);

[BUGS_DIR, MEDIA_DIR].forEach((d) => fs.mkdirSync(d, { recursive: true }));
