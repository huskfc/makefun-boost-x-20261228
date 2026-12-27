// Boost X entry for boost-x-daily-20261227-2000.
// Reads POSTS.json beside this file, checks the list shape, and writes
// the same list to the output directory. Node stdlib only, no network.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const urlPattern =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)\/?$/;

function readPosts(): string[] {
  const raw = readFileSync(join(here, "POSTS.json"), "utf8");
  const data: unknown = JSON.parse(raw);
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new Error("POSTS.json must hold an object");
  }
  const posts = (data as { posts?: unknown }).posts;
  if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
    throw new Error("posts must be a list of 1 to 4 URLs");
  }
  const ids = new Set<string>();
  let handle: string | null = null;
  for (const item of posts) {
    if (typeof item !== "string") throw new Error("each post must be a string");
    const m = urlPattern.exec(item);
    if (!m) throw new Error(`not an X post URL: ${item}`);
    const who = m[1].toLowerCase();
    if (handle === null) handle = who;
    if (who !== handle) throw new Error("all posts must come from one account");
    if (ids.has(m[2])) throw new Error(`repeated post id ${m[2]}`);
    ids.add(m[2]);
  }
  return posts as string[];
}

const posts = readPosts();
const outDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), JSON.stringify({ posts }, null, 2) + "\n");
for (const p of posts) console.log(p);
