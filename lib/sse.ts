import type { Response } from "express";
import type { LogType } from "./types";

const clients = new Map<string, Response>();

export function sendLog(bugId: string, type: LogType, text: string): void {
  const client = clients.get(bugId);
  if (!client) return;
  client.write(`data: ${JSON.stringify({ type, text })}\n\n`);
  if (type === "done" || type === "error") {
    client.end();
    clients.delete(bugId);
  }
}

export { clients };
