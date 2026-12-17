#!/usr/bin/env node
/**
 * Vérification syntaxique de tous les modules ES du projet.
 * Usage : node scripts/check.js
 */

import { readdirSync, statSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.js')) out.push(p);
  }
  return out;
}

// Vérifier les modules ES de src/ avec node --check (mode module via flag --input-type)
// node --check ne supporte pas les ESM directement pour tous les cas :
// on utilise une astuce — vérifier via import dynamique attrapé ? Trop lourd.
// Approche : node --check accepte la syntaxe ESM si package.json type=module (notre cas).
const files = walk(join(ROOT, 'src'));

let failed = 0;
for (const f of files) {
  const res = spawnSync(process.execPath, ['--check', f], { encoding: 'utf-8' });
  const rel = f.replace(ROOT + '/', '');
  if (res.status !== 0) {
    failed++;
    console.error(`✗ ${rel}\n${res.stderr}`);
  } else {
    console.log(`✓ ${rel}`);
  }
}

console.log(`\n${files.length - failed}/${files.length} modules OK`);
process.exit(failed ? 1 : 0);
