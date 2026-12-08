#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const masterPath = path.join(rootDir, 'src', 'data', 'game_master.json');

const args = process.argv.slice(2);
const networkCheck = args.includes('--network');
const sampleArg = args.find((a) => a.startsWith('--sample='));
const sampleLimit = sampleArg ? Math.max(1, Number(sampleArg.split('=')[1]) || 40) : null;
const concurrency = 8;

const raw = JSON.parse(fs.readFileSync(masterPath, 'utf8'));
const urls = [];

for (const u of raw.umas || []) {
  if (u.image) urls.push({ kind: 'uma.image', id: u.id, name: u.name, url: u.image });
  if (u.thumb) urls.push({ kind: 'uma.thumb', id: u.id, name: u.name, url: u.thumb });
}
for (const c of raw.supportCards || []) {
  if (c.image) urls.push({ kind: 'card.image', id: c.id, name: c.name, url: c.image });
  if (c.thumb) urls.push({ kind: 'card.thumb', id: c.id, name: c.name, url: c.thumb });
}

const malformed = urls.filter((entry) => {
  try {
    const parsed = new URL(entry.url);
    return parsed.protocol !== 'https:' && parsed.protocol !== 'http:';
  } catch {
    return true;
  }
});

console.log(
  `[check:images] Catalog entries checked: ${urls.length} URLs (${raw.umas?.length || 0} Umas, ${raw.supportCards?.length || 0} Cards)`
);
console.log(`[check:images] Malformed URLs: ${malformed.length}`);
if (malformed.length > 0) {
  malformed.slice(0, 20).forEach((m) => console.log(`  - ${m.kind} ${m.id}: ${m.url}`));
}

if (!networkCheck) {
  console.log('[check:images] Static URL validation passed. Pass --network (or --network --sample=50) to probe remote HTTP status.');
  process.exit(malformed.length > 0 ? 1 : 0);
}

const uniqueByUrl = new Map();
for (const entry of urls) {
  if (!uniqueByUrl.has(entry.url)) uniqueByUrl.set(entry.url, entry);
}
const probeList = Array.from(uniqueByUrl.values()).slice(0, sampleLimit || uniqueByUrl.size);
const broken = [];
let idx = 0;

async function worker() {
  while (idx < probeList.length) {
    const current = probeList[idx++];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(current.url, { method: 'HEAD', signal: controller.signal });
      if (!res.ok) {
        broken.push({ ...current, status: res.status });
      }
    } catch (err) {
      broken.push({ ...current, status: err?.name || 'ERR' });
    } finally {
      clearTimeout(timer);
    }
  }
}

await Promise.all(Array.from({ length: concurrency }, () => worker()));

console.log(`[check:images] Network probed: ${probeList.length} URLs · Broken: ${broken.length}`);
if (broken.length > 0) {
  broken.forEach((b) => console.log(`  [${b.status}] ${b.kind} ${b.id} (${b.name}): ${b.url}`));
  process.exit(1);
}
