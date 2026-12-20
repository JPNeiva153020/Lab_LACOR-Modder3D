import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SBOM_ARG = process.argv.find((a) => a.startsWith('--sbom='));
const SBOM_PATH = SBOM_ARG ? SBOM_ARG.slice('--sbom='.length).trim() : null;

const STRONG_COPYLEFT_PATTERNS = [
  /\bAGPL[-0-9.a-z+]*/i,
  /\bGPL[-0-9.a-z+]*/i,
  /\bLGPL[-0-9.a-z+]*/i,
  /\bSSPL[-0-9.a-z+]*/i,
  /\bEUPL[-0-9.a-z+]*/i,
];

const WEAK_COPYLEFT_PATTERNS = [
  /\bMPL[-0-9.a-z+]*/i,
  /\bEPL[-0-9.a-z+]*/i,
  /\bCDDL[-0-9.a-z+]*/i,
  /\bCPL[-0-9.a-z+]*/i,
  /\bCC-BY-SA[-0-9.a-z+]*/i,
];

const ASSET_EXT_RE =
  /\.(glb|gltf|stl|obj|fbx|png|jpe?g|gif|webp|ico|svg|woff2?|ttf|otf|mp4|webm|mp3|wav|wasm|pdf)$/i;

function extractLicense(pkgJson) {
  if (!pkgJson) return 'UNKNOWN';
  if (typeof pkgJson.license === 'string' && pkgJson.license.trim()) {
    return pkgJson.license.trim();
  }
  if (pkgJson.license && typeof pkgJson.license === 'object' && pkgJson.license.type) {
    return String(pkgJson.license.type).trim();
  }
  if (Array.isArray(pkgJson.licenses) && pkgJson.licenses.length > 0) {
    return pkgJson.licenses.map((l) => (typeof l === 'string' ? l : l?.type ?? 'UNKNOWN')).join(' OR ');
  }
  return 'UNKNOWN';
}

function isStrongCopyleft(licenseStr) {
  if (!licenseStr || typeof licenseStr !== 'string') return false;
  return STRONG_COPYLEFT_PATTERNS.some((re) => re.test(licenseStr));
}

function isWeakCopyleft(licenseStr) {
  if (!licenseStr || typeof licenseStr !== 'string') return false;
  return WEAK_COPYLEFT_PATTERNS.some((re) => re.test(licenseStr));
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

function nameFromLockKey(lockKey) {
  const idx = lockKey.lastIndexOf('node_modules/');
  if (idx === -1) return lockKey;
  return lockKey.slice(idx + 'node_modules/'.length);
}

// 1. Audit direct + transitive runtime dependencies from all workspace manifests
const runtimeVisited = new Map(); // name@version -> { license, path }
const runtimeViolations = [];
const runtimeWeakCopyleft = [];
const runtimeUnknown = [];

function walkRuntimeDependencies(pkgDir, pkgJson) {
  const deps = Object.keys(pkgJson.dependencies ?? {});
  for (const depName of deps) {
    if (depName.startsWith('@lacor/')) continue;
    const depDir = resolvePackageDir(depName, pkgDir);
    if (!depDir) continue;
    const depJson = readJsonSafe(path.join(depDir, 'package.json'));
    if (!depJson) continue;

    const key = `${depJson.name}@${depJson.version}`;
    if (runtimeVisited.has(key)) continue;

    const lic = extractLicense(depJson);
    runtimeVisited.set(key, { license: lic, path: depDir });

    if (lic === 'UNKNOWN') {
      runtimeUnknown.push(key);
    } else if (isStrongCopyleft(lic)) {
      runtimeViolations.push({ scope: 'runtime', pkg: key, license: lic });
    } else if (isWeakCopyleft(lic)) {
      runtimeWeakCopyleft.push({ scope: 'runtime', pkg: key, license: lic });
    }

    walkRuntimeDependencies(depDir, depJson);
  }
}

const workspaceDirs = collectWorkspaceDirs();
for (const wsDir of workspaceDirs) {
  const wsJson = readJsonSafe(path.join(wsDir, 'package.json'));
  if (wsJson) {
    walkRuntimeDependencies(wsDir, wsJson);
  }
}

// 2. Audit FULL package-lock.json (prod, dev, optional, peer, nested workspace node_modules)
const lockPath = path.join(ROOT, 'package-lock.json');
const lockJson = readJsonSafe(lockPath);
const lockEntries = [];
const lockByLicense = new Map();
const lockCounts = { total: 0, prod: 0, dev: 0, optional: 0, peer: 0 };
const lockUnknown = [];
const lockStrongCopyleft = [];
const lockWeakCopyleft = [];
const lockDevNotes = [];

if (lockJson?.packages) {
  for (const [lockKey, meta] of Object.entries(lockJson.packages)) {
    if (!lockKey || !lockKey.includes('node_modules/') || meta.link) continue;
    const pkgName = meta.name || nameFromLockKey(lockKey);
    if (pkgName.startsWith('@lacor/')) continue;

    const installedPkg = readJsonSafe(path.join(ROOT, lockKey, 'package.json'));
    const license = meta.license || extractLicense(installedPkg);
    const version = meta.version || installedPkg?.version || '0.0.0';
    const isDev = Boolean(meta.dev);
    const isOptional = Boolean(meta.optional);
    const isPeer = Boolean(meta.peer);

    lockCounts.total++;
    if (isDev) lockCounts.dev++;
    else lockCounts.prod++;
    if (isOptional) lockCounts.optional++;
    if (isPeer) lockCounts.peer++;

    lockByLicense.set(license, (lockByLicense.get(license) ?? 0) + 1);

    const entry = { lockKey, name: pkgName, version, license, isDev, isOptional, isPeer };
    lockEntries.push(entry);

    if (license === 'UNKNOWN') {
      lockUnknown.push(entry);
    } else if (isStrongCopyleft(license)) {
      lockStrongCopyleft.push(entry);
    } else if (isWeakCopyleft(license)) {
      lockWeakCopyleft.push(entry);
    } else if (/^CC-BY/i.test(license) && isDev) {
      lockDevNotes.push(entry);
    }
  }
}

// 3. Scan tracked repository files for binary/3D/font/media assets
let trackedAssets = [];
try {
  const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' })
    .split(/\r?\n/)
    .filter(Boolean);
  trackedAssets = tracked.filter((f) => ASSET_EXT_RE.test(f));
} catch {
  trackedAssets = [];
}

// 4. Inspect apps/web/dist/ (if built) for source maps and emitted WASM/chunks
const distDir = path.join(ROOT, 'apps', 'web', 'dist');
const distSourceMaps = [];
const distWasmFiles = [];
let distChunks = 0;

function walkDist(dir) {
  if (!fs.existsSync(dir)) return;
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) {
      walkDist(full);
    } else {
      const rel = path.relative(distDir, full).replace(/\\/g, '/');
      if (rel.endsWith('.map')) distSourceMaps.push(rel);
      else if (rel.endsWith('.wasm')) distWasmFiles.push(rel);
      if (rel.endsWith('.js') || rel.endsWith('.css')) distChunks++;
    }
  }
}
walkDist(distDir);

// 5. Optional CycloneDX 1.5 SBOM emission
if (SBOM_PATH) {
  const rootPkg = readJsonSafe(path.join(ROOT, 'package.json'));
  const components = lockEntries
    .map((e) => {
      const purlName = e.name.startsWith('@')
        ? `%40${e.name.slice(1).replace('/', '%2F')}`
        : e.name;
      return {
        type: 'library',
        name: e.name,
        version: e.version,
        purl: `pkg:npm/${purlName}@${e.version}`,
        scope: e.isOptional ? 'optional' : 'required',
        licenses: e.license !== 'UNKNOWN' ? [{ expression: e.license }] : [],
        properties: [
          { name: 'lacor:lockPath', value: e.lockKey },
          { name: 'lacor:devDependency', value: String(e.isDev) },
          { name: 'lacor:peerDependency', value: String(e.isPeer) },
          { name: 'lacor:optionalDependency', value: String(e.isOptional) },
        ],
      };
    })
    .sort((a, b) => a.purl.localeCompare(b.purl));

  const sbom = {
    bomFormat: 'CycloneDX',
    specVersion: '1.5',
    version: 1,
    metadata: {
      timestamp: new Date().toISOString(),
      component: {
        type: 'application',
        name: rootPkg?.name ?? 'lab-lacor-modder3d',
        version: rootPkg?.version ?? '0.1.0',
        licenses: [{ license: { name: 'UNLICENSED (Proprietary — All Rights Reserved)' } }],
      },
      tools: [{ vendor: 'LACOR Internal', name: 'scripts/check-licenses.mjs', version: '2.0.0' }],
    },
    components,
  };

  const fullSbomPath = path.resolve(ROOT, SBOM_PATH);
  fs.mkdirSync(path.dirname(fullSbomPath), { recursive: true });
  fs.writeFileSync(fullSbomPath, `${JSON.stringify(sbom, null, 2)}\n`, 'utf8');
  console.log(`[check-licenses] Generated CycloneDX 1.5 SBOM: ${path.relative(ROOT, fullSbomPath).replace(/\\/g, '/')} (${components.length} components).`);
}

// 6. Reporting
const runtimeSummary = new Map();
for (const { license } of runtimeVisited.values()) {
  runtimeSummary.set(license, (runtimeSummary.get(license) ?? 0) + 1);
}

console.log(`[check-licenses] Audited ${runtimeVisited.size} runtime dependencies across ${workspaceDirs.length} workspaces:`);
for (const [lic, count] of [...runtimeSummary.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  - ${lic}: ${count}`);
}

console.log(
  `[check-licenses] Audited package-lock.json: ${lockCounts.total} external entries (prod: ${lockCounts.prod}, dev: ${lockCounts.dev}, optional: ${lockCounts.optional}, peer: ${lockCounts.peer}).`,
);
for (const [lic, count] of [...lockByLicense.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  - [lock] ${lic}: ${count}`);
}

console.log(`[check-licenses] Tracked binary/media/3D/font assets in git: ${trackedAssets.length}`);
if (trackedAssets.length > 0) {
  for (const a of trackedAssets) {
    console.log(`  - [asset] ${a}`);
  }
}

if (fs.existsSync(distDir)) {
  console.log(
    `[check-licenses] Production dist check (apps/web/dist): ${distChunks} JS/CSS chunk(s), ${distWasmFiles.length} WASM file(s) [${distWasmFiles.join(', ') || 'none'}], ${distSourceMaps.length} source map(s).`,
  );
} else {
  console.log('[check-licenses] Production dist check: apps/web/dist not found (run npm run build to inspect bundle).');
}

if (lockWeakCopyleft.length > 0) {
  console.log('[check-licenses] Informational — weak copyleft entries in lockfile:');
  for (const w of lockWeakCopyleft) {
    console.log(`  * ${w.name}@${w.version} (${w.license}, dev=${w.isDev}, optional=${w.isOptional})`);
  }
}
if (lockDevNotes.length > 0) {
  console.log('[check-licenses] Informational — CC-BY dev-only entries in lockfile:');
  for (const n of lockDevNotes) {
    console.log(`  * ${n.name}@${n.version} (${n.license}, dev=${n.isDev})`);
  }
}

// 7. Hard failure gates
let failed = false;

if (runtimeUnknown.length > 0) {
  console.error(`[check-licenses] FAIL: Unknown license in external runtime dependency: ${runtimeUnknown.join(', ')}`);
  failed = true;
}

if (runtimeViolations.length > 0) {
  console.error('[check-licenses] FAIL: Forbidden strong/LGPL copyleft runtime dependencies detected:');
  for (const v of runtimeViolations) {
    console.error(`  x ${v.pkg} (${v.license})`);
  }
  failed = true;
}

if (runtimeWeakCopyleft.length > 0) {
  console.error('[check-licenses] FAIL: Weak copyleft detected inside client runtime dependencies:');
  for (const w of runtimeWeakCopyleft) {
    console.error(`  x ${w.pkg} (${w.license})`);
  }
  failed = true;
}

const prodStrongLock = lockStrongCopyleft.filter((e) => !e.isDev);
if (prodStrongLock.length > 0) {
  console.error('[check-licenses] FAIL: Forbidden copyleft detected in production lockfile entries:');
  for (const e of prodStrongLock) {
    console.error(`  x ${e.name}@${e.version} (${e.license})`);
  }
  failed = true;
}

if (lockStrongCopyleft.some((e) => e.isDev)) {
  console.error('[check-licenses] FAIL: Strong/LGPL copyleft detected in devDependencies:');
  for (const e of lockStrongCopyleft.filter((x) => x.isDev)) {
    console.error(`  x ${e.name}@${e.version} (${e.license})`);
  }
  failed = true;
}

const prodUnknownLock = lockUnknown.filter((e) => !e.isDev);
if (prodUnknownLock.length > 0) {
  console.error('[check-licenses] FAIL: Unknown license in production lockfile entries:');
  for (const e of prodUnknownLock) {
    console.error(`  x ${e.name}@${e.version}`);
  }
  failed = true;
}

if (distSourceMaps.length > 0) {
  console.error(`[check-licenses] FAIL: Source maps detected in production bundle: ${distSourceMaps.join(', ')}`);
  failed = true;
}

if (failed) {
  process.exit(1);
}

console.log('[check-licenses] PASS: Zero GPL/LGPL/AGPL dependencies (runtime & dev), zero unknown runtime licenses, zero dist source maps.');
