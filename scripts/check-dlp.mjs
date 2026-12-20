import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const stagingIdx = args.indexOf('--staging');
const STAGING_DIR = stagingIdx !== -1 ? args[stagingIdx + 1] : null;

const SECRET_RULES = [
  { id: 'github_classic_token', re: /\bghp_[A-Za-z0-9]{20,}\b/ },
  { id: 'github_fine_grained_token', re: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { id: 'api_key_sk_prefix', re: /\bsk-[A-Za-z0-9_-]{20,}\b/ },
  { id: 'google_api_key', re: /\bAIza[0-9A-Za-z\-_]{30,}\b/ },
  { id: 'aws_access_key_id', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { id: 'private_key_pem', re: /-----BEGIN (RSA|EC|OPENSSH|DSA|PGP|PRIVATE) KEY-----/ },
  {
    id: 'hardcoded_credential_assignment',
    re: /\b(api_key|apikey|secret_key|client_secret|access_token|password)\s*[:=]\s*['"][^'"]{8,}['"]/i,
  },
];

const PERSONAL_PATH_RE = /([A-Za-z]:\\Users\\|\/Users\/|\/home\/)/i;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

const STAGING_PROHIBITED_PATHS = [
  /^\.git(\/|$)/i,
  /^apps(\/|$)/i,
  /^packages(\/|$)/i,
  /^scripts(\/|$)/i,
  /^tests(\/|$)/i,
  /^node_modules(\/|$)/i,
  /^package(-lock)?\.json$/i,
  /^tsconfig(\.[^/]+)?\.json$/i,
  /^vitest\.config\./i,
  /^LICENSE$/i,
  /^docs\/0[1-5]-/i,
  /\.(ts|tsx|js|jsx|mjs|cjs|wasm|map|glb|gltf|stl|obj|env|pem|key|sqlite|db|log)$/i,
];

const STAGING_LEAK_TERMS = [
  { id: 'commercial_plan_free_pro', re: /\b(plano\s+free|plano\s+pro|free\s*\/\s*pro|assinatura\s+mensal|passe\s+temporada|preço|pricing|monetiza[çc][ãa]o|pix\s*\/\s*cart[ãa]o)\b/i },
  { id: 'internal_lacor_pass', re: /\bpasse\s+semestral\b/i },
  { id: 'internal_security_mechanism', re: /\b(argon2id|anti-idor|rate-limit|aiproxy|secops|prompt\s+injection|golden\s+projects?)\b/i },
  { id: 'competitor_reference', re: /\b(tinkercad|wokwi|velxio|openscad|cirkit|flux\.ai|kittycad|webots|sbotics|gearsbot|sculta)\b/i },
  { id: 'internal_erc_code', re: /\bERC_[A-Z0-9_]+\b/ },
];

function walkFiles(baseDir) {
  const results = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(baseDir, full).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        if (rel === '.git') {
          results.push(rel);
          continue;
        }
        walk(full);
      } else {
        results.push(rel);
      }
    }
  }
  walk(baseDir);
  return results;
}

function scanTextContent(relPath, text, findings, isStaging) {
  for (const rule of SECRET_RULES) {
    if (rule.re.test(text)) {
      // NEVER print matched secret values!
      findings.secrets.push({ file: relPath, rule: rule.id });
    }
  }
  if (PERSONAL_PATH_RE.test(text)) {
    findings.personalPaths.push({ file: relPath });
  }
  const emails = text.match(EMAIL_RE);
  if (emails && emails.length > 0) {
    // Allow placeholder/example addresses only
    const nonPlaceholder = emails.filter((e) => !/@example\.(com|org|net)$/i.test(e));
    if (nonPlaceholder.length > 0) {
      findings.emails.push({ file: relPath, count: nonPlaceholder.length });
    }
  }
  if (isStaging) {
    for (const term of STAGING_LEAK_TERMS) {
      if (term.re.test(text)) {
        findings.stagingTerms.push({ file: relPath, rule: term.id });
      }
    }
  }
}

const isStaging = Boolean(STAGING_DIR);
const targetDir = isStaging ? path.resolve(STAGING_DIR) : ROOT;

if (!fs.existsSync(targetDir)) {
  console.error(`[check-dlp] FAIL: Directory does not exist: ${targetDir}`);
  process.exit(1);
}

const findings = {
  secrets: [],
  personalPaths: [],
  emails: [],
  prohibitedPaths: [],
  stagingTerms: [],
  historySecrets: [],
  historyPersonalPathsCount: 0,
  historyCommitEmailsCount: 0,
};

let fileList = [];
if (isStaging) {
  fileList = walkFiles(targetDir);
} else {
  fileList = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' })
    .split(/\r?\n/)
    .filter(Boolean);
}

for (const rel of fileList) {
  if (isStaging) {
    if (STAGING_PROHIBITED_PATHS.some((re) => re.test(rel))) {
      findings.prohibitedPaths.push({ file: rel });
    }
    if (rel === '.git') continue;
  }

  const fullPath = path.join(targetDir, rel);
  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) continue;
  if (rel === 'package-lock.json') continue;
  if (rel === 'docs/publication/sbom.cdx.json') continue;
  if (rel === 'scripts/check-dlp.mjs') continue;

  const text = fs.readFileSync(fullPath, 'utf8');
  scanTextContent(rel, text, findings, isStaging);
}

if (!isStaging) {
  const historyPatch = execSync('git log -p -- . ":!package-lock.json" ":!docs/publication/sbom.cdx.json" ":!scripts/check-dlp.mjs"', {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  for (const rule of SECRET_RULES) {
    if (rule.re.test(historyPatch)) {
      findings.historySecrets.push(rule.id);
    }
  }
  const pathHits = historyPatch.match(/([A-Za-z]:\\Users\\|\/Users\/|\/home\/)/gi) || [];
  findings.historyPersonalPathsCount = pathHits.length;

  const commitEmails = execSync('git log --format="%ae"', { cwd: ROOT, encoding: 'utf8' })
    .split(/\r?\n/)
    .filter(Boolean);
  findings.historyCommitEmailsCount = new Set(commitEmails).size;
}

const modeLabel = isStaging ? `STAGING (${path.basename(targetDir)})` : 'PRIVATE REPO + FULL GIT HISTORY';
console.log(`[check-dlp] Mode: ${modeLabel}`);
console.log(`[check-dlp] Files scanned: ${fileList.length}`);
console.log(`[check-dlp] Secret pattern hits (working tree): ${findings.secrets.length}`);
console.log(`[check-dlp] Personal path hits (working tree): ${findings.personalPaths.length}`);
console.log(`[check-dlp] Non-placeholder email hits (working tree): ${findings.emails.length}`);

if (!isStaging) {
  console.log(`[check-dlp] Secret pattern hits (full git history): ${findings.historySecrets.length}`);
  console.log(`[check-dlp] Personal path hits (full git history): ${findings.historyPersonalPathsCount}`);
  console.log(`[check-dlp] Unique commit author emails (git metadata, informational): ${findings.historyCommitEmailsCount}`);
} else {
  console.log(`[check-dlp] Prohibited private files/paths: ${findings.prohibitedPaths.length}`);
  console.log(`[check-dlp] Internal/commercial/competitor term hits: ${findings.stagingTerms.length}`);
}

const hasBlockers =
  findings.secrets.length > 0 ||
  findings.historySecrets.length > 0 ||
  findings.personalPaths.length > 0 ||
  (isStaging &&
    (findings.emails.length > 0 ||
      findings.prohibitedPaths.length > 0 ||
      findings.stagingTerms.length > 0));

if (findings.secrets.length > 0) {
  console.error('[check-dlp] FAIL: Secret patterns detected (values suppressed):');
  for (const s of findings.secrets) console.error(`  x ${s.file} [${s.rule}]`);
}
if (findings.historySecrets.length > 0) {
  console.error(`[check-dlp] FAIL: Secret patterns detected in git history (values suppressed): ${findings.historySecrets.join(', ')}`);
}
if (findings.personalPaths.length > 0) {
  console.error('[check-dlp] FAIL: Personal local paths detected:');
  for (const p of findings.personalPaths) console.error(`  x ${p.file}`);
}
if (isStaging && findings.emails.length > 0) {
  console.error('[check-dlp] FAIL: Non-placeholder emails detected in public staging:');
  for (const e of findings.emails) console.error(`  x ${e.file} (${e.count} hit(s))`);
}
if (isStaging && findings.prohibitedPaths.length > 0) {
  console.error('[check-dlp] FAIL: Prohibited private files/directories detected in staging:');
  for (const p of findings.prohibitedPaths) console.error(`  x ${p.file}`);
}
if (isStaging && findings.stagingTerms.length > 0) {
  console.error('[check-dlp] FAIL: Restricted internal/commercial/competitor terms in staging:');
  for (const t of findings.stagingTerms) console.error(`  x ${t.file} [${t.rule}]`);
}

if (hasBlockers) {
  process.exit(1);
}

console.log('[check-dlp] PASS: No secret, personal path, or prohibited-content leaks detected.');
