// Size budget (group 6): the gzip size of every public entry in dist/ with the
// chunks it imports, against size-budget.json. Run after `pnpm build`.
//
//   node scripts/size-budget.ts            check: fails on an entry over budget
//   node scripts/size-budget.ts --update   write the current sizes as the budget
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const budgetFile = join(root, 'size-budget.json');
// Growth allowed before the check fails: noise from minification and hashing.
const TOLERANCE = 0.03;
// Server-only output is not shipped to browsers.
const SKIP = new Set(['shared', 'vapor-ssr']);

function entries(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);

    if (entry.isDirectory()) {
      if (!(dir === dist && SKIP.has(entry.name)))
        entries(path, out);
    }
    else if (entry.name === 'index.mjs') {
      out.push(path);
    }
  }

  return out;
}

function closure(file: string, seen = new Set<string>()): Set<string> {
  if (seen.has(file))
    return seen;

  seen.add(file);

  for (const match of readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*["'](\.{1,2}\/[^"']+)["']/g))
    closure(resolve(dirname(file), match[1]!), seen);

  return seen;
}

function gzipSize(files: Iterable<string>): number {
  let size = 0;

  for (const file of files)
    size += gzipSync(readFileSync(file)).length;

  return size;
}

if (!existsSync(dist)) {
  console.error('No dist/: run `pnpm build` first.');
  process.exit(1);
}

const current: Record<string, number> = {};

for (const file of entries(dist).sort()) {
  const name = relative(dist, dirname(file)) || '.';
  current[name] = gzipSize(closure(file));
}

if (process.argv.includes('--update')) {
  writeFileSync(budgetFile, `${JSON.stringify(current, null, 2)}\n`);
  process.stdout.write(`size-budget.json: ${Object.keys(current).length} entries written.\n`);
  process.exit(0);
}

const budget: Record<string, number> = existsSync(budgetFile) ? JSON.parse(readFileSync(budgetFile, 'utf8')) : {};
const failures: string[] = [];
const rows: string[] = [];

for (const [name, size] of Object.entries(current)) {
  const allowed = budget[name];

  if (allowed === undefined) {
    failures.push(`${name}: no budget (${size} B). Run with --update to add it.`);
    continue;
  }

  const change = (size - allowed) / allowed;

  if (Math.abs(change) >= 0.01)
    rows.push(`${name.padEnd(40)} ${String(allowed).padStart(8)} → ${String(size).padStart(8)} B  ${change > 0 ? '+' : ''}${(change * 100).toFixed(1)}%`);

  if (change > TOLERANCE)
    failures.push(`${name}: ${size} B is over its budget of ${allowed} B (+${(change * 100).toFixed(1)}%).`);
}

for (const name of Object.keys(budget)) {
  if (!(name in current))
    failures.push(`${name}: in the budget but not built. Run with --update to drop it.`);
}

if (rows.length > 0)
  process.stdout.write(`${rows.join('\n')}\n`);

if (failures.length > 0) {
  console.error(`\n${failures.join('\n')}`);
  process.exit(1);
}

process.stdout.write(`Size budget: ${Object.keys(current).length} entries within budget.\n`);
