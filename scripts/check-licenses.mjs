import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const FORBIDDEN_PATTERNS = [
  /\bAGPL\b/i,
  /\bGPL\b/i,
  /\bSSPL\b/i,
  /\bEUPL\b/i,
];

function isForbiddenLicense(licenseStr) {
  if (!licenseStr || typeof licenseStr !== 'string') return false;
  // Allow LGPL only if explicitly dynamic/separate WASM; still flag pure GPL/AGPL
  const cleaned = licenseStr.replace(/LGPL[-0-9.a-z]*/gi, '');
  return FORBIDDEN_PATTERNS.some((re) => re.test(cleaned));
}

function readJsonSafe(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function collectWorkspaceDirs() {
  const dirs = [];
  for (const base of ['apps', 'packages']) {
    const full = path.join(ROOT, base);
    if (!fs.existsSync(full)) continue;
    for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        const pkgJson = path.join(full, entry.name, 'package.json');
        if (fs.existsSync(pkgJson)) {
          dirs.push(path.join(full, entry.name));
        }
      }
    }
  }
  return dirs;
}

function resolvePackageDir(pkgName, fromDir) {
  let current = fromDir;
  while (true) {
    const candidate = path.join(current, 'node_modules', pkgName);
    if (fs.existsSync(path.join(candidate, 'package.json'))) {
      return candidate;
    }
    const parent = path.dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

const visited = new Map(); // name@version -> { license, path }
const violations = [];
const unknown = [];

function walkDependencies(pkgDir, pkgJson) {
  const deps = Object.keys(pkgJson.dependencies ?? {});
  for (const depName of deps) {
    if (depName.startsWith('@lacor/')) continue;
    const depDir = resolvePackageDir(depName, pkgDir);
    if (!depDir) continue;
    const depJson = readJsonSafe(path.join(depDir, 'package.json'));
    if (!depJson) continue;

    const key = `${depJson.name}@${depJson.version}`;
    if (visited.has(key)) continue;

    const lic =
      typeof depJson.license === 'string'
        ? depJson.license
        : depJson.license?.type ??
          (Array.isArray(depJson.licenses)
            ? depJson.licenses.map((l) => l.type ?? l).join(' OR ')
            : 'UNKNOWN');

    visited.set(key, { license: lic, path: depDir });

    if (lic === 'UNKNOWN') {
      unknown.push(key);
    } else if (isForbiddenLicense(lic)) {
      violations.push({ pkg: key, license: lic });
    }

    walkDependencies(depDir, depJson);
  }
}

const workspaceDirs = collectWorkspaceDirs();
for (const wsDir of workspaceDirs) {
  const wsJson = readJsonSafe(path.join(wsDir, 'package.json'));
  if (wsJson) {
    walkDependencies(wsDir, wsJson);
  }
}

const summary = new Map();
for (const { license } of visited.values()) {
  summary.set(license, (summary.get(license) ?? 0) + 1);
}

console.log(`[check-licenses] Audited ${visited.size} runtime dependencies across ${workspaceDirs.length} workspaces.`);
for (const [lic, count] of [...summary.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  - ${lic}: ${count}`);
}

if (unknown.length > 0) {
  console.warn(`[check-licenses] Warning: ${unknown.length} package(s) with unspecified license: ${unknown.join(', ')}`);
}

if (violations.length > 0) {
  console.error('[check-licenses] FAIL: Forbidden copyleft runtime dependencies detected:');
  for (const v of violations) {
    console.error(`  x ${v.pkg} (${v.license})`);
  }
  process.exit(1);
}

console.log('[check-licenses] PASS: Zero GPL/AGPL runtime dependencies.');
