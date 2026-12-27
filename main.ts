// Boost X entry for boost-x-daily-20261227-2000.
// The four posts quote @makefunai pool posts for boost-x-daily-20261227-2000.
// Reads POSTS.json beside this file, validates the post list, and writes
// {"posts":[...]} to $MAKEFUN_OUTPUT_DIR/POSTS.json (default /output).
// Node 22 stdlib only, deterministic, no network.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

// https://x.com/<handle>/status/<digits>
// twitter.com and www./mobile. variants are also accepted.
// Handle: 1..15 chars of letters, digits, underscore.
const urlPattern =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)\/?$/;

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function readPosts(): string[] {
  let raw: string;
  try {
    raw = readFileSync(join(here, "POSTS.json"), "utf8");
  } catch {
    fail("could not read POSTS.json beside main.ts");
  }

  let data: unknown;
  try {
    data = JSON.parse(raw!);
  } catch {
    fail("POSTS.json is not valid JSON");
  }

  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    fail('POSTS.json must be an object like {"posts":[...]}');
  }

  const posts = (data as { posts?: unknown }).posts;
  if (!Array.isArray(posts)) {
    fail('POSTS.json must contain a "posts" array');
  }
  if (posts.length < 1 || posts.length > 4) {
    fail(`posts must contain 1 to 4 URLs, got ${posts.length}`);
  }

  const ids = new Set<string>();
  let handle: string | null = null;

  for (const item of posts) {
    if (typeof item !== "string") {
      fail("each post must be a string URL");
    }
    if (item.trim() === "") {
      fail("each post must not be empty or whitespace-only");
    }
    const match = urlPattern.exec(item);
    if (!match) {
      fail(`not a valid X status URL: ${item}`);
    }
    const who = match[1].toLowerCase();
    const id = match[2];
    if (handle === null) {
      handle = who;
    } else if (who !== handle) {
      fail(`all posts must come from the same handle, got @${handle} and @${who}`);
    }
    if (ids.has(id)) {
      fail(`duplicate post id: ${id}`);
    }
    ids.add(id);
  }

  return posts as string[];
}

const posts = readPosts();
const outDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : "/output";

mkdirSync(outDir, { recursive: true });
writeFileSync(
  join(outDir, "POSTS.json"),
  JSON.stringify({ posts }, null, 2) + "\n",
  "utf8",
);

for (const post of posts) {
  console.log(post);
}
