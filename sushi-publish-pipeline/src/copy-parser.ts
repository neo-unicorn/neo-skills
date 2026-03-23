import { readFileSync, existsSync } from "fs";
import { join } from "path";
import type { Platform } from "./types/status";

const CONTENT_DIR =
  process.env.SUSHI_CONTENT_DIR ||
  `${process.env.HOME}/neo的商业/07-内容发布/寿司`;

/**
 * Extract plain text from a markdown file.
 * Strips markdown syntax (headers, bold, links, etc.).
 */
function stripMarkdown(md: string): string {
  return md
    .replace(/^---[\s\S]*?---\n?/, "") // frontmatter
    .replace(/#{1,6}\s+/g, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/`{1,3}[\s\S]*?`{1,3}/g, "")
    .replace(/>\s+/g, "")
    .trim();
}

export function parseCopy(
  date: string,
  platform: Platform
): { text: string; hashtags: string[] } {
  const dir = join(CONTENT_DIR, date);

  // Determine which file to read
  const isB2B = platform === "facebook";
  const fileName = isB2B ? "recruit_文案.md" : "consumer_文案.md";
  const filePath = join(dir, fileName);

  if (!existsSync(filePath)) {
    throw new Error(`Copy file not found: ${filePath}`);
  }

  const raw = readFileSync(filePath, "utf-8");

  // Extract hashtags (#word patterns)
  const hashtagMatches = raw.match(/#[\w\u4e00-\u9fa5の\-]+/g) || [];
  const hashtags = [...new Set(hashtagMatches)];

  // Strip markdown for clean text
  const text = stripMarkdown(raw);

  return { text, hashtags };
}
