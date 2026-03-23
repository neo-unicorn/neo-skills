import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { StatusSchema, type Status, type Platform } from "./types/status";

const CONTENT_DIR =
  process.env.SUSHI_CONTENT_DIR ||
  `${process.env.HOME}/neo的商业/07-内容发布/寿司`;

function statusPath(date: string): string {
  return join(CONTENT_DIR, date, "status.json");
}

export class StatusManager {
  read(date: string): Status {
    const path = statusPath(date);
    if (!existsSync(path)) throw new Error(`status.json not found: ${path}`);
    const raw = JSON.parse(readFileSync(path, "utf-8"));
    return StatusSchema.parse(raw);
  }

  update(date: string, patch: Partial<Status>): void {
    let current: Status;
    const path = statusPath(date);
    if (existsSync(path)) {
      current = this.read(date);
    } else {
      // create minimal skeleton
      mkdirSync(join(CONTENT_DIR, date), { recursive: true });
      current = {
        date,
        business: "寿司",
        review_state: "pending_review",
        posted_platforms: [],
        files: [],
        last_updated: new Date().toISOString(),
      };
    }
    const updated = StatusSchema.parse({
      ...current,
      ...patch,
      last_updated: new Date().toISOString(),
    });
    writeFileSync(path, JSON.stringify(updated, null, 2), "utf-8");
  }

  listPending(): Status[] {
    return this.listByState("pending_review");
  }

  listApproved(): Status[] {
    return this.listByState("approved");
  }

  private listByState(state: Status["review_state"]): Status[] {
    const { readdirSync } = require("fs");
    if (!existsSync(CONTENT_DIR)) return [];
    return readdirSync(CONTENT_DIR, { withFileTypes: true })
      .filter((d: any) => d.isDirectory() && /^\d{4}-\d{2}-\d{2}$/.test(d.name))
      .map((d: any) => {
        try {
          return this.read(d.name);
        } catch {
          return null;
        }
      })
      .filter((s: Status | null) => s && s.review_state === state) as Status[];
  }
}
