import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { MEDIA_DIR } from "./config";
import { sendLog } from "./sse";
import type { Bug, LogType } from "./types";

function buildPrompt(bug: Bug, projectPath: string): string {
  const screenshotPaths = bug.screenshots
    .map((s) => path.join(MEDIA_DIR, s.filename))
    .join("\n  - ");

  return `You are a bug-fixing agent. Fix the following bug in the project located at ${projectPath}.

Bug ID: ${bug.id}
Title: ${bug.title}
Priority: ${bug.priority}
URL where bug occurred: ${bug.url || "not specified"}

Description:
${bug.description}

${bug.screenshots.length > 0 ? `Screenshots saved at:\n  - ${screenshotPaths}` : "No screenshots provided."}

Instructions:
1. Explore the project structure to understand what's relevant to this bug
2. Find the root cause by reading the relevant code
3. Fix the bug with minimal, clean changes
4. Make sure you don't break existing functionality
5. Run existing tests if there are any (npm test, yarn test, etc.)
6. Stage all changed files with git add
7. Commit with message: "fix: ${bug.title.replace(/"/g, "'")}"
8. Push to the current branch (should be dev or a feature branch)

Work directory: ${projectPath}

Be concise in your approach. Fix only what's needed for this bug.`;
}

export function spawnAgent(bug: Bug, bugFile: string, projectPath: string): void {
  const prompt = buildPrompt(bug, projectPath);

  const appendLog = (type: LogType, text: string): void => {
    bug.log.push({ type, text, ts: new Date().toISOString() });
    fs.writeFileSync(bugFile, JSON.stringify(bug, null, 2));
    sendLog(bug.id, type, text);
  };

  const claude = spawn(
    "claude",
    ["--print", "--dangerously-skip-permissions", prompt],
    {
      cwd: projectPath,
      env: { ...process.env },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  claude.stdout.on("data", (d: Buffer) => appendLog("stdout", d.toString()));
  claude.stderr.on("data", (d: Buffer) => appendLog("stderr", d.toString()));

  claude.on("close", (code: number | null) => {
    bug.status = code === 0 ? "done" : "error";
    bug.finishedAt = new Date().toISOString();
    bug.exitCode = code ?? -1;
    fs.writeFileSync(bugFile, JSON.stringify(bug, null, 2));
    if (code === 0) {
      appendLog("done", `Agent finished successfully (exit ${code})`);
    } else {
      appendLog("error", `Agent exited with code ${code}`);
    }
  });

  claude.on("error", (err: Error) => {
    bug.status = "error";
    fs.writeFileSync(bugFile, JSON.stringify(bug, null, 2));
    appendLog(
      "error",
      `Failed to start agent: ${err.message}\n\nMake sure Claude Code is installed: npm install -g @anthropic-ai/claude-code`,
    );
  });
}
