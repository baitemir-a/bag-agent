export interface Screenshot {
  filename: string;
  originalName: string;
  url: string;
}

export type LogType = "stdout" | "stderr" | "done" | "error";

export interface LogEntry {
  type: LogType;
  text: string;
  ts: string;
}

export type BugStatus = "pending" | "running" | "done" | "error";
export type BugPriority = "low" | "medium" | "high";

export interface Bug {
  id: string;
  title: string;
  description: string;
  priority: BugPriority;
  url: string;
  project: string;
  screenshots: Screenshot[];
  status: BugStatus;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  exitCode?: number;
  log: LogEntry[];
}

export interface Project {
  name: string;
  path: string;
  hasClaudeMd: boolean;
  hasGit: boolean;
  hasPkg: boolean;
}
