import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  CLIENT_DIR,
  inspectJsxIssues,
  loadVite,
  parseAst,
  parseCssThemes,
  resolveClientPaths,
  VITE_CONFIG_PATH,
} from './lib/test-utils.mjs';
import { runTier1 } from './tiers/tier1-features.mjs';
import { runTier2 } from './tiers/tier2-boundaries.mjs';
import { runTier3 } from './tiers/tier3-cross-feature.mjs';
import { runTier4 } from './tiers/tier4-scenarios.mjs';

function parseArgs(argv) {
  const args = {
    verifyDist: false,
    tiers: null,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--verify-dist' || a === '--use-dist') {
      args.verifyDist = true;
    } else if (a === '--json') {
      args.json = true;
    } else if (a === '--tier' && argv[i + 1]) {
      const parsed = argv[++i].split(',').map((n) => Number(n.trim())).filter((n) => [1, 2, 3, 4].includes(n));
      args.tiers = new Set([...(args.tiers || []), ...parsed]);
    } else if (a.startsWith('--tier=')) {
      const parsed = a.slice(7).split(',').map((n) => Number(n.trim())).filter((n) => [1, 2, 3, 4].includes(n));
      args.tiers = new Set([...(args.tiers || []), ...parsed]);
    }
  }
  return args;
}

async function runBuildIfNeeded(verifyDist) {
  if (verifyDist) {
    const distDir = path.join(CLIENT_DIR, 'dist');
    const ok = fs.existsSync(path.join(distDir, 'index.html')) && fs.existsSync(path.join(distDir, 'assets'));
    return {
      mode: 'verify-dist',
      outDir: distDir,
      tmpDir: null,
      ok,
      error: ok ? null : `Missing built dist/ artifacts at ${distDir}. Run "npm run build" first.`,
    };
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sf-e2e-'));
  try {
    const vite = await loadVite();
    const logger = vite.createLogger('silent', { allowClearScreen: false });
    await vite.build({
      root: CLIENT_DIR,
      configFile: VITE_CONFIG_PATH,
      customLogger: logger,
      logLevel: 'silent',
      build: { outDir: tmpDir, emptyOutDir: true },
    });
    return {
      mode: 'isolated-temp',
      outDir: tmpDir,
      tmpDir,
      ok: true,
      error: null,
    };
  } catch (err) {
    const locStr = err?.loc?.file
      ? `${path.relative(CLIENT_DIR, err.loc.file)}:${err.loc.line}:${err.loc.column} `
      : err?.id
      ? `${path.relative(CLIENT_DIR, err.id)} `
      : '';
    return {
      mode: 'isolated-temp',
      outDir: tmpDir,
      tmpDir,
      ok: false,
      error: `${locStr}${err?.message || String(err)}`.trim(),
    };
  }
}

function summarize(results) {
  const byTier = {};
  const byFeature = {};
  let passed = 0;
  let failed = 0;

  for (const r of results) {
    if (r.status === 'PASS') passed++;
    else failed++;

    const tKey = `Tier ${r.tier}`;
    byTier[tKey] ||= { total: 0, passed: 0, failed: 0 };
    byTier[tKey].total++;
    if (r.status === 'PASS') byTier[tKey].passed++;
    else byTier[tKey].failed++;

    byFeature[r.feature] ||= { total: 0, passed: 0, failed: 0 };
    byFeature[r.feature].total++;
    if (r.status === 'PASS') byFeature[r.feature].passed++;
    else byFeature[r.feature].failed++;
  }

  return { total: results.length, passed, failed, byTier, byFeature };
}

function printHumanReport(results, summary, buildResult) {
  console.log('========================================================================');
  console.log(' SprintForge E2E Verification Suite (Opaque-Box, Tiers 1-4)');
  console.log(` Build mode: ${buildResult.mode} (${buildResult.ok ? 'OK' : 'FAILED'})`);
  console.log('========================================================================');

  console.log('\nBy Tier:');
  for (const [tier, s] of Object.entries(summary.byTier)) {
    console.log(`  ${tier.padEnd(8)} : ${String(s.passed).padStart(3)}/${String(s.total).padEnd(3)} PASS (${s.failed} FAIL)`);
  }

  console.log('\nBy Feature / Scope:');
  for (const [feat, s] of Object.entries(summary.byFeature)) {
    console.log(`  ${feat.padEnd(14)} : ${String(s.passed).padStart(2)}/${String(s.total).padEnd(2)} PASS (${s.failed} FAIL)`);
  }

  const failures = results.filter((r) => r.status !== 'PASS');
  if (failures.length > 0) {
    console.log(`\nFailures (${failures.length}):`);
    for (const f of failures) {
      console.log(`  [FAIL] ${f.id} (${f.feature}) ${f.name}`);
      console.log(`         -> ${f.details}`);
    }
  } else {
    console.log('\nAll checks passed!');
  }

  console.log('\n------------------------------------------------------------------------');
  console.log(`TOTAL: ${summary.passed}/${summary.total} PASS, ${summary.failed} FAIL`);
  console.log('------------------------------------------------------------------------');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const paths = resolveClientPaths();

  const astCache = new Map();
  const jsxIssuesCache = new Map();
  for (const f of paths.jsFiles) {
    const parsed = parseAst(f.content, f.filePath);
    astCache.set(f.relPath, parsed);
    jsxIssuesCache.set(f.relPath, inspectJsxIssues(parsed.ast, f.relPath, f.content));
  }

  const indexCss = paths.byRelPath['src/index.css']?.content || '';
  const cssThemes = parseCssThemes(indexCss);

  const shouldRunBuild = !args.tiers || args.tiers.has(4);
  const buildResult = shouldRunBuild
    ? await runBuildIfNeeded(args.verifyDist)
    : { mode: args.verifyDist ? 'verify-dist' : 'skipped', outDir: '', tmpDir: null, ok: true, error: null };

  const ctx = {
    paths,
    astCache,
    jsxIssuesCache,
    cssThemes,
    buildResult,
  };

  const results = [];
  try {
    if (!args.tiers || args.tiers.has(1)) results.push(...(await runTier1(ctx)));
    if (!args.tiers || args.tiers.has(2)) results.push(...(await runTier2(ctx)));
    if (!args.tiers || args.tiers.has(3)) results.push(...(await runTier3(ctx)));
    if (!args.tiers || args.tiers.has(4)) results.push(...(await runTier4(ctx)));
  } finally {
    if (buildResult.tmpDir && fs.existsSync(buildResult.tmpDir)) {
      fs.rmSync(buildResult.tmpDir, { recursive: true, force: true });
    }
  }

  const summary = summarize(results);
  if (args.json) {
    console.log(JSON.stringify({ build: { mode: buildResult.mode, ok: buildResult.ok, error: buildResult.error }, summary, results }, null, 2));
  } else {
    printHumanReport(results, summary, buildResult);
  }

  process.exitCode = summary.failed === 0 ? 0 : 1;
}

main().catch((err) => {
  console.error('Fatal runner error:', err);
  process.exitCode = 1;
});
