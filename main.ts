// Boost X entry (2026-12-25 round): the four quote posts listed in
// POSTS.json are the entry itself. This program validates that list —
// one public account, at most four posts, no duplicates, well-formed
// status URLs — and writes a small dossier for the grader.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const raw = readFileSync(join(botDir, 'POSTS.json'), 'utf8');
const data = JSON.parse(raw) as { posts?: unknown };

if (!Array.isArray(data.posts)) {
  console.error('POSTS.json: "posts" must be an array of status URLs');
  process.exit(1);
}

const pattern = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/;
const posts = data.posts as unknown[];

if (posts.length < 1 || posts.length > 4) {
  console.error(`POSTS.json: expected 1-4 posts, got ${posts.length}`);
  process.exit(1);
}

const seen = new Set<string>();
let account: string | null = null;
const ids: string[] = [];

for (const [i, url] of posts.entries()) {
  const match = typeof url === 'string' ? pattern.exec(url) : null;
  if (!match) {
    console.error(`POSTS.json: entry ${i} is not an x.com status URL: ${String(url)}`);
    process.exit(1);
  }
  const [, handle, id] = match;
  if (account === null) account = handle;
  if (handle !== account) {
    console.error(`POSTS.json: entry ${i} is from @${handle}, expected @${account}`);
    process.exit(1);
  }
  if (seen.has(id)) {
    console.error(`POSTS.json: duplicate status id ${id}`);
    process.exit(1);
  }
  seen.add(id);
  ids.push(id);
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(
  join(outputDir, 'dossier.json'),
  JSON.stringify({ account, count: ids.length, status_ids: ids }, null, 2) + '\n',
);
console.log(`ok: ${ids.length} posts from @${account} (${ids.join(', ')})`);
